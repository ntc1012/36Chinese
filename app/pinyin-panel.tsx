"use client";
import { useEffect, useRef, useState } from "react";
import {
  Volume2,
  Search,
  ArrowRight,
  RotateCcw,
  Headphones,
  Check,
  X,
  Mic,
  Square,
} from "lucide-react";
import {
  tips,
  audioName,
  finals,
  groups,
  initials,
  makeRound,
  markTone,
  parseInput,
  sandhi,
  sounds,
  split,
} from "./pinyin.mjs";
import { tones } from "./data";
import "./pinyin.css";
type Scores = {
  best: Record<string, number>;
  onComplete: (mode: string, score: number) => void;
};
type PlaySound = (file: string, done?: () => void) => void;
const toneName = (n: number) => (n === 5 ? "Thanh nhẹ" : "Thanh " + n);
const tabs = ["Bảng Pinyin", "Thanh điệu", "Luyện nghe"];
const modes = [
  ["single", "Thanh đơn", "Nghe một âm và chọn thanh 1–4."],
  ["contrast", "Thanh 2 hay 3?", "Phân biệt âm đi lên và âm hạ thấp rồi lên."],
  [
    "words",
    "Thanh cuối",
    "Nghe hai âm tiết và chọn thanh của âm thứ hai, kể cả thanh nhẹ.",
  ],
];
function Curve({ n }: { n: number }) {
  return (
    <svg className="contour" viewBox="0 0 160 105" aria-hidden="true">
      <path
        d="M8 15H152M8 50H152M8 85H152"
        stroke="currentColor"
        strokeOpacity=".18"
        strokeDasharray="5 5"
      />
      <path
        d={tones[n - 1][4]}
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="6"
      />
    </svg>
  );
}
function Recorder({ stopAudio }: { stopAudio: () => void }) {
  const [state, set] = useState("idle");
  const [src, url] = useState("");
  const [error, warn] = useState("");
  const alive = useRef(true),
    rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  async function record() {
    if (state === "recording") {
      rec.current?.stop();
      return;
    }
    stopAudio();
    url("");
    warn("");
    set("waiting");
    let stream: MediaStream | undefined;
    try {
      if (typeof MediaRecorder === "undefined") throw Error();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      rec.current = recorder;
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data);
      };
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((t) => t.stop());
        clearTimeout(timer.current);
        if (!alive.current) return;
        if (parts.length)
          url(
            URL.createObjectURL(new Blob(parts, { type: recorder.mimeType })),
          );
        else warn("Chưa thu được âm. Hãy thử lại.");
        set("idle");
      };
      recorder.start();
      set("recording");
      timer.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
      }, 4000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      warn("Không mở được micro. Kiểm tra quyền ghi âm của trình duyệt.");
      set("idle");
    }
  }
  return (
    <div className="recorder">
      <button disabled={state === "waiting"} onClick={record}>
        {state === "recording" ? (
          <>
            <Square size={15} />
            Dừng ghi
          </>
        ) : (
          <>
            <Mic size={17} />
            {src ? "Ghi lại" : "Đọc theo"}
          </>
        )}
      </button>
      {src ? (
        <audio
          aria-label="Nghe bản ghi của bạn"
          controls
          src={src}
          onPlay={stopAudio}
        />
      ) : (
        <small>{error || "Ghi tối đa 4 giây trên máy để nghe lại."}</small>
      )}
    </div>
  );
}
function Chart({ play, stop }: { play: PlaySound; stop: () => void }) {
  const [query, search] = useState(""),
    [start, initial] = useState(""),
    [end, final] = useState(""),
    [base, select] = useState("ma");
  const [active, highlight] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const parsed = parseInput(query);
  const result = groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (s) =>
          (!start || g.name === start) &&
          (!end || s.end === end) &&
          s.base.startsWith(parsed.base),
      ),
    }))
    .filter((g) => g.items.length);
  const matches = result.flatMap((g) => g.items);
  const selected =
    matches.find((s) => s.base === base) ?? matches[0] ?? split(base);
  const sound = selected.base;
  function choose(value: string) {
    select(value);
    const tone = parseInput(query).tone || 1;
    highlight(tone);
    play(audioName(value, tone));
    if ((top.current?.getBoundingClientRect().top ?? 0) < -35)
      top.current?.scrollIntoView({ block: "start" });
  }
  function reset() {
    search("");
    initial("");
    final("");
    highlight(0);
  }
  const special = /^(?:zh|ch|sh|r|z|c|s)i$/.test(sound);
  return (
    <>
      <div className="pyTools">
        <label>
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm âm tiết"
            value={query}
            placeholder="Tìm âm, ví dụ mā, ma3, nü, lv…"
            onChange={(e) => {
              search(e.target.value);
              select(parseInput(e.target.value).base || "ma");
              highlight(0);
            }}
          />
        </label>
        <select
          value={start}
          aria-label="Thanh mẫu"
          onChange={(e) => {
            initial(e.target.value);
            highlight(0);
          }}
        >
          <option value="">Thanh mẫu</option>
          {groups.map((g) => (
            <option key={g.name}>{g.name}</option>
          ))}
        </select>
        <select
          value={end}
          aria-label="Vận mẫu"
          onChange={(e) => {
            final(e.target.value);
            highlight(0);
          }}
        >
          <option value="">Vận mẫu</option>
          {finals.map((f) => (
            <option key={f} value={f}>
              {{ iou: "iou (iu)", uei: "uei (ui)", uen: "uen (un)" }[f] || f}
            </option>
          ))}
        </select>
      </div>
      {matches.length > 0 ? (
        <>
          <div className="pySample" ref={top}>
            <div className="pyIntro">
              <div>
                <small>ÂM TIẾT</small>
                <strong>{sound}</strong>
              </div>
              <div>
                {selected.start || "∅"} + {selected.end} → {sound}
                <small>
                  {special
                    ? "i ở đây khác i trong mi."
                    : !selected.start
                      ? "Không có phụ âm đầu."
                      : selected.end.includes("ü") && /^[jqx]/.test(sound)
                        ? "Sau j, q, x viết ü thành u."
                        : "Chọn một thanh để nghe."}
                </small>
              </div>
            </div>
            <div className="pyNotes">
              {sounds.map((n) => (
                <button
                  className={"tone t" + n}
                  key={n}
                  aria-pressed={(active || parsed.tone) === n}
                  onClick={() => {
                    highlight(n);
                    play(audioName(sound, n));
                  }}
                >
                  <span>
                    {toneName(n)} <Volume2 size={15} />
                  </span>
                  <Curve n={n} />
                  <b>{markTone(sound, n)}</b>
                </button>
              ))}
            </div>
            {selected.start && (
              <small className="tip">
                <strong>Âm {selected.start}</strong> · {tips[selected.start]}
              </small>
            )}
            <Recorder key={sound} stopAudio={stop} />
          </div>
          <div className="row pyCount">
            <strong>{matches.length} âm tiết</strong>
            <button onClick={reset}>Xem tất cả</button>
          </div>
          <section className="pyGrid">
            {result.map((g) => (
              <div className="pyLine" key={g.name}>
                <strong>{g.name}</strong>
                <div>
                  {g.items.map((s) => (
                    <button
                      key={s.base}
                      aria-pressed={sound === s.base}
                      onClick={() => choose(s.base)}
                    >
                      {s.base}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </>
      ) : (
        <div className="empty table">
          Không có âm tiết khớp với bộ lọc.
          <button onClick={reset}>Xóa bộ lọc</button>
        </div>
      )}
      <details className="pyInfo" open={matches.length === 0}>
        <summary>Quy tắc ghép âm và đặt dấu</summary>
        <p>
          {initials.length} thanh mẫu và {finals.length} vận mẫu. ∅ chỉ âm tiết
          không có phụ âm đầu. y và w được tách riêng để dễ tra cách viết.
        </p>
        <p>
          Không có thanh mẫu, i → yi, ia → ya, u → wu, uo → wo, ü → yu. Sau j,
          q, x bỏ hai chấm của ü, còn sau n, l vẫn giữ như nǚ và lǜ.
        </p>
        <p>
          Sau thanh mẫu, iou, uei và uen viết gọn thành iu, ui và un. Đặt dấu
          trên a hoặc e trước, với ou đặt trên o, với iu và ui đặt trên nguyên
          âm sau như liù, shuǐ.
        </p>
        <p>
          Bảng dùng bốn thanh để luyện âm. Một số tổ hợp với thanh không tạo
          thành từ thông dụng.
        </p>
        <p>
          Ngoài bảng chính, yo (哟) và ê (欸) xuất hiện trong thán từ. Các âm m,
          n, ng, hm và hng cũng có thể đứng riêng khi cảm thán.
        </p>
        <button onClick={() => play("哟")}>
          <Volume2 size={16} />
          Nghe thán từ 哟
        </button>
      </details>
    </>
  );
}
function Guide({ play }: { play: PlaySound }) {
  return (
    <>
      <div className="toneGuide">
        {tones.map(([h, pin, vi, desc], i) => (
          <article key={h} className={"tone t" + (i + 1)}>
            <button
              onClick={() => play(i === 4 ? "妈妈" : audioName("ma", i + 1))}
            >
              <span>
                {toneName(i + 1)} <Volume2 size={16} />
              </span>
              <Curve n={i + 1} />
              <b>{i === 4 ? "māma" : pin}</b>
            </button>
            <strong>{i === 4 ? "妈妈 · Mẹ" : h + " · " + vi}</strong>
            <small>{desc}</small>
          </article>
        ))}
      </div>
      <p>
        Thanh 3 thường chỉ hạ thấp khi đứng trước thanh 1, 2 hoặc 4. Với thanh
        nhẹ, hãy nghe âm thứ hai trong 妈妈.
      </p>
      <h2>Biến điệu và thanh nhẹ</h2>
      <div className="pyGrid">
        {sandhi.map(([name, desc, word, written, spoken, vi]) => (
          <div className="rule" key={name}>
            <div>
              <strong>{name}</strong>
              <p>{desc}</p>
            </div>
            <button onClick={() => play(word)}>
              <Volume2 size={18} />
              <span>
                {word} · {vi}
                <small>
                  {written}
                  {written !== spoken ? " → " + spoken : ""}
                </small>
              </span>
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
type Question = { tone: number; audio: string; label: string; vi: string };
function Quiz({
  play,
  best,
  onComplete,
  stop,
}: Scores & { play: PlaySound; stop: () => void }) {
  const [mode, choose] = useState(""),
    [questions, load] = useState<Question[]>([]),
    [answers, set] = useState<number[]>([]);
  const [pos, move] = useState(0),
    [heard, allow] = useState(false);
  const q = questions[pos],
    answer = answers[pos];
  const missed = questions
    .slice(0, answers.length)
    .filter((x, i) => x.tone !== answers[i]);
  const title = modes.find((m) => m[0] === mode)?.[1];
  function listen(item: Question) {
    play(item.audio, () => allow(true));
  }
  function begin(id: string, deck: Question[]) {
    choose(id);
    load(deck);
    set([]);
    move(0);
    allow(false);
    listen(deck[0]);
  }
  function submit(n: number) {
    if (!heard || answer) return;
    set([...answers, n]);
    if (pos === 9 && questions.length === 10)
      onComplete(mode, 9 - missed.length + Number(q.tone === n));
  }
  if (!mode)
    return (
      <div className="quizModes">
        {modes.map(([id, name, info]) => (
          <button key={id} onClick={() => begin(id, makeRound(id))}>
            <Headphones />
            <span>
              <strong>{name}</strong>
              <small>{info}</small>
              <small>
                {best[id] != null ? "Cao nhất " + best[id] + "/10" : "10 câu"}
              </small>
            </span>
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    );
  return (
    <section className="quiz">
      <div className="row">
        <strong>{title}</strong>
        <button
          onClick={() => {
            stop();
            choose("");
          }}
        >
          Đổi bài <X size={16} />
        </button>
      </div>
      <progress value={answers.length} max={questions.length} />
      {q ? (
        <>
          <small>
            Câu {pos + 1} / {questions.length} · Đúng{" "}
            {answers.length - missed.length}
          </small>
          <h2>
            {mode === "words"
              ? "Âm thứ hai mang thanh nào?"
              : "Bạn nghe thấy thanh nào?"}
          </h2>
          <button className="primary" onClick={() => listen(q)}>
            <Volume2 size={19} />
            Nghe lại
          </button>
          <div className="choices">
            {(mode === "words"
              ? [1, 2, 3, 4, 5]
              : mode === "contrast"
                ? [2, 3]
                : sounds
            ).map((n) => (
              <button
                key={n}
                className={
                  "tone t" +
                  n +
                  (answer && n === q.tone
                    ? " right"
                    : answer === n
                      ? " wrong"
                      : "")
                }
                disabled={!heard || !!answer}
                onClick={() => submit(n)}
              >
                <Curve n={n} />
                {toneName(n)}
                {answer && n === q.tone ? (
                  <Check size={16} />
                ) : answer === n ? (
                  <X size={16} />
                ) : null}
              </button>
            ))}
          </div>
          {answer ? (
            <div aria-live="polite" className="feedback">
              <strong>
                {answer === q.tone
                  ? "Chính xác!"
                  : "Đáp án đúng là " + toneName(q.tone)}
              </strong>
              <p>
                {q.vi
                  ? q.audio + " · " + q.label + " · " + q.vi
                  : q.label + " · " + tones[q.tone - 1][3]}
              </p>
              <button
                className="primary"
                onClick={() => {
                  stop();
                  move(pos + 1);
                  allow(false);
                  if (questions[pos + 1]) listen(questions[pos + 1]);
                }}
              >
                {pos + 1 === questions.length ? "Xem kết quả" : "Câu tiếp theo"}{" "}
                <ArrowRight size={17} />
              </button>
            </div>
          ) : (
            <small>
              {heard ? "Chọn một đáp án." : "Nghe mẫu trước khi chọn."}
            </small>
          )}
        </>
      ) : (
        <>
          <h2>
            Đúng {answers.length - missed.length} / {questions.length} câu
          </h2>
          {missed.length > 0 && (
            <>
              <p>Nghe lại các câu sai</p>
              {missed.map((item) => (
                <button key={item.audio} onClick={() => play(item.audio)}>
                  <Volume2 size={16} />
                  {item.label} · {toneName(item.tone)}
                </button>
              ))}
              <div>
                <button className="primary" onClick={() => begin(mode, missed)}>
                  <RotateCcw size={17} />
                  Luyện lại câu sai
                </button>
              </div>
            </>
          )}
          <button onClick={() => begin(mode, makeRound(mode))}>
            Bài mới <ArrowRight size={17} />
          </button>
        </>
      )}
    </section>
  );
}
export default function Pinyin(props: Scores & { listen: boolean }) {
  const [tab, select] = useState(props.listen ? 2 : 0),
    [error, warn] = useState(false),
    [slow, speed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  function stop() {
    audio.current?.pause();
    audio.current = null;
  }
  useEffect(() => () => stop(), []);
  function play(file: string, done?: () => void) {
    stop();
    warn(false);
    document.querySelector<HTMLAudioElement>(".recorder audio")?.pause();
    const a = new Audio("/pinyin/" + encodeURIComponent(file) + ".mp3");
    audio.current = a;
    a.playbackRate = slow ? 0.75 : 1;
    a.onended = () => {
      if (audio.current === a) done?.();
    };
    a.play().catch(() => {
      if (audio.current === a) warn(true);
    });
  }
  return (
    <div className="pinyin">
      <div className="pyHead">
        <div className="pyTabs">
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-pressed={tab === i}
              onClick={() => {
                if (tab !== i) {
                  stop();
                  warn(false);
                  select(i);
                }
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <button aria-label="Tốc độ nghe" onClick={() => speed(!slow)}>
          <Headphones size={16} />
          {slow ? "0,75×" : "1×"}
        </button>
      </div>
      {error && (
        <p role="alert">
          Chưa phát được âm thanh. Kiểm tra kết nối và nhấn nghe lại.
        </p>
      )}
      {tab === 0 ? (
        <Chart play={play} stop={stop} />
      ) : tab === 1 ? (
        <Guide play={play} />
      ) : (
        <Quiz {...props} play={play} stop={stop} />
      )}
      <small className="credit">
        Giọng đọc{" "}
        <a
          href="https://github.com/hugolpz/audio-cmn"
          target="_blank"
          rel="noreferrer"
        >
          Audio-CMN
        </a>{" "}
        (2015) · Chen Wang, Yue Tan, Nicolas Vion, Hugo Pierre Lopez ·{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0
        </a>
      </small>
    </div>
  );
}
