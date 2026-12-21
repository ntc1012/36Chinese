"""Offline import. Nothing in .corpus is automatically shipped to learners."""
import argparse
import bz2
import hashlib
import json
import re
import unicodedata as ud
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from shutil import copyfileobj

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / ".corpus"
RAW = WORK / "raw"
TATOEBA = "https://downloads.tatoeba.org/exports/per_language/"
SOURCES = {
    "CVDICT.u8": "https://raw.githubusercontent.com/ph0ngp/CVDICT/c379d909e308343a247e51619f7839a2060a271c/CVDICT.u8",
    **{f"{lang}_sentences_detailed.tsv.bz2": f"{TATOEBA}{lang}/{lang}_sentences_detailed.tsv.bz2" for lang in ("cmn", "vie")},
    "cmn-vie_links.tsv.bz2": TATOEBA + "cmn/cmn-vie_links.tsv.bz2",
}
HAN = re.compile(r"[\u3400-\u9fff\U00020000-\U000323af]")
ENTRY = re.compile(r"(\S+) (\S+) \[(.+?)\] /(.+)/")
BAD = re.compile(r"[\ufffd\x00-\x08\x0b-\x1f]|Ã[^\s]|á»|áº|â€|https?://|<[^>]+>")
ENGLISH = re.compile(r"\b(?:the|with|this|that|from|which|used to|you|your|they|and|are|for|was|were|have|will|would|she|his|their|not)\b", re.I)
LETTERS = re.compile("[a-zàáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]", re.I)


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True)


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fetch(name):
    target = RAW / name
    temp = target.with_suffix(".part")
    with urllib.request.urlopen(SOURCES[name], timeout=100) as response, temp.open("wb") as f:
        copyfileobj(response, f)
    if name.endswith(".bz2"):
        with bz2.open(temp) as f:
            if b"\t" not in f.readline():
                raise ValueError(name)
    elif "CVDICT" not in temp.read_text("utf8")[:150]:
        raise ValueError(name)
    temp.replace(target)


def clean(text):
    text = ud.normalize("NFC", text.translate(dict.fromkeys(map(ord, "\ufeff\u200b\u2060"))))
    return re.sub(r"\s+", " ", text).strip()


def key(text):
    # Keep word boundaries and Vietnamese tone marks. Do not fold different senses.
    return " ".join(re.findall(r"\w+", ud.normalize("NFKC", text).casefold()))


def issues(zh, vi, sentence=False):
    if not HAN.search(zh) or not LETTERS.search(vi) or BAD.search(zh + vi):
        return ["invalid"]
    flags = []
    if HAN.search(vi):
        flags.append("han_in_vi")
    if ENGLISH.search(vi):
        flags.append("possible_english")
    if any(c.isalpha() and not LETTERS.fullmatch(c) for c in vi):
        flags.append("foreign_letters")
    if not any(ord(c) > 127 and LETTERS.fullmatch(c) for c in vi):
        flags.append("no_diacritics")
    if re.search(r"([^\W\d_])\1{3,}|[!?]{3,}", vi):
        flags.append("repetition")
    if sentence:
        if re.search("[a-zA-Z]", zh):
            flags.append("mixed_zh")
        if sorted(re.findall(r"\d+", zh)) != sorted(re.findall(r"\d+", vi)):
            flags.append("numbers")
        if zh.endswith(("？", "?")) != vi.endswith("?"):
            flags.append("question")
        if not 0.3 <= len(vi.split()) / len(HAN.findall(zh)) <= 3:
            flags.append("ratio")
    return flags


def dictionary(variants, counts):
    with (RAW / "CVDICT.u8").open(encoding="utf-8-sig") as f:
        for n, line in enumerate(f, 1):
            if not line.strip() or line.startswith("#"):
                continue
            m = ENTRY.fullmatch(line.strip())
            if not m:
                counts["malformed"] += 1
                continue
            trad, zh, pin, gloss = m.groups()
            if len(trad) == len(zh):
                for left, right in zip(trad, zh):
                    if left != right and HAN.fullmatch(right) and HAN.fullmatch(left):
                        variants[left].add(right)
            definitions = dict.fromkeys(clean(s) for s in gloss.split("/") if s.strip())
            yield dict(ref=f"cv:{n}", zh=clean(zh), trad=trad, pinyin=clean(pin),
                       vi="; ".join(definitions))


