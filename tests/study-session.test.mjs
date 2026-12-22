import test from "node:test";
import assert from "node:assert/strict";
import {
  checkRecall,
  matchGroups,
  nextRecallQueue,
  quizChoices,
  summarizeMastery,
} from "../app/study-session.mjs";

const rows = [
  ["你好", "nǐ hǎo", "Xin chào", "", "", "1", "你好", "你好"],
  ["谢谢", "xièxie", "Cảm ơn", "", "", "1", "谢谢", "謝謝"],
  ["再见", "zàijiàn", "Tạm biệt", "", "", "1", "再见", "再見"],
  ["学习", "xuéxí", "Học tập", "", "", "1", "学习", "學習"],
  ["苹果", "píngguǒ", "Quả táo", "", "", "1", "苹果", "蘋果"],
];

test("matchGroups deduplicates and avoids trailing 1-pair groups", () => {
  const groups = matchGroups([...rows, rows[0]], 4, () => 0.5);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].left.length, 3);
  assert.equal(groups[1].left.length, 2);
  for (const g of groups) {
    assert.deepEqual(
      new Set(g.left.map((x) => x.id)),
      new Set(g.right.map((x) => x.id)),
    );
  }
});

test("quizChoices returns 4 unique options and prefers same HSK band", () => {
  const pool = [
    ...rows,
    ["经济", "jīngjì", "Kinh tế", "", "", "5", "经济", "經濟"],
    ["发展", "fāzhǎn", "Phát triển", "", "", "5", "发展", "發展"],
  ];
  const opts = quizChoices(rows[0], rows, pool, () => 0.2);
  assert.equal(opts.length, 4);
  assert.equal(opts.filter((o) => o.correct).length, 1);
  assert.equal(new Set(opts.map((o) => o.id)).size, 4);
  assert.equal(new Set(opts.map((o) => o.vi)).size, 4);
  const poolIds = new Set(rows.map((w) => w[6]));
  assert(opts.every((o) => poolIds.has(o.id)));
});

test("checkRecall accepts Hanzi, traditional, marked/digit pinyin and flags tone errors", () => {
  const word = rows[1]; // 谢谢 xièxie / 謝謝
  assert.deepEqual(checkRecall(word, "谢谢"), { ok: true, kind: "han" });
  assert.deepEqual(checkRecall(word, "謝謝。"), { ok: true, kind: "han" });
  assert.deepEqual(checkRecall(word, "xièxie"), { ok: true, kind: "pinyin" });
  assert.deepEqual(checkRecall(word, "xie4xie5"), { ok: true, kind: "pinyin" });
  assert.deepEqual(checkRecall(word, "xie2xie4"), { ok: false, kind: "tone" });
  assert.deepEqual(checkRecall(word, "nihao"), { ok: false, kind: "miss" });
  assert.deepEqual(checkRecall(word, ""), { ok: false, kind: "miss" });
});

test("nextRecallQueue advances on hit and re-queues misses shortly", () => {
  assert.deepEqual(nextRecallQueue(["a", "b", "c", "d"], true), ["b", "c", "d"]);
  assert.deepEqual(nextRecallQueue(["a", "b", "c", "d"], false), [
    "b",
    "c",
    "a",
    "d",
  ]);
  assert.deepEqual(nextRecallQueue(["a"], false), ["a"]);
  assert.deepEqual(nextRecallQueue(["a"], true), []);
});

test("summarizeMastery marks words with zero mistakes as known", () => {
  const out = summarizeMastery(rows.slice(0, 3), { 谢谢: 1 });
  assert.deepEqual(
    out.map((r) => [r.id, r.known]),
    [
      ["你好", true],
      ["谢谢", false],
      ["再见", true],
    ],
  );
});
