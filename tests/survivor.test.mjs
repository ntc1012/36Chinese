import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  encode,
  answer,
  battle,
  capacity,
  damage,
  goal,
  lexicon,
  matches,
  next,
  numbered,
  price,
  stage,
  unit,
  upgrade,
  wallet,
} from "../app/survivor.mjs";
function seconds(g, w, n) {
  for (let i = 0; i < n; i++) advance(g, w, 1000);
}
test("typing with tones, neutral syllables and Hanzi input", () => {
  for (const word of lexicon) {
    assert(matches(word, 2, numbered(word)));
    assert(matches(word, 2, word.pin));
    assert(matches(word, 3, word.han));
    assert(!matches(word, 4, word.pin));
  }
  const apple = lexicon[0];
  assert(matches(apple, 1, "Ping Guo"));
  assert(!matches(apple, 2, "pingguo"));
  assert(matches(apple, 2, "ping2 guo3"));
  assert(!matches(apple, 2, "ping1guo3"));
  assert(
    matches(
      lexicon.find((v) => v.han === "朋友"),
      2,
      "peng2you0",
    ),
  );
});
test("20 minutes of idle income then no more gold, progress or banking time", () => {
  const g = battle("idle"),
    w = wallet();
  seconds(g, w, 60);
  assert.equal(w.energy, 95 * unit);
  assert(w.gold > 0 && stage(w) > 1);
  g.paused = true;
  const frozen = encode(w);
  seconds(g, w, 100);
  g.paused = false;
  advance(g, w, 86400000);
  assert.equal(encode(w), frozen);
  seconds(g, w, 1140);
  assert.equal(w.energy, 0);
  const saved = wallet(JSON.parse(encode(w)));
  seconds(battle("idle"), saved, 7200);
  assert.equal(saved.gold, w.gold);
  assert.equal(saved.kills, w.kills);
  assert.equal(saved.energy, 0);
  answer(g, saved, g.word.han);
  assert.equal(saved.energy, 10 * unit);
  seconds(g, saved, 120);
  assert(saved.gold > w.gold);
  assert.equal(saved.energy, 0);
});
test("no payment for kill after fractional last energy expires", () => {
  const w = wallet({ energy: 100, beat: 850, hp: 1 });
  advance(battle("idle"), w, 200);
  assert.equal(w.gold, 0n);
  assert.equal(w.hp, 36n);
});
test("four choices, no double claims, combo boost and shared upgrades", () => {
  const g = battle("idle"),
    w = wallet({ energy: 0 });
  for (let i = 0; i < 5; i++) {
    assert.equal(new Set(g.choices.map((v) => v.vi)).size, 4);
    assert(g.choices.includes(g.word));
    answer(g, w, g.word.han);
    answer(g, w, g.word.han);
    next(g);
  }
  assert.equal(w.energy, 50 * unit);
  assert.equal(damage(w), 24n);
  assert(!upgrade(w));
  seconds(g, w, 30);
  assert.equal(damage(w), 12n);
  const t = battle("typing", 3);
  for (let i = 0; i < goal; i++) {
    answer(t, w, t.word.han);
    next(t);
  }
  assert(t.finished);
  assert.equal(t.earned, BigInt(20 * goal));
  assert.equal(w.energy, capacity);
  const balance = w.gold - price(w);
  assert(upgrade(w));
  assert.equal(w.gold, balance);
  assert.equal(damage(w), 32n);
  seconds(g, w, 30);
  assert.equal(damage(w), 16n);
});
test("timeouts resolve once and lose a heart, no passive typing rewards", () => {
  const g = battle("typing"),
    w = wallet({ energy: 0 });
  for (let i = 0; i < 3; i++) {
    seconds(g, w, 40);
    answer(g, w, g.word.pin);
    next(g);
  }
  assert(g.finished);
  assert.equal(g.missed.size, 3);
  assert.equal(w.gold + BigInt(w.energy), 0n);
});
