import test from "node:test";
import assert from "node:assert/strict";
import { apply, empty } from "../app/sync.mjs";

const plan = { band: "3", goal: "read", minutes: 15 };
test("B01 plan survives study events, skip and editing retain progress", () => {
  const profile = apply(empty, { type: "plan", plan });
  const studied = apply(profile, { type: "bookmark", word: "好", save: true });
  assert.deepEqual(studied.plan, plan);
  const skipped = apply(studied, { type: "plan", plan: null });
  assert.equal(
    apply(skipped, { type: "minute", date: "2026-12-23", slot: 1 }).plan,
    null,
  );
  assert.deepEqual(skipped.saved, ["好"]);
});
test("B01 guest import never replaces an existing account plan", () => {
  const change = { type: "import", progress: { ...empty, plan } };
  assert.deepEqual(apply(empty, change).plan, plan);
  const account = { ...empty, plan: { ...plan, minutes: 30 } };
  assert.equal(apply(account, change).plan.minutes, 30);
});
