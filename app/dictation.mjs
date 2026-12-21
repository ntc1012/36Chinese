import { markTone, parseInput, syllables } from "./pinyin.mjs";
import { recording } from "./listening.mjs";
import { sentence } from "./grammar.mjs";

export { dictationModes as modes } from "./stats.mjs";
const valid = new Set(
  syllables.flatMap(({ base }) =>
    [1, 2, 3, 4, 5].map((t) => markTone(base, t)),
  ),
);

// Keep ü distinct from u, including when the learner uses v or u:.
export function splitPinyin(text) {
  const chunks = text
    .normalize("NFKC")
    .toLowerCase()
    .normalize("NFC")
    .replace(/u:|v/g, "ü")
    .replace(/([jqxy])ü/g, "$1u")
    .replace(
      /([a-zü]+)([0-5])/g,
      (_, base, n) => markTone(base, Number(n) || 5) + " ",
    )
    .split(/[\s’'·-]+/)
    .filter(Boolean);
  return chunks.flatMap((word) => {
    // Prefer a complete syllable and use shorter boundaries if the suffix fails.
    const dp = Array(word.length + 1);
    dp[word.length] = [];
    for (let i = word.length - 1; i >= 0; i--) {
      for (let j = Math.min(word.length, i + 6); j > i; j--) {
        const part = word.slice(i, j);
        if (valid.has(part) && dp[j]) {
          dp[i] = [part, ...dp[j]];
          break;
        }
      }
    }
    return dp[0] || [word];
  });
}
const clean = (t) => Array.from(t.normalize("NFKC").replace(/[\s\p{P}]/gu, ""));
const bare = (s) => parseInput(s).base;
export function align(actual, target, pin) {
  const cost = Array.from({ length: actual.length + 1 }, (_, i) =>
    Array.from({ length: target.length + 1 }, (_, j) => i + j),
  );
  for (let i = 1; i <= actual.length; i++)
    for (let j = 1; j <= target.length; j++) {
      cost[i][j] = Math.min(
        cost[i - 1][j] + 1,
        cost[i][j - 1] + 1,
        cost[i - 1][j - 1] + Number(actual[i - 1] !== target[j - 1]),
      );
    }
  let i = actual.length,
    j = target.length;
  const errors = [];
  while (i || j) {
    const got = actual[i - 1],
      want = target[j - 1];
    if (i && j && got === want) {
      i--;
      j--;
      continue;
    }
    if (i && j && cost[i][j] === cost[i - 1][j - 1] + 1) {
      const tone = pin && bare(got) === bare(want);
      errors.push({
        pos: j,
        got,
        want,
        kind: tone ? "Thanh điệu" : pin ? "Âm tiết" : "Sai chữ",
      });
      i--;
      j--;
    } else if (i && cost[i][j] === cost[i - 1][j] + 1) {
      errors.push({ pos: i, got, want: "", kind: "Thừa" });
      i--;
    } else {
      errors.push({ pos: j, got: "", want, kind: "Thiếu" });
      j--;
    }
  }
  return errors.reverse();
}
export function grade(question, input) {
  const pin = question.mode === "pin";
  const tokenize = pin ? splitPinyin : clean;
  const got = tokenize(input);
  const errors = question.accept
    .map((s) => align(got, tokenize(s), pin))
    .sort((a, b) => a.length - b.length)[0];
  return { input, errors, correct: !errors.length };
}
export function wordPool(rows, mode) {
  const seen = new Set(),
    out = [];
  for (const [han, pin, vi, , , level, , trad] of rows) {
    if (
      seen.has(han) ||
      !recording([han, pin]) ||
      pin.includes("/") ||
      !/^\p{Script=Han}+$/u.test(han)
    )
      continue;
    if (mode === "pin" && !splitPinyin(pin).every((s) => valid.has(s)))
      continue;
    seen.add(han);
    out.push({
      mode,
      han,
      pin,
      vi,
      level,
      accept:
        mode === "pin"
          ? [pin]
          : [han, ...(trad && /^\p{Script=Han}+$/u.test(trad) ? [trad] : [])],
      prompt: "",
    });
  }
  return out;
}
export function sentencePool(lessons, mode) {
  return lessons.map((l) => {
    const han = sentence(l);
    const chunks = l.example.split(" ");
    const choices = chunks
      .map((c) => c.replace(/，/g, ""))
      .filter((c) => c.length > 1);
    const gap = choices.length
      ? choices[Math.floor(Math.random() * choices.length)]
      : chunks.at(-1);
    return {
      mode,
      han,
      pin: l.pinyin,
      vi: l.vi,
      level: l.level,
      accept: [mode === "gap" ? gap : han],
      prompt: mode === "gap" ? han.replace(gap, " ____ ") : "",
    };
  });
}
export function sample(pool, count) {
  const copy = pool.slice();
  const n = Math.min(copy.length, count);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}
