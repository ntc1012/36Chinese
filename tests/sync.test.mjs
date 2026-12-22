import test from "node:test";
import assert from "node:assert/strict";
import {
  apply,
  empty,
  MAX_PROGRESS_BYTES,
  progressBytes,
  synchronize,
} from "../app/sync.mjs";
test("guest imports preserve cloud schedules and combine histories once", () => {
  const cloud = {
    cards: { 我: { days: 4, due: 5 } },
    saved: ["我"],
    days: { today: ["我"] },
  };
  const change = {
    type: "import",
    progress: {
      cards: { 我: { days: 1, due: 3 } },
      saved: ["我", "你"],
      days: { today: ["你"] },
    },
  };
  const merged = apply(cloud, change);
  assert.deepEqual(merged, {
    ...cloud,
    saved: ["我", "你"],
    days: { today: ["我", "你"] },
  });
  assert.deepEqual(apply(merged, change), merged);
});
test("concurrent revision is rebased before a retry", async () => {
  let writes = 0,
    read = 0;
  const client = {
    from() {
      let update;
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        update(data) {
          update = data;
          return this;
        },
        maybeSingle() {
          if (!update)
            return {
              data: {
                revision: ++read,
                progress: read === 1 ? empty : { ...empty, saved: ["他"] },
              },
            };
          if (++writes === 1) return { data: null };
          assert.equal(update.revision, 3);
          return { data: { revision: 3 } };
        },
      };
    },
  };
  assert.deepEqual(
    (
      await synchronize(client, "id", [
        { type: "bookmark", save: true, word: "我" },
      ])
    ).saved,
    ["他", "我"],
  );
});
test("progressBytes measures UTF-8 JSON size against the 2MB safety cap", () => {
  assert(MAX_PROGRESS_BYTES < 2_000_000);
  const small = { ...empty, saved: ["你好"] };
  const expected = Buffer.byteLength(JSON.stringify(small), "utf8");
  assert.equal(progressBytes(small), expected);
  assert(progressBytes(small) < MAX_PROGRESS_BYTES);
  const large = { ...empty, saved: ["好".repeat(700_000)] };
  assert(progressBytes(large) > MAX_PROGRESS_BYTES);
});
