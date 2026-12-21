import topics from "./translation.json" with { type: "json" };
import { align } from "./dictation.mjs";
export { topics };
export const directions = {
  zh: "Việt → Trung",
  vi: "Trung → Việt",
  order: "Xếp câu",
};
export const taskKey = (topic, mode, i) => topic.id + "." + mode + "." + i;
export function earned(topic, mode, progress) {
  return topic.items.filter((_, i) => progress[taskKey(topic, mode, i)]).length;
}
export function unlocked(progress) {
  const index = topics.findIndex((t) =>
    Object.keys(directions).every((m) => earned(t, m, progress) < 4),
  );
  return index < 0 ? topics.length : index;
}
function units(value, vi) {
  const s = value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\p{P}+/gu, " ")
    .trim();
  return vi ? s.split(/\s+/).filter(Boolean) : Array.from(s.replace(/\s/g, ""));
}
export function compare(item, mode, input) {
  const vi = mode === "vi";
  const candidates = vi ? [item.vi, ...item.alsoVi] : [item.zh, ...item.alsoZh];
  const actual = units(input, vi);
  return candidates
    .map((model) => {
      const expected = units(model, vi);
      const errors = align(actual, expected, false);
      const order =
        !!errors.length &&
        JSON.stringify(actual.slice().sort()) ===
          JSON.stringify(expected.slice().sort());
      return { model, errors, order, correct: !errors.length };
    })
    .sort((a, b) => a.errors.length - b.errors.length)[0];
}
