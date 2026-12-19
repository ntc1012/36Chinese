import clips from "./audio-index.json" with { type: "json" };
import { parseInput, audioName } from "./pinyin.mjs";
const local = new Set(clips.local),
  words = new Set(clips.words),
  ambiguous = new Set(clips.ambiguous);
export function recording(row) {
  const [h, p] = row;
  let name = h;
  if (Array.from(h).length === 1 && p) {
    const { base, tone } = parseInput(p);
    const syllable = audioName(base, tone);
    if (tone && local.has(syllable)) name = syllable;
    else if (tone) return null;
  }
  if (name === h && ambiguous.has(h)) return null;
  if (name === h && !/\p{Script=Han}/u.test(h)) return null;
  if (local.has(name)) return "/pinyin/" + encodeURIComponent(name) + ".mp3";
  if (words.has(h))
    return (
      "https://raw.githubusercontent.com/hugolpz/audio-cmn/" +
      clips.rev +
      "/64k/hsk/cmn-" +
      encodeURIComponent(h) +
      ".mp3"
    );
  return null;
}
export function nextPosition(index, pass, times, length) {
  if (pass < times) return [index, pass + 1];
  return index + 1 < length ? [index + 1, 1] : null;
}
export function createPlayer() {
  let audio,
    voice,
    timer,
    deadline,
    version = 0;
  let state = {
    rows: [],
    index: 0,
    pass: 1,
    rate: 1,
    times: 1,
    paused: false,
    source: "",
    error: "",
    title: "",
  };
  const listeners = new Set();
  function update(patch) {
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn());
  }
  function cancel() {
    version++;
    clearTimeout(timer);
    clearTimeout(deadline);
    if (audio) {
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (voice) {
      voice.onend = voice.onerror = null;
      voice = null;
      window.speechSynthesis.cancel();
    }
  }
  function stop() {
    cancel();
    update({ rows: [], paused: false, source: "", error: "" });
  }
  function run(index, pass = 1) {
    cancel();
    const token = version;
    const row = state.rows[index];
    if (!row) return stop();
    const url = recording(row);
    update({
      index,
      pass,
      paused: false,
      error: "",
      source: url ? "Audio-CMN" : "Giọng trình duyệt",
    });
    function done() {
      if (token !== version) return;
      cancel();
      const next = nextPosition(index, pass, state.times, state.rows.length);
      if (!next) {
        stop();
        return;
      }
      timer = setTimeout(() => run(...next), next[1] === 1 ? 850 : 540);
    }
    function fail() {
      if (token !== version) return;
      cancel();
      update({
        paused: true,
        error: "Chưa phát được. Kiểm tra giọng tiếng Trung hoặc chuyển từ.",
      });
    }
    let fallback = false;
    function speech() {
      if (token !== version || fallback) return;
      fallback = true;
      clearTimeout(deadline);
      if (audio) {
        audio.onended = audio.onerror = null;
        audio.pause();
      }
      update({ source: "Giọng trình duyệt" });
      const synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) return fail();
      try {
        voice = new SpeechSynthesisUtterance(row[0]);
        voice.lang = "zh-CN";
        voice.rate = state.rate * 0.86;
        const zh = synth
          .getVoices()
          .find((v) => /^zh[-_]CN|^zh-Hans|^cmn/i.test(v.lang));
        if (zh) voice.voice = zh;
        voice.onend = done;
        voice.onerror = fail;
        synth.speak(voice);
      } catch {
        fail();
      }
    }
    if (!url || !window.Audio) return speech();
    try {
      audio ??= new Audio();
      audio.src = url;
      audio.playbackRate = state.rate;
      audio.onended = done;
      audio.onerror = speech;
      deadline = setTimeout(speech, 7000);
      const timeout = deadline;
      audio.play().then(() => clearTimeout(timeout), speech);
    } catch {
      speech();
    }
  }
  function play(rows, title = "") {
    if (!rows.length) return;
    update({ rows, title });
    run(0);
  }
  function configure(patch) {
    update(patch);
    try {
      localStorage.setItem(
        "36.listen",
        JSON.stringify([state.rate, state.times]),
      );
    } catch {}
    if (state.rows.length && !state.paused)
      run(state.index, Math.min(state.pass, state.times));
  }
  return {
    snapshot: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    restore() {
      try {
        const [rate, times] = JSON.parse(
          localStorage.getItem("36.listen") || "[]",
        );
        if ([0.5, 0.75, 1].includes(rate) && [1, 2, 3, 5].includes(times))
          update({ rate, times });
      } catch {}
    },
    play,
    stop,
    configure,
    speak: (h, p = "") => play([[h, p]]),
    jump: (n) => run(n),
    toggle() {
      if (state.paused) run(state.index, state.pass);
      else {
        cancel();
        update({ paused: true });
      }
    },
  };
}
