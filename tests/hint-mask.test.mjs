import test from "node:test";
import assert from "node:assert/strict";
import { buildMask, nextHintCount } from "../app/hint-mask.mjs";

test("buildMask keeps punctuation visible and highlights matched and revealed Hanzi", () => {
  const slots = buildMask("我爱你。", "我", 0, "han");
  assert.deepEqual(slots, [
    { text: "我", state: "matched" },
    { text: "爱", state: "hidden" },
    { text: "你", state: "hidden" },
    { text: "。", state: "punct" },
  ]);
  assert.equal(nextHintCount("我爱你。", "我", 0, "han"), 2);
  const revealed = buildMask("我爱你。", "我", 2, "han");
  assert.equal(revealed[0].state, "revealed");
  assert.equal(revealed[1].state, "revealed");
  assert.equal(revealed[2].state, "hidden");
  assert.equal(revealed[3].state, "punct");
  assert.equal(nextHintCount("我爱你。", "我", 2, "han"), 3);
  assert.equal(nextHintCount("我爱你。", "我爱你", 0, "han"), 3);
});

test("buildMask compares Pinyin syllables accurately", () => {
  const slots = buildMask("nǐ hǎo", "ni3", 0, "pin");
  assert.deepEqual(slots, [
    { text: "nǐ", state: "matched" },
    { text: "hǎo", state: "hidden" },
  ]);
  assert.equal(nextHintCount("nǐ hǎo", "ni3", 0, "pin"), 2);
});

test("buildMask preserves Vietnamese tones when matching words", () => {
  const slots = buildMask("Tôi đi học.", "tôi di", 0, "vi");
  assert.deepEqual(slots, [
    { text: "Tôi", state: "matched" },
    { text: "đi", state: "hidden" },
    { text: "học.", state: "hidden" },
  ]);
  assert.equal(nextHintCount("Tôi đi học.", "tôi di", 0, "vi"), 2);
});
