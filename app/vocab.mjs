import { examples as extraExamples } from "./examples.mjs";
export const bands = ["1", "2", "3", "4", "5", "6", "7-9"];
export function keyOf(word) {
  return word[6] || word[0];
}
export function normalize(text) {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[\s'’·-]+/g, "");
}
export function indexWords(source, starter) {
  const examples = new Map(starter.map((row) => [row[0], row]));
  const byId = new Map(examples);
  const groups = new Map(bands.map((level) => [level, []]));
  const lookup = new Map();
  const all = source.map(([hanzi, pinyin, vi, band, id, traditional]) => {
    const example = examples.get(id)?.slice(3) ?? extraExamples.get(id);
    const word = [
      hanzi,
      pinyin,
      vi,
      example?.[0] || "",
      example?.[1] || "",
      band,
      id,
      traditional,
    ];
    byId.set(id, word);
    groups.get(band).push(word);
    return word;
  });
  for (const [id, word] of byId) {
    const [h, pin, vi] = word;
    lookup.set(id, [h, word[7] || "", normalize(pin), normalize(vi)]);
  }
  return { all, groups, byId, lookup };
}
export function searchWords(index, rows, query) {
  const q = normalize(query.trim());
  if (!q) return rows;
  const pinyin = q.replace(/[1-5]/g, "").replace(/v/g, "u");
  const exact = [],
    prefix = [],
    other = [];
  for (const row of rows) {
    const [h, t, p, v] = index.lookup.get(keyOf(row));
    if (h === q || t === q || p === pinyin || v === q) exact.push(row);
    else if (
      h.startsWith(q) ||
      t.startsWith(q) ||
      (pinyin && p.startsWith(pinyin)) ||
      v.startsWith(q)
    )
      prefix.push(row);
    else if (
      h.includes(q) ||
      t.includes(q) ||
      (pinyin && p.includes(pinyin)) ||
      v.includes(q)
    )
      other.push(row);
  }
  return exact.concat(prefix, other);
}
