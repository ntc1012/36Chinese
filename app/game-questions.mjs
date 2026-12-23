import { topics } from "./decks.mjs";
import { keyOf } from "./vocab.mjs";
import { recording } from "./listening.mjs";
import { splitPinyin } from "./dictation.mjs";
import { parseInput } from "./pinyin.mjs";

export function sources(index, decks, due) {
  const fromDeck = ({ items }) =>
    Object.entries(items)
      .filter(([, item]) => !item.archived)
      .map(([id]) => index.byId.get(id))
      .filter(Boolean);
  return [
    { id: "all", name: "Tất cả HSK", rows: index.all },
    ...Array.from(index.groups, ([id, rows]) => ({
      id,
      name: "HSK " + id,
      rows,
    })),
    { id: "due", name: "Đến hạn ôn tập", rows: due },
    ...Object.entries(decks ?? {}).map(([id, d]) => ({
      id: "deck:" + id,
      name: "Cá nhân · " + d.name,
      rows: fromDeck(d),
    })),
    ...topics.map((d, i) => ({
      id: "topic:" + i,
      name: d.symbol + " · " + d.name,
      rows: fromDeck(d),
    })),
  ];
}

export function poolOf(rows) {
  return rows
    .filter(([h, p, v]) => h?.trim() && p?.trim() && compact(p) && v?.trim())
    .map((row) => ({
      id: keyOf(row),
      han: row[0],
      pin: row[1],
      vi: row[2],
      audio: !!recording(row),
    }));
}

function compact(s) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s'’·.-]/gu, "");
}
export function pronunciation(word) {
  // 儿 in 玩儿 attaches to the preceding syllable, unlike 女儿.
  const pin = word.pin.normalize("NFC").replace(/…/g, "");
  const suffix = word.han.endsWith("儿") && /[^eēéěè]r$/i.test(pin);
  const parts = splitPinyin(suffix ? pin.slice(0, -1) : pin);
  if (suffix && parts.length) parts[parts.length - 1] += "r";
  const parsed = parts.map(parseInput);
  return {
    marked: parts.join(""),
    plain: parsed.map((p) => p.base).join(" "),
    numbered: parsed.map((p) => p.base + (p.tone || 5)).join(""),
    tones: parsed.map((p) => p.tone || 5).join(""),
  };
}
export const numbered = (word) => pronunciation(word).numbered;
export function matches(word, level, raw) {
  if (!raw || raw.length > 200) return false;
  if (level === 3 || level === 4) {
    const clean = (s) => s.normalize("NFKC").replace(/[\s.]/gu, "");
    return !!clean(raw) && clean(raw) === clean(word.han);
  }
  const value = compact(raw)
    .replace(/u:|v/g, "ü")
    .replace(/([jqxy])ü/g, "$1u");
  if (!value) return false;
  const { marked, plain, numbered, tones } = pronunciation(word);
  if (level === 6) return value.replaceAll("0", "5") === tones;
  return (
    (level < 2 && value === compact(plain)) ||
    value === compact(marked) ||
    value.replaceAll("0", "5") === numbered
  );
}

export const quizzes = {
  meaning: "Chọn nghĩa tiếng Việt",
  pinyin: "Chọn Pinyin",
  listen: "Nghe và chọn chữ Hán",
  tone: "Nghe và chọn thanh điệu",
};
export function label(word, quiz) {
  if (quiz === "tone")
    return (word.variant ?? pronunciation(word).tones).split("").join(" · ");
  if (quiz === "listen") return word.han;
  return quiz === "pinyin" ? word.pin : word.vi;
}
export function choices(word, quiz, pool, fallback) {
  const result = [word];
  if (quiz === "tone") {
    const tones = pronunciation(word).tones;
    const i = Math.floor(Math.random() * tones.length);
    const alternatives = [..."12345"].filter((t) => t !== tones[i]);
    alternatives.splice(Math.floor(Math.random() * alternatives.length), 1);
    for (const t of alternatives) {
      const variant = tones.slice(0, i) + t + tones.slice(i + 1);
      result.push({ ...word, variant });
    }
    return result;
  }
  const seen = new Set();
  function keys(w) {
    const keys = [w.han, compact(pronunciation(w).marked)];
    if (quiz === "meaning")
      keys.push(
        ...w.vi
          .toLowerCase()
          .split(/[,;/]/)
          .map((s) => s.trim())
          .filter(Boolean),
      );
    return keys;
  }
  keys(word).forEach((k) => seen.add(k));
  for (const rows of [pool, fallback]) {
    const start = Math.floor(Math.random() * rows.length);
    for (let i = 0; i < rows.length && result.length < 4; i++) {
      const candidate = rows[(i + start) % rows.length],
        ids = keys(candidate);
      if (ids.some((k) => seen.has(k))) continue;
      ids.forEach((k) => seen.add(k));
      result.push(candidate);
    }
  }
  return result;
}
