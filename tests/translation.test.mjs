import test from "node:test";
import assert from "node:assert/strict";
import {
  topics,
  compare,
  taskKey,
  earned,
  unlocked,
} from "../app/translation.mjs";
import { apply, empty } from "../app/sync.mjs";
import { stats } from "../app/stats.mjs";

test("all topics support translation and reconstruction", () => {
  assert.equal(topics.length, 24);
  const ids = new Set();
  const clips = new Set();
  for (const t of topics) {
    assert.equal(t.items.length, 5);
    for (const [i, l] of t.items.entries()) {
      assert(!clips.has(l.zh), l.zh);
      clips.add(l.zh);
      assert(l.pinyin && l.note && l.words.split(" ").length >= 3);
      for (const answer of [l.vi, ...l.alsoVi])
        assert(compare(l, "vi", answer.toUpperCase()).correct);
      for (const answer of [l.zh, ...l.alsoZh])
        assert(compare(l, "zh", answer).correct);
      assert(compare(l, "order", l.words).correct);
      for (const mode of ["vi", "zh", "order"]) {
        assert(!compare(l, mode, "").correct);
        ids.add(taskKey(t, mode, i));
      }
    }
  }
  assert.equal(ids.size, 360);
});
test("distinguish incorrect order, missing words and Vietnamese tones", () => {
  const q = topics[0].items[0];
  assert(compare(q, "zh", "你 什么 名字 叫").order);
  assert(compare(q, "zh", "你叫什么？").correct);
  assert(!compare(q, "vi", "Ban ten la gi").correct);
  assert.equal(compare(q, "zh", "你叫").errors.length, 2);
});
test("threshold is per mode and progress is idempotent across imports", () => {
  const t = topics[0];
  let p = empty;
  const pass = (i, mode = "zh") => ({
    type: "translation",
    id: taskKey(t, mode, i),
    date: "2026-12-19",
  });
  for (let i = 0; i < 3; i++) p = apply(p, pass(i));
  p = apply(p, pass(3, "vi"));
  assert.equal(unlocked(p.translation), 0);
  const guest = apply(empty, pass(3));
  p = apply(p, { type: "import", progress: guest });
  p = apply(p, { ...pass(3), date: "2026-12-20" });
  assert.equal(unlocked(p.translation), 1);
  assert.equal(earned(t, "zh", p.translation), 4);
  assert.equal(stats(p, new Date(2026, 11, 19, 12)).today.points, 25);
});
