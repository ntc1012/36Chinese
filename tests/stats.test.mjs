import { test } from "node:test";
import assert from "node:assert/strict";
import { stats } from "../app/stats.mjs";
import { empty, apply } from "../app/sync.mjs";
test("daily XP survives replays, guest import and midnight", () => {
  const date = "2026-1-1",
    now = new Date(2026, 0, 1, 12).getTime();
  let p = {
    ...empty,
    days: { "2025-12-31": ["一"], [date]: [..."一二三四五六"] },
  };
  const events = [
    { type: "writing", char: "人", errors: 2 },
    { type: "writing", char: "人", errors: 0 },
    { type: "writing", char: "好", errors: 1 },
    { type: "minute", slot: 2 },
    { type: "tone", mode: "single", score: 8 },
  ];
  for (const event of [...events, ...events]) p = apply(p, { ...event, date });
  const s = stats(apply(p, { type: "import", progress: p }), now);
  assert.equal(s.today.points, 27 + 15 + 20 + 50);
  assert.equal(s.xp, 117);
  assert.equal(s.minutes, 1);
  assert.equal(s.streak, 2);
  assert.equal(s.today.completed, 3);
  const next = stats(p, now + 86400000);
  assert.equal(next.streak, 2);
  assert.equal(next.today.completed, 0);
  assert.equal(stats(p, now + 172800000).streak, 0);
  assert.equal(
    stats(
      {
        ...empty,
        days: { [date]: Array.from({ length: 100 }, (_, i) => String(i)) },
      },
      now,
    ).level,
    2,
  );
});