def pairs(variants, counts):
    with bz2.open(RAW / "cmn-vie_links.tsv.bz2", "rt", encoding="utf8") as f:
        links = [line.strip().split("\t") for line in f]
    corpora = []
    for col, lang in enumerate(("cmn", "vie")):
        wanted = {link[col] for link in links}
        data = {}
        with bz2.open(RAW / f"{lang}_sentences_detailed.tsv.bz2", "rt", encoding="utf8") as f:
            for line in f:
                counts[lang] += 1
                sid, code, text, user, _, _ = line.rstrip("\r\n").split("\t")
                if code != lang:
                    raise ValueError(code)
                if sid in wanted:
                    data[sid] = (clean(text), user)
        corpora.append(data)
    # Suggestions only. Ambiguous mappings are never guessed.
    table = str.maketrans({k: next(iter(v)) for k, v in variants.items() if len(v) == 1})
    for a, b in links:
        if a not in corpora[0] or b not in corpora[1]:
            counts["unresolved"] += 1
            continue
        original, by_zh = corpora[0][a]
        vi, by_vi = corpora[1][b]
        yield dict(ref=f"ta:{a}:{b}", zh=original.translate(table), original=original,
                   vi=vi, authors=[by_zh, by_vi])


def fingerprint(row):
    return hashlib.sha256(dump(row).encode()).hexdigest()


def stage(rows, name, stats):
    seen, meanings = {}, {}
    with (WORK / (name + ".jsonl")).open("w", encoding="utf8", newline="\n") as f:
        for row in rows:
            stats["rows"] += 1
            zh, vi = row["zh"], row["vi"]
            flags = issues(zh, vi, name == "pairs")
            sense = (key(zh), row.get("pinyin", ""))
            identity = (sense, key(vi))
            status = "candidate"
            if "invalid" in flags:
                status = "reject"
            elif identity in seen:
                status = "duplicate"
                row["duplicate_of"] = seen[identity]
            else:
                seen[identity] = row["ref"]
                if sense in meanings:
                    flags.append("alternative")
                    row["alternative_to"] = meanings[sense]
                else:
                    meanings[sense] = row["ref"]
                if row.get("original", zh) != zh:
                    flags.append("simplified_suggestion")
                if any(author in ("", r"\N") for author in row.get("authors", [])):
                    flags.append("unknown_author")
                if flags:
                    status = "review"
            stats[status] += 1
            stats.update("flag:" + flag for flag in flags)
            f.write(dump(dict(row, status=status, flags=flags, hash=fingerprint(row))) + "\n")


def run(download=False):
    RAW.mkdir(parents=True, exist_ok=True)
    if download:
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(fetch, SOURCES))
    info = {n: {"url": url, "sha256": digest(RAW / n)} for n, url in SOURCES.items()}
    variants = defaultdict(set)
    cv, ta = Counter(), Counter()
    stage(dictionary(variants, cv), "dictionary", cv)
    stage(pairs(variants, ta), "pairs", ta)
    hsk = json.loads((ROOT / "public/hsk.json").read_text("utf8"))
    audit = [{"id": sid, "zh": zh, "vi": vi, "flags": flags}
             for zh, _, vi, _, sid, _ in hsk if (flags := issues(zh, vi))]
    (WORK / "hsk-review.json").write_text(dump(audit), encoding="utf8")
    report = dict(sources=info, dictionary=cv, pairs=ta, hsk_flagged=len(audit))
    (WORK / "report.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf8")
    print(dump({k: v for k, v in report.items() if k != "sources"}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true")
    run(parser.parse_args().download)
