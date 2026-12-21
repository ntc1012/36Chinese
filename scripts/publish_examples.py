"""Publish only individually checked Tatoeba examples. Run after corpus.py."""
import json
from corpus import ROOT, WORK, clean, fingerprint, issues, key


def publish(rows, decisions, hsk):
    records = {row["ref"]: row for row in rows}
    examples, used = {}, set()
    credits = [
        "36Chinese · Ví dụ song ngữ từ Tatoeba · https://tatoeba.org/",
        "CC BY 2.0 FR · https://creativecommons.org/licenses/by/2.0/fr/",
        "36Chinese chuẩn hóa văn bản và biên tập lại bản dịch tiếng Việt.",
        "Mỗi dòng ghi tác giả và liên kết câu gốc theo thứ tự Trung, Việt.", ""
    ]
    for line in decisions:
        ref, expected, sense, translation = line.split("\t")
        row = records[ref]
        source = {k: row[k] for k in ("ref", "original", "zh", "vi", "authors")}
        if expected != fingerprint(source):
            raise ValueError(f"Source changed, review again: {ref}")
        zh, vi = row["zh"], clean(translation)
        if (row["status"] in ("reject", "duplicate") or row["original"] != zh
                or any(a in ("", r"\N") for a in row["authors"])
                or issues(zh, vi, True) or hsk[sense] not in zh
                or sense in examples or key(zh) in used):
            raise ValueError(f"Invalid or repeated example: {ref} {sense}")
        examples[sense] = [zh, vi]
        used.add(key(zh))
        _, cn, vn = ref.split(":")
        credits.append(sense + " · " + " · ".join(
            f"{author} https://tatoeba.org/en/sentences/show/{sid}"
            for author, sid in zip(row["authors"], (cn, vn))))
    if not examples:
        raise ValueError("No approved examples")
    return examples, "\n".join(credits) + "\n"


if __name__ == "__main__":
    hsk = {r[4]: r[0] for r in json.loads((ROOT / "public/hsk.json").read_text("utf8"))}
    decisions = (ROOT / "scripts/reviewed.tsv").read_text("utf8").splitlines()
    with (WORK / "pairs.jsonl").open(encoding="utf8") as f:
        data, credits = publish(map(json.loads, f), decisions, hsk)
    (ROOT / "app/reviewed-examples.json").write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf8", newline="\n")
    (ROOT / "public/example-sources.txt").write_text(credits, encoding="utf8", newline="\n")
    print(len(data), "reviewed examples")
