import test from "node:test";
import assert from "node:assert/strict";
import {
  grade,
  splitPinyin,
  wordPool,
  sentencePool,
  sample,
} from "../app/dictation.mjs";
import { apply, empty } from "../app/sync.mjs";
import { stats } from "../app/stats.mjs";
import lessons from "../app/grammar.json" with { type: "json" };
import data from "../public/hsk.json" with { type: "json" };
import { indexWords, bands } from "../app/vocab.mjs";

test("pinyin tone digits, neutral tone, apostrophes and ü", () => {
  for (const [input, answer] of [
    ["ni3hao3", "nǐ hǎo"],
    ["NU:3", "nǚ"],
    ["lv4", "lǜ"],
    ["peng2you5", "péngyou"],
    ["xī’ān", "xi1 an1"],
    ["Zhong1 guo2", "zhōngguó"],
    ["xve2xi2", "xuéxí"],
  ]) {
    assert.deepEqual(splitPinyin(input), splitPinyin(answer));
  }
  const q = { mode: "pin", accept: ["nǐhǎo"] };
  assert.equal(grade(q, "ni2hao3").errors[0].kind, "Thanh điệu");
  assert.equal(grade(q, "li3hao3").errors[0].kind, "Âm tiết");
  assert.equal(grade(q, "nihao").correct, false);
});
test("align mistakes without cascading, ignoring punctuation", () => {
  const q = { mode: "full", accept: ["我今天去学校。"] };
  assert(grade(q, "我 今天，去学校!").correct);
  assert.deepEqual(
    grade(q, "我天去学小").errors.map((e) => [e.kind, e.pos]),
    [
      ["Thiếu", 2],
      ["Sai chữ", 6],
    ],
  );
  assert.equal(grade(q, "我今天天去学校").errors[0].kind, "Thừa");
  assert.equal(
    grade({ mode: "han", accept: ["书", "書"] }, "書").correct,
    true,
  );
});
test("every band offers all four modes without repeated prompts", () => {
  const rows = indexWords(data, []).all;
  for (const mode of ["han", "pin", "full", "gap"]) {
    const pool = ["han", "pin"].includes(mode)
      ? wordPool(rows, mode)
      : sentencePool(lessons, mode);
    for (const level of bands) {
      const round = sample(
        pool.filter((x) => x.level === level),
        5,
      );
      assert.equal(new Set(round.map((x) => x.han)).size, 5);
    }
    for (const q of pool) {
      assert(q.accept[0] && grade(q, q.accept[0]).correct);
      if (mode === "gap")
        assert.equal(q.prompt.replace(" ____ ", q.accept[0]), q.han);
    }
  }
});
test("daily XP and best score survive retries, guest merge and other changes", () => {
  const now = new Date(2026, 11, 19, 12).getTime();
  const result = {
    type: "dictation",
    mode: "pin",
    date: "2026-12-19",
    score: 80,
  };
  const guest = apply(empty, result);
  let p = apply(apply(empty, { ...result, score: 60 }), {
    type: "import",
    progress: guest,
  });
  p = apply(p, { type: "minute", date: result.date, slot: 4 });
  const s = stats(apply(p, result), now);
  assert.equal(s.xp, 20);
  assert.equal(s.dictationBest.pin, 80);
  assert.equal(s.today.completed, 1);
});
