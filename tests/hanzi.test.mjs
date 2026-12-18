import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hanzi } from "../app/writing.mjs";
const data = (name) =>
  JSON.parse(readFileSync("public/" + name + ".json", "utf8"));
const chars = data("characters"),
  parts = data("components"),
  radicals = data("radicals");
test("Kangxi order, HSK readings and writing coverage", () => {
  assert.equal(radicals.length, 214);
  radicals.forEach((r, i) => {
    assert.equal(r.id, i + 1);
    assert.equal(chars[r.char].rad, r.id);
    assert(chars[r.char].write && r.name && r.meaning);
  });
  const hsk = hanzi(
    data("hsk")
      .map((w) => w[0])
      .join(""),
  );
  assert.equal(hsk.length, 2971);
  for (const c of hsk)
    assert(chars[c]?.hv && !chars[c].reference && chars[c].write, c);
  for (const [c, row] of Object.entries(chars))
    if (row.write) assert.equal(hanzi(c)[0], c);
});
test("components form complete IDS trees and preserve semantic and sound cues", () => {
  assert.deepEqual(parts.妈, { ids: "⿰女马", semantic: "女", phonetic: "马" });
  assert.equal(chars.河.rad, 85);
  for (const [c, { ids }] of Object.entries(parts)) {
    let need = 1;
    for (const k of ids) {
      assert(need > 0, c);
      need += "⿲⿳".includes(k)
        ? 2
        : "⿰⿱⿴⿵⿶⿷⿸⿹⿺⿻".includes(k)
          ? 1
          : -1;
    }
    assert.equal(need, 0, c);
  }
});
