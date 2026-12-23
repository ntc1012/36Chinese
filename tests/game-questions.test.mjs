import test from "node:test";
import assert from "node:assert/strict";
import data from "../public/hsk.json" with { type: "json" };
import { indexWords } from "../app/vocab.mjs";
import { withPersonal } from "../app/decks.mjs";
import {
  poolOf,
  sources,
  pronunciation,
  label,
  quizzes,
} from "../app/game-questions.mjs";
import {
  battle,
  next,
  answer,
  wallet,
  matches,
  advance,
} from "../app/survivor.mjs";

const index = indexWords(data, []);
test("G04 keeps all HSK entries, including alternate readings", () => {
  const pool = poolOf(index.all);
  assert.equal(pool.length, 11092);
  assert.equal(new Set(pool.map((w) => w.id)).size, pool.length);
  assert.ok(pool.filter((w) => w.audio).length >= 7117);
  for (const w of pool) {
    const p = pronunciation(w);
    assert(matches(w, 2, w.pin), w.han);
    assert(matches(w, 5, p.numbered), w.han);
    assert(matches(w, 6, p.tones), w.han);
    assert(matches(w, 4, w.han), w.han);
  }
  assert.equal(pronunciation({ han: "好玩儿", pin: "hǎowánr" }).tones, "32");
  assert.equal(pronunciation({ han: "女儿", pin: "nǚ'ér" }).tones, "32");
  assert(matches({ han: "女孩", pin: "nǚhái" }, 5, "nv3 hai2"));
  assert(!matches({ han: "女孩", pin: "nǚhái" }, 6, "31"));
});
test("G04 sources respect archival, missing references and due cards", () => {
  const decks = {
    a: {
      name: "A",
      items: {
        "own:a": { custom: ["你好", "nǐ hǎo", "Chào"] },
        猫: { archived: true },
        missing: {},
      },
    },
  };
  const opts = sources(
    withPersonal(index, decks),
    decks,
    index.all.slice(0, 1),
  );
  assert.equal(
    opts.filter((o) => o.id.startsWith("topic:") && o.rows.length).length,
    32,
  );
  assert.equal(opts.find((o) => o.id === "due").rows.length, 1);
  const pool = poolOf(opts.find((o) => o.id === "deck:a").rows);
  assert.equal(pool.length, 1);
  assert.throws(() => battle("idle", 1, []));
  for (const quiz of Object.keys(quizzes)) {
    const g = battle("idle", 1, pool, quiz),
      w = wallet();
    assert.equal(new Set(g.choices.map((c) => label(c, quiz))).size, 4);
    assert(g.choices.includes(g.word));
    answer(g, w, quiz === "tone" ? label(g.word, quiz) : g.word.han);
    assert(g.reply.ok);
    next(g);
    assert.equal(g.word.id, "own:a");
  }
  for (const level of [4, 5, 6]) {
    const g = battle("typing", level, pool),
      w = wallet();
    advance(g, w, 500);
    assert.equal(g.remaining, 30000);
    answer(g, w, ["你好", "ni3hao3", "33"][level - 4]);
    assert(g.reply.ok && g.reply.gold > 0n);
  }
});
test("listening excludes homophones from distractors", () => {
  const pool = poolOf([
    ["他", "tā", "Anh ấy"],
    ["她", "ta1", "Cô ấy"],
  ]);
  const g = battle("idle", 1, pool, "listen");
  assert.equal(g.choices.filter((w) => pool.includes(w)).length, 1);
});
