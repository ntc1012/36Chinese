import test from "node:test";
import assert from "node:assert/strict";
import {
  wallet,
  price,
  quote,
  upgrade,
  snapshot,
  rewardWord,
  idle,
  dayKey,
  damage,
  maxHp,
  unit,
} from "../app/legends-economy.mjs";
import { replay, batch, enqueue, reconcile } from "../app/legends-sync.mjs";
import { apply, empty, synchronize } from "../app/sync.mjs";

test("exact bulk prices, partial capped purchase and MAX beyond safe integers", () => {
  const a = wallet({ gold: 10n ** 50n }),
    b = wallet(snapshot(a));
  for (let i = 0; i < 100; i++) assert(upgrade(a));
  assert(upgrade(b, "power", 100));
  assert.deepEqual(a, b);
  const { n, cost } = quote(b, "power", "MAX");
  assert(n > BigInt(Number.MAX_SAFE_INTEGER));
  assert(cost <= b.gold && price(b, "power", n + 1n) > b.gold);
  assert(upgrade(b, "power", n));
  assert.equal(upgrade(b), false);
  assert.deepEqual(wallet(snapshot(b)), b);
  const c = wallet({ gold: 10000000, speed: 36 });
  assert.equal(quote(c, "speed", "100").n, 4n);
  assert(upgrade(c, "speed", 4));
  assert.equal(quote(c, "speed", "MAX").capped, true);
  assert(!upgrade(c, "speed"));
  assert(!upgrade(c, "jade"));
});
test("daily unique words across modes, typing limit and gem sink", () => {
  const w = wallet();
  const day = dayKey(Date.parse("2026-12-20T16:59:00Z"));
  const event = { day, level: 1, combo: 1, han: "牛奶" };
  for (let i = 0; i < 6; i++) rewardWord(w, event);
  assert.equal(w.gold, 30n);
  for (let i = 0; i < 29; i++)
    rewardWord(w, { ...event, han: "题" + i, level: null });
  assert.equal(w.gems, 3n);
  rewardWord(w, event);
  assert.equal(w.gems, 3n);
  const nextDay = dayKey(Date.parse("2026-12-20T17:00:00Z"));
  assert.notEqual(nextDay, day);
  rewardWord(w, { ...event, day: nextDay });
  assert.equal(w.gold, 40n);
  assert.equal(Object.keys(w.words).length, 1);
  assert(upgrade(w, "jade"));
  assert.equal(w.gems, 1n);
  assert.equal(damage(w), 13n);
});
test("combat boundaries, fractional earnings, death and recovery are stable on replay", () => {
  const a = wallet({
    power: 6,
    speed: 23,
    drain: 7,
    crit: 31,
    fortune: 4,
    armor: 3,
    bonus: 2701,
  });
  const b = wallet(snapshot(a));
  idle(a, 72000);
  for (let i = 0; i < 360; i++) idle(b, 200);
  assert.deepEqual(a, b);
  assert(a.strikes > 72 && a.kills > 0 && a.gold > 0);
  const c = wallet({ hero: 1 });
  idle(c, 3000);
  assert.equal(c.revive, 5000);
  const count = c.strikes;
  idle(c, 5000);
  assert.equal(c.strikes, count);
  assert.equal(c.hero, maxHp(c));
});
test("concurrent upgrades, retries and unrelated lesson changes cannot double spend or replace a game", async () => {
  const seed = { gold: 100, power: 1, energy: 0, beat: 500, hp: 12 };
  const cmd = {
    type: "legends",
    device: "a",
    seed,
    ops: [{ seq: 1, type: "buy", key: "power", count: "1", from: "1" }],
  };
  const one = apply(empty, cmd);
  assert.deepEqual(apply(one, cmd), one);
  let reads = 0;
  const client = {
    from() {
      let patch;
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        update(p) {
          patch = p;
          return this;
        },
        async maybeSingle() {
          if (!patch)
            return {
              data: { progress: ++reads === 1 ? empty : one, revision: reads },
            };
          return { data: reads === 1 ? null : { revision: 3 } };
        },
      };
    },
  };
  const result = await synchronize(client, "id", [{ ...cmd, device: "b" }]);
  assert.equal(result.legends.wallet.gold, "40");
  assert.equal(result.legends.wallet.power, "2");
  assert.equal(result.legends.wallet.beat, 10000);
  assert.equal(result.legends.wallet.energy, 0);
  assert.deepEqual(
    apply(result, { type: "bookmark", word: "猫", save: true }).legends,
    result.legends,
  );
});
test("unacknowledged time and answers remain separate while upload is in flight", () => {
  const s = { device: "a", ops: [], seq: 0, w: wallet() };
  enqueue(s, { type: "time", ms: 10000 });
  idle(s.w, 10000);
  const first = batch(s);
  enqueue(s, { type: "time", ms: 5000 });
  idle(s.w, 5000);
  const event = { day: "2026-12-21", han: "狗", level: 2, combo: 1 };
  enqueue(s, { type: "answer", event });
  rewardWord(s.w, event);
  assert.equal(first.ops[0].ms, 10000);
  const ack = replay(null, first);
  assert.equal(reconcile(s, ack), false);
  assert.equal(s.ops.length, 2);
  const done = replay(ack, batch(s));
  assert.equal(reconcile(s, done), false);
  assert.equal(s.ops.length, 0);
  assert.equal(s.w.energy, 100 * unit);
});
