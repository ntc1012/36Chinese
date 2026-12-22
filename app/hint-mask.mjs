import { splitPinyin } from "./dictation.mjs";

const normViWord = (s) =>
  String(s || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\p{P}+/gu, "");

export function buildMask(target, input = "", revealed = 0, mode = "han") {
  const source = String(target || "");
  if (mode === "pin") {
    const expected = splitPinyin(source);
    const typed = splitPinyin(String(input || ""));
    return expected.map((syl, i) => ({
      text: syl,
      state:
        i < revealed ? "revealed" : typed[i] === syl ? "matched" : "hidden",
    }));
  }
  if (mode === "vi") {
    const expected = source.trim().split(/\s+/).filter(Boolean);
    const typed = String(input || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(normViWord);
    return expected.map((word, i) => ({
      text: word,
      state:
        i < revealed
          ? "revealed"
          : typed[i] === normViWord(word)
            ? "matched"
            : "hidden",
    }));
  }
  const typed = Array.from(
    String(input || "")
      .normalize("NFKC")
      .replace(/[\s\p{P}]/gu, ""),
  );
  let idx = 0;
  return Array.from(source).map((ch) => {
    if (/[\s\p{P}]/u.test(ch)) return { text: ch, state: "punct" };
    const state =
      idx < revealed ? "revealed" : typed[idx] === ch ? "matched" : "hidden";
    idx++;
    return { text: ch, state };
  });
}

export function nextHintCount(
  target,
  input = "",
  currentRevealed = 0,
  mode = "han",
) {
  const slots = buildMask(target, input, currentRevealed, mode).filter(
    (s) => s.state !== "punct",
  );
  const firstHidden = slots.findIndex((s) => s.state === "hidden");
  return firstHidden >= 0 ? firstHidden + 1 : slots.length;
}
