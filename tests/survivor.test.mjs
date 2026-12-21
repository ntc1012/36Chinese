import test from "node:test";
import assert from "node:assert/strict";
import {
  createMatch,
  goal,
  clipSize,
  tick,
  resize,
  lexicon,
} from "../app/survivor.mjs";
function advance(g, n, action = {}) {
  for (let i = 0; i < n; i++)
    tick(g, { x: 0, y: 0, angle: 0, ...action }, 0.01);
}
function shoot(g, e) {
  advance(g, 1, { angle: Math.atan2(e.y - g.y, e.x - g.x), fire: true });
  advance(g, 115);
}
test("one valid target per round, misses cost combo and all rounds can be won", () => {
  const g = createMatch(640, 440);
  assert.equal(new Set(lexicon.map((w) => w.vi)).size, lexicon.length);
  g.combo = 2;
  shoot(
    g,
    g.enemies.find((e) => e.word !== g.target),
  );
  assert.equal(g.combo, 0);
  assert(g.missed.has(g.target));
  for (let i = 0; i < goal; i++) {
    assert.equal(g.enemies.filter((e) => e.word === g.target).length, 1);
    shoot(
      g,
      g.enemies.find((e) => e.word === g.target),
    );
    assert.equal(g.kills, i + 1);
    if (g.reload) advance(g, 90);
  }
  assert(g.finished && g.hp > 0);
});
test("bounds, dash cooldown, reload, resize and defeat", () => {
  const g = createMatch(640, 440);
  advance(g, 1, { dash: true, fire: true });
  const x = g.x;
  advance(g, 1, { dash: true });
  assert.equal(x, g.x);
  assert.equal(g.ammo, clipSize - 1);
  advance(g, 95, { reload: true, x: 1 });
  assert.equal(g.ammo, clipSize);
  assert(g.x < g.w);
  resize(g, 420, 700);
  assert(g.x < 420 && g.y < 700);
  advance(g, 5000);
  assert.equal(g.hp, 0);
  assert(g.finished);
});
