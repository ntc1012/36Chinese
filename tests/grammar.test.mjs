import assert from "node:assert/strict";
import test from "node:test";
import lessons from "../app/grammar.json" with { type: "json" };
import { shuffleChunks, gradeGrammar, sentence } from "../app/grammar.mjs";
import { stats } from "../app/stats.mjs";
import { apply, empty } from "../app/sync.mjs";
test("every grammar lesson has two solvable exercises", () => {
  assert.equal(new Set(lessons.map((l) => l.id)).size, 106);
  assert.equal(new Set(lessons.map((l) => l.level)).size, 7);
  for (const l of lessons) {
    for (const k of [
      "title",
      "rule",
      "pattern",
      "pinyin",
      "vi",
      "why",
      "answer",
      "wrong",
    ])
      assert(l[k], l.id);
    const parts = l.example.split(" ");
    const scrambled = shuffleChunks(parts);
    assert.deepEqual(gradeGrammar(l, l.wrong, scrambled), [false, false]);
    assert.deepEqual(gradeGrammar(l, l.answer, parts), [true, true]);
    assert.deepEqual(scrambled.sort(), parts.sort());
    assert.match(sentence(l), /[。？！]$/);
  }
});
test("grammar first mastery awards XP once across retries and guest imports", () => {
  const event = {
    type: "grammar",
    id: lessons[0].id,
    score: 2,
    date: "2026-12-19",
  };
  const partial = apply(empty, { ...event, score: 0 });
  const now = new Date(2026, 11, 19, 12).getTime();
  assert.equal(stats(partial, now).xp, 0);
  const guest = apply(partial, event);
  const merged = apply(apply(empty, { ...event, date: "2027-1-1" }), {
    type: "import",
    progress: guest,
  });
  const repeat = apply(merged, { ...event, score: 1 });
  assert.deepEqual(repeat.grammar, guest.grammar);
  assert.equal(stats(repeat, now).today.points, 25);
  assert.equal(stats(repeat, now).xp, 25);
});
