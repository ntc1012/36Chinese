import test from "node:test";
import assert from "node:assert/strict";
import { schedule, dueWords } from "../app/review.mjs";
test("review after one day then two days", () => {
  const first = schedule(null, true, 0);
  assert.equal(first.due, 86400000);
  assert.equal(schedule(first, true, 0).days, 2);
  assert.equal(schedule({ days: 40 }, true, 0).days, 60);
});
test("retry forgotten words in ten minutes", () => {
  const cards = {
    你: schedule({ days: 3 }, false, 0),
    我: schedule(null, true, 0),
  };
  assert.deepEqual(dueWords(cards, 599999), []);
  assert.deepEqual(dueWords(cards, 600000), ["你"]);
});
