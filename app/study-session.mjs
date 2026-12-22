import { splitPinyin } from "./dictation.mjs";
import { parseInput } from "./pinyin.mjs";
import { keyOf } from "./vocab.mjs";

function shuffle(list, rand = Math.random) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function matchGroups(rows, size = 4, rand = Math.random) {
  const seen = new Set();
  const unique = [];
  for (const w of rows) {
    const id = keyOf(w);
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(w);
    }
  }
  if (!unique.length) return [];
  const step = Math.max(2, size);
  const chunks = [];
  for (let i = 0; i < unique.length; i += step) {
    chunks.push(unique.slice(i, i + step));
  }
  if (chunks.length >= 2 && chunks.at(-1).length === 1) {
    chunks.at(-1).unshift(chunks.at(-2).pop());
  }
  return chunks.map((items) => ({
    left: items.map((w) => ({ id: keyOf(w), han: w[0], pin: w[1] })),
    right: shuffle(
      items.map((w) => ({ id: keyOf(w), vi: w[2] })),
      rand,
    ),
  }));
}

export function quizChoices(target, rows = [], pool = [], rand = Math.random) {
  const targetId = keyOf(target);
  const targetMeaning = String(target[2] || "")
    .trim()
    .toLowerCase();
  const usedIds = new Set([targetId]);
  const usedMeanings = new Set([targetMeaning]);
  const distractors = [];

  function takeFrom(candidates) {
    if (distractors.length >= 3) return;
    for (const w of shuffle(candidates, rand)) {
      if (distractors.length >= 3) break;
      const id = keyOf(w);
      const meaning = String(w[2] || "")
        .trim()
        .toLowerCase();
      if (!meaning || usedIds.has(id) || usedMeanings.has(meaning)) continue;
      usedIds.add(id);
      usedMeanings.add(meaning);
      distractors.push({ id, vi: w[2], correct: false });
    }
  }

  const band = target[5];
  if (band) takeFrom(pool.filter((w) => w[5] === band));
  takeFrom(rows);
  takeFrom(pool);

  return shuffle(
    [{ id: targetId, vi: target[2], correct: true }, ...distractors],
    rand,
  );
}

const stripPunct = (s) =>
  String(s || "")
    .normalize("NFKC")
    .replace(/[\s\p{P}]/gu, "");

export function checkRecall(word, input) {
  const raw = String(input || "").trim();
  if (!raw) return { ok: false, kind: "miss" };
  const han = stripPunct(raw);
  if (
    han &&
    (han === stripPunct(word[0]) || (word[7] && han === stripPunct(word[7])))
  ) {
    return { ok: true, kind: "han" };
  }
  const expected = splitPinyin(String(word[1] || ""));
  const actual = splitPinyin(raw);
  if (
    expected.length &&
    actual.length === expected.length &&
    expected.every((s, i) => s === actual[i])
  ) {
    return { ok: true, kind: "pinyin" };
  }
  if (
    expected.length &&
    actual.length === expected.length &&
    expected.every((s, i) => parseInput(actual[i]).base === parseInput(s).base)
  ) {
    return { ok: false, kind: "tone" };
  }
  return { ok: false, kind: "miss" };
}

export function nextRecallQueue(queue, ok) {
  if (!queue.length) return [];
  const [head, ...rest] = queue;
  if (ok) return rest;
  const insertAt = Math.min(2, rest.length);
  return [...rest.slice(0, insertAt), head, ...rest.slice(insertAt)];
}

export function summarizeMastery(rows, mistakesById = {}) {
  return rows.map((word) => {
    const id = keyOf(word);
    return { word, id, known: (mistakesById[id] || 0) === 0 };
  });
}
