import { test } from "node:test";
import assert from "node:assert/strict";
import { pitch } from "../app/pitch.mjs";
import { apply, empty } from "../app/sync.mjs";
import { stats } from "../app/stats.mjs";
test("pitch contours and pauses", () => {
  const signal = (f) => {
    let phase = 0;
    return Float32Array.from(
      { length: 16000 },
      (_, i) => 0.3 * Math.sin((phase += (2 * Math.PI * f(i / 16000)) / 16000)),
    );
  };
  assert.equal(pitch(new Float32Array(16000)), null);
  assert.equal(pitch(signal(() => 220)).center, 220);
  assert.equal(pitch(signal((t) => 110 + t * 120)).trend, "đi lên");
  assert.equal(pitch(signal((t) => 300 - t * 150)).trend, "đi xuống");
  assert.equal(
    pitch(signal((t) => 120 + Math.abs(t - 0.5) * 220)).trend,
    "hạ rồi lên",
  );
  const gap = signal(() => 180);
  gap.fill(0, 4000, 9000);
  assert.ok(pitch(gap).curve.includes(null));
});
test("shadow XP only once per sample including guest merge", () => {
  const event = { type: "shadow", id: "ma3", date: "2026-12-18" };
  const p = apply(apply(empty, event), { ...event, date: "2026-12-19" });
  const merged = apply(p, {
    type: "import",
    progress: apply(empty, { ...event, date: "2026-12-17" }),
  });
  assert.equal(merged.shadow.ma3, "2026-12-17");
  assert.equal(stats(merged, Date.now()).xp, 5);
});
