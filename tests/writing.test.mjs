import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import {
  bucket,
  direction,
  hanzi,
  writingIndex,
  starters,
} from "../app/writing.mjs";
import { apply, empty } from "../app/sync.mjs";
import { indexWords } from "../app/vocab.mjs";

test("all HSK characters have stroke data", () => {
  const data = JSON.parse(readFileSync("public/hsk.json", "utf8"));
  const index = writingIndex(indexWords(data, []).all);
  const files = new Set(readdirSync("node_modules/hanzi-writer-data"));
  assert.equal(index.size, 2971);
  for (const c of [...index.keys(), ...starters]) {
    assert(files.has(c + ".json"), c);
    assert(bucket(c) >= 0 && bucket(c) < 512);
  }
  assert.equal(index.get("人").word[0], "人");
  assert.deepEqual(hanzi("你好…你好！"), ["你", "好"]);
});
test("stroke directions use the upward-positive source coordinate system", () => {
  assert.equal(
    direction([
      [0, 0],
      [90, 0],
    ]),
    "sang phải",
  );
  assert.equal(
    direction([
      [0, 0],
      [0, -90],
    ]),
    "đi xuống",
  );
  assert.equal(
    direction([
      [0, 0],
      [-100, -125],
    ]),
    "xuống trái",
  );
});
test("keep the fewest errors on import, repeated sync and subsequent study", () => {
  const first = apply(empty, { type: "writing", char: "人", errors: 2 });
  const better = apply(first, { type: "writing", char: "人", errors: 0 });
  const merged = apply(better, {
    type: "import",
    progress: { ...empty, writing: { 人: 1, 好: 3 } },
  });
  const next = apply(merged, { type: "tone", mode: "single", score: 10 });
  assert.deepEqual(next.writing, { 人: 0, 好: 3 });
  assert.deepEqual(next.cards, {});
  assert.deepEqual(next.days, {});
});
