import test from "node:test";
import assert from "node:assert/strict";
import source from "../public/hsk.json" with { type: "json" };
import { indexWords, bands } from "../app/vocab.mjs";
import { readings, passage, addWord, entryId } from "../app/reading.mjs";
import { apply, empty } from "../app/sync.mjs";
import { withPersonal } from "../app/decks.mjs";
import { stats } from "../app/stats.mjs";
const index = indexWords(source, []);
test("reading words, answer keys and evidence resolve for every level", () => {
  assert.equal(new Set(readings.map((a) => a.id)).size, readings.length);
  for (const level of bands)
    assert.equal(readings.filter((a) => a.level === level).length, 4);
  for (const a of readings) {
    assert.equal(a.quiz.length, 3);
    const lines = passage(a, index.byId);
    for (const line of lines) {
      assert.ok(line.vi && line.zh);
      assert.doesNotMatch(line.zh, /[a-z0-9]/);
      for (const word of line.words)
        if (/\p{Script=Han}/u.test(word.text))
          assert.ok(word.key && word.meaning && word.pinyin, word.text);
    }
    for (const q of a.quiz) {
      assert.ok(q.ask && q.options[q.key] && lines[q.evidence]);
      assert.equal(new Set(q.options).size, 3);
    }
  }
});
test("word senses and extended words survive saving to a personal deck", () => {
  const words = readings.flatMap((a) =>
    passage(a, index.byId).flatMap((l) => l.words),
  );
  const classifier = words.find((w) => w.text === "只"),
    extra = words.find((w) => w.text === "策展人");
  assert.equal(classifier.pinyin, "zhī");
  const first = apply(empty, addWord(classifier, "d", "Bài đọc"));
  const next = apply(first, addWord(extra, "d"));
  const p = apply(next, addWord(extra, "d"));
  assert.equal(Object.keys(p.decks.d.items).length, 2);
  assert.equal(
    withPersonal(index, p.decks).byId.get(entryId(extra, "d"))[1],
    "cèzhǎnrén",
  );
});
test("correct reading answers earn XP once after replay and import", () => {
  const event = { type: "reading", id: "tea-0", date: "2026-12-18" };
  const p = apply(empty, event);
  const merged = apply(apply(p, { ...event, date: "2026-12-19" }), {
    type: "import",
    progress: p,
  });
  assert.equal(stats(merged, Date.now()).xp, 5);
});
