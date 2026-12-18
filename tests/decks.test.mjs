import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apply, empty } from "../app/sync.mjs";
import { indexWords, searchWords } from "../app/vocab.mjs";
import { topics, withPersonal, importRows } from "../app/decks.mjs";
import { words } from "../app/data.ts";
const base = indexWords(
  JSON.parse(readFileSync("public/hsk.json", "utf8")),
  words,
);
test("all topic cards resolve by sense", () => {
  assert.equal(topics.length, 16);
  for (const d of topics) {
    assert.equal(Object.keys(d.items).length, 12);
    for (const k of Object.keys(d.items)) assert(base.byId.has(k), k);
  }
});
test("import, replay, guest merge and removal keep shared HSK records", () => {
  const custom = [
    "珍珠奶茶",
    "zhēnzhū nǎichá",
    "Trà sữa trân châu tự pha",
    "ít đường",
    "1",
  ];
  const { additions, duplicates, errors } = importRows(
    [["你好"], custom, custom, ["xyz"]],
    base,
    {},
    () => "x",
  );
  assert.equal(duplicates, 1);
  assert.deepEqual(errors, [4]);
  const create = {
    type: "deck",
    create: true,
    name: "Tea",
    id: "a",
    add: true,
    items: additions,
  };
  const p = apply(apply(empty, create), create);
  const merged = apply(apply(empty, { type: "import", progress: p }), {
    type: "deck",
    id: "a",
    items: { "own:x": { archived: true } },
  });
  const index = withPersonal(base, merged.decks);
  assert.equal(
    searchWords(index, [index.byId.get("own:x")], "tra sua").length,
    1,
  );
  assert.deepEqual(merged.decks.a.items["own:x"], {
    custom: custom.slice(0, 3),
    hard: true,
    archived: true,
    note: "ít đường",
  });
  const gone = apply(
    { ...merged, cards: { "own:x": {}, 你好: {} }, saved: ["own:x", "你好"] },
    { type: "deck", id: "a", remove: true },
  );
  assert.deepEqual(gone.saved, ["你好"]);
  assert.deepEqual(gone.cards, { 你好: {} });
  assert(!gone.decks);
});
