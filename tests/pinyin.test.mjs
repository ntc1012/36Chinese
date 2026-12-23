import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import {
  initials,
  finals,
  groups,
  syllables,
  parseInput,
  markTone,
  split,
  makeRound,
  audioName,
  pairs,
  sandhi,
  convertPinyinLive,
  applyToneToLast,
} from "../app/pinyin.mjs";
import { empty, apply } from "../app/sync.mjs";
function audio(file) {
  assert(
    statSync(new URL("../public/pinyin/" + file + ".mp3", import.meta.url))
      .size > 1000,
    file,
  );
}
test("every syllable has a final, one chart slot and four audio tracks", () => {
  assert.equal(initials.length, 21);
  assert.equal(finals.length, 36);
  assert.equal(syllables.length, 411);
  assert.equal(
    new Set(groups.flatMap((g) => g.items.map((w) => w.base))).size,
    411,
  );
  for (const { base, start, end } of syllables) {
    assert(finals.includes(end), base);
    assert(!start || initials.includes(start), base);
    for (let tone = 1; tone <= 4; tone++) {
      assert.deepEqual(parseInput(markTone(base, tone)), { base, tone });
      audio(audioName(base, tone));
    }
  }
  for (const [word] of pairs) audio(word);
  for (const [, , word] of sandhi) audio(word);
});
test("spelling and tone placement", () => {
  for (const [base, tone, expected] of [
    ["shui", 3, "shuǐ"],
    ["liu", 4, "liù"],
    ["xue", 2, "xué"],
    ["lüe", 4, "lüè"],
    ["nü", 3, "nǚ"],
    ["ou", 3, "ǒu"],
    ["jiao", 4, "jiào"],
    ["xiong", 2, "xióng"],
    ["yuan", 2, "yuán"],
    ["ma", 5, "ma"],
  ])
    assert.equal(markTone(base, tone), expected);
  assert.equal(parseInput("nv3").base, "nü");
  assert.equal(split("yun").end, "ün");
  assert.equal(split("juan").end, "üan");
  assert.equal(split("you").end, "iou");
  assert.equal(split("zui").end, "uei");
  assert.equal(split("lun").end, "uen");
});
test("quiz decks consist of ten distinct clips with all target tones", () => {
  for (const [mode, n] of [
    ["single", 4],
    ["contrast", 2],
    ["words", 5],
  ])
    for (let i = 0; i < 10; i++) {
      const deck = makeRound(mode);
      assert.equal(deck.length, 10);
      assert.equal(new Set(deck.map((q) => q.audio)).size, 10);
      assert.equal(new Set(deck.map((q) => q.tone)).size, n);
      deck.forEach((q) => audio(q.audio));
    }
});
test("tone records survive flashcard writes and guest import", () => {
  const a = apply(empty, { type: "tone", mode: "single", score: 8 });
  const b = apply(a, { type: "bookmark", word: "我", save: true });
  const c = apply(b, {
    type: "import",
    progress: { ...empty, toneBest: { single: 5, words: 9 } },
  });
  assert.deepEqual(c.toneBest, { single: 8, words: 9 });
  assert.equal(
    apply(c, { type: "tone", mode: "words", score: 7 }).toneBest.words,
    9,
  );
});
test("live Pinyin conversion and tone toolbar helpers", () => {
  assert.equal(convertPinyinLive("hao3 ting1"), "hǎo tīng");
  assert.equal(convertPinyinLive("ni3hao3"), "nǐhǎo");
  assert.equal(convertPinyinLive("nv3"), "nǚ");
  assert.equal(convertPinyinLive("lv4"), "lǜ");
  assert.equal(convertPinyinLive("nu:3"), "nǚ");
  assert.equal(convertPinyinLive("ma5"), "ma");
  assert.equal(convertPinyinLive("你好"), "你好");
  assert.equal(applyToneToLast("hao", 3), "hǎo");
  assert.equal(applyToneToLast("hǎo", 2), "háo");
  assert.equal(applyToneToLast("n", "ü"), "nü");
  assert.equal(applyToneToLast("nu", "ü"), "nü");
});
