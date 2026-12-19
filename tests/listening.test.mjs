import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { recording, nextPosition, createPlayer } from "../app/listening.mjs";
test("recordings match HSK readings and local syllable files", () => {
  const words = JSON.parse(readFileSync("public/hsk.json", "utf8"));
  const urls = words.map(recording).filter(Boolean);
  assert.equal(urls.length, 7117);
  for (const url of new Set(urls))
    if (url.startsWith("/"))
      assert(existsSync("public" + decodeURIComponent(url)), url);
  assert.equal(recording(["行", "háng"]), "/pinyin/hang2.mp3");
  assert.equal(recording(["行", "xíng"]), "/pinyin/xing2.mp3");
  assert.equal(recording(["地道", "dìdào"]), null);
  assert.match(
    decodeURIComponent(recording(["爱好", "àihào"])),
    /cmn-爱好.mp3$/,
  );
});
test("repeat before advancing and stop at the last word", () => {
  assert.deepEqual(nextPosition(0, 1, 2, 2), [0, 2]);
  assert.deepEqual(nextPosition(0, 2, 2, 2), [1, 1]);
  assert.equal(nextPosition(1, 2, 2, 2), null);
});
test("fallback, pause, replay and stop ignore old callbacks", () => {
  let audio, voice;
  globalThis.window = globalThis;
  globalThis.Audio = class {
    constructor() {
      audio = this;
    }
    play() {
      return Promise.resolve();
    }
    pause() {}
    removeAttribute() {}
    load() {}
  };
  globalThis.SpeechSynthesisUtterance = class {};
  globalThis.speechSynthesis = {
    getVoices: () => [],
    speak: (v) => {
      voice = v;
    },
    cancel() {},
  };
  const p = createPlayer();
  p.configure({ rate: 0.75, times: 2 });
  p.play([
    ["行", "xíng"],
    ["爱好", "àihào"],
  ]);
  assert.equal(audio.playbackRate, 0.75);
  const ended = audio.onended;
  audio.onerror();
  assert.equal(p.snapshot().source, "Giọng trình duyệt");
  const old = voice.onend;
  p.jump(1);
  old();
  ended();
  assert.equal(p.snapshot().index, 1);
  p.toggle();
  assert(p.snapshot().paused);
  p.toggle();
  audio.onended();
  p.stop();
  assert.equal(p.snapshot().rows.length, 0);
});
