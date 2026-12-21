import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { indexWords, keyOf, searchWords, bands } from "../app/vocab.mjs";
const source = JSON.parse(
  readFileSync(new URL("../public/hsk.json", import.meta.url)),
);
const index = indexWords(source, [
  ["你好", "nǐ hǎo", "Xin chào"],
  ["我", "wǒ", "Tôi", "我很好。", "Tôi khỏe."],
]);
test("GF 0025-2021 counts, meanings and unique review IDs", () => {
  assert.deepEqual(
    bands.map((b) => index.groups.get(b).length),
    [500, 772, 973, 1000, 1071, 1140, 5636],
  );
  assert.equal(new Set(index.all.map(keyOf)).size, 11092);
  assert(
    index.all.every(([h, pin, vi]) => h.trim() && pin.trim() && vi.trim()),
  );
  assert.equal(index.byId.get("我")[3], "我很好。");
  assert.equal(index.byId.get("你好")[2], "Xin chào");
});
test("Pinyin, traditional characters, Vietnamese and homographs", () => {
  const find = (q) => searchWords(index, index.all, q);
  for (const q of ["xue xi", "xuéxí", "xue2xi2", "學習", "hoc tap"])
    assert(
      find(q)
        .slice(0, 5)
        .some((w) => w[0] === "学习"),
      q,
    );
  const readings = find("还").filter((w) => w[0] === "还");
  assert.deepEqual(
    readings.map((w) => w[1]),
    ["hái", "huán"],
  );
  assert.notEqual(...readings.map(keyOf));
});

test("reviewed examples fill empty HSK senses with attribution", async () => {
  const { words } = await import("../app/data.ts");
  const actual = indexWords(source, words);
  const credits = readFileSync("public/example-sources.txt", "utf8");
  const pairs = JSON.parse(readFileSync("app/reviewed-examples.json", "utf8"));
  const seen = new Set();
  for (const [id, pair] of Object.entries(pairs)) {
    const row = actual.byId.get(id);
    assert.deepEqual(row.slice(3, 5), pair);
    assert(pair[0].includes(row[0]) && pair[1].trim());
    assert(!seen.has(pair[0]));
    seen.add(pair[0]);
    assert(
      credits
        .split("\n")
        .some(
          (line) =>
            line.startsWith(id + " · ") &&
            line.split("tatoeba.org/en/sentences/show/").length === 3,
        ),
    );
  }
  assert.equal(
    seen.size,
    readFileSync("scripts/reviewed.tsv", "utf8").trim().split("\n").length,
  );
});
