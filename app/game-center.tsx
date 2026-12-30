import { useStudy } from "./study-shell";
import {
  sources,
  poolOf,
  pronunciation,
  label,
  quizzes,
} from "./game-questions.mjs";
import { useMemo, useState, useRef, useEffect, useReducer } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Gem,
  Flame,
  Keyboard,
  Pause,
  Play,
  Swords,
  Volume2,
  Zap,
} from "lucide-react";
import {
  wallet,
  answer,
  advance,
  battle,
  next,
  goal,
  levels,
  maxHp,
  damage,
  stage,
  unit,
  numbered,
  lexicon,
} from "./survivor.mjs";
import { poster, scene } from "./survivor-art.mjs";
import { createPlayer } from "./listening.mjs";
import { Shop, fmt } from "./legends-shop";
import { useGameWallet } from "./use-game-wallet";
import "./game.css";

type Mode = "typing" | "idle";
type Game = ReturnType<typeof battle>;
type Wallet = ReturnType<typeof wallet>;
function Purse({ w }: { w: Wallet }) {
  return (
    <div className="legPurse">
      <span>
        <Coins size={19} /> <b>{fmt(w.gold)}</b> vàng
      </span>
      <span>
        <Gem size={18} /> {fmt(w.gems)} linh thạch
      </span>
      <span>
        <Zap size={18} /> Linh lực{" "}
        <b>{w.energy > 0 ? Math.ceil(w.energy / unit) : 0}/100</b>
        <meter
          min={0}
          max={100}
          value={w.energy / unit}
          aria-label="Linh lực"
        />
      </span>
      <span>
        <Swords size={18} /> Công <b>{fmt(damage(w))}</b>
        {w.bonus > 0 && <em>×2 · {Math.ceil(w.bonus / 1000)}s</em>}
      </span>
    </div>
  );
}
function Backdrop({ g, w }: { g: Game; w: Wallet }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!g) {
      poster(canvas.current);
      return;
    }
    return scene(canvas.current, g, w);
  }, [g, w]);
  return <canvas width={448} height={168} ref={canvas} aria-hidden="true" />;
}
export default function GameCenter({ account }: { account: string }) {
  const [g, setGame] = useState<Game>(null);
  const { catalog, p, due, practiceRows, seed } = useStudy();
  const [source, select] = useState(seed === "lesson" ? "lesson" : "1");
  const [quiz, setQuiz] = useState<keyof typeof quizzes>("meaning");
  const [clipsOnly, filterClips] = useState(false);
  const options = useMemo(
    () => [
      ...(seed === "lesson"
        ? [{ id: "lesson", name: "Bài vừa học", rows: practiceRows }]
        : []),
      ...sources(catalog, p.decks, due),
    ],
    [catalog, p.decks, due, practiceRows, seed],
  );
  const selected = options.find((o) => o.id === source);
  const pool = useMemo(() => poolOf(selected?.rows ?? []), [selected?.rows]);
  const clips = useMemo(() => pool.filter((w) => w.audio), [pool]);
  const active = clipsOnly ? clips : pool;
  const [audioSource, setAudioSource] = useState("");
  const [level, choose] = useState(1);
  const [player] = useState(() => createPlayer());
  const [error, warn] = useState("");
  const [notice, message] = useState("");
  const composing = useRef(false);
  const entry = useRef<HTMLInputElement>(null);
  const [, render] = useReducer((n) => n + 1, 0);
  const { store, save, ready, status, flush } = useGameWallet(
    account,
    (msg) => {
      if (g) g.paused = true;
      message(msg);
      render();
    },
  );
  const w = store.w;
  const typing = g?.mode === "typing";
  const reply = g?.reply;
  const word = g?.word;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reply && !typing)
      feedback.current?.scrollIntoView({ block: "nearest" });
  }, [reply, typing]);

  function start(mode?: Mode) {
    player.stop();
    if (store.ops.length) flush();
    message("");
    if (mode && !active.length) return;
    const run = mode ? battle(mode, level, active, quiz) : null;
    setGame(run);
    if (run?.listening) player.speak(run.word.han, run.word.pin);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const unsubscribe = player.subscribe(() => {
      const state = player.snapshot();
      warn(state.error);
      if (state.source) setAudioSource(state.source);
    });
    return () => {
      unsubscribe();
      player.stop();
    };
  }, [player]);
  useEffect(() => {
    if (!g) return;
    let last = performance.now();
    function pause() {
      if (!g.finished) {
        g.paused = true;
        player.stop();
        render();
      }
    }
    function hide() {
      if (document.hidden) pause();
    }
    function escape(e: KeyboardEvent) {
      if (e.code === "Escape") pause();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    window.addEventListener("keydown", escape);
    const timer = setInterval(() => {
      const now = performance.now(),
        dt = Math.floor(now - last);
      last += dt;
      if (g.paused || g.finished) return;
      if (document.querySelector("dialog[open]")) {
        pause();
        return;
      }
      if (document.hidden || !document.hasFocus()) {
        pause();
        return;
      }
      if (g.mode === "idle" && !store.w.energy) return;
      const elapsed = Math.min(dt, store.w.energy);
      advance(g, store.w, g.mode === "idle" && dt <= 1000 ? elapsed : dt);
      if (g.mode === "idle" && dt > 0 && dt <= 1000)
        save({ type: "time", ms: elapsed });
      render();
    }, 200);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("keydown", escape);
    };
  }, [g, store, player]);
  function submit(value: string | null) {
    if (g.reply || g.paused) return;
    player.stop();
    const event = answer(g, w, value);
    if (event) save({ type: "answer", event });
    render();
  }
  function proceed() {
    player.stop();
    if (entry.current) entry.current.value = "";
    next(g);
    if (!g.finished && g.listening) player.speak(g.word.han, g.word.pin);
    render();
    if (!g.finished) entry.current?.focus();
  }
  const listen = () => player.speak(word.han, word.pin);
  const tone = typing ? level === 6 : quiz === "tone";
  const sounds = useMemo(() => (word ? pronunciation(word) : null), [word]);
  const reward = (
    <Shop
      w={w}
      buy={(cmd) => {
        save(cmd);
        render();
      }}
    />
  );
  if (!ready) return <p>Đang tải tiến độ game…</p>;
  return (
    <section
      className="legends"
      data-leave-warning={g && !g.finished ? "game" : undefined}
    >
      <small className="legStatus">
        {account === "guest"
          ? "Chế độ khách · Chỉ lưu trên thiết bị này"
          : "Supabase · " + status}
      </small>
      {!store.saved && (
        <p role="alert">
          Trình duyệt không lưu được dữ liệu. Tài nguyên chỉ có trong phiên này.
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {!g ? (
        <>
          <div className="arcBanner">
            <Backdrop g={null} w={w} />
            <div className="arcTitle">
              <span>汉字传说 · HÁN TỰ TRUYỀN KỲ</span>
              <h2>
                HANZI
                <br />
                <em>LEGENDS</em>
              </h2>
              <p>
                Sân đình hoa đào · {catalog.all.length.toLocaleString("vi-VN")}{" "}
                từ HSK
              </p>
            </div>
          </div>
          <Purse w={w} />
          <div className="legSource">
            <label>
              Nguồn từ chung
              <select value={source} onChange={(e) => select(e.target.value)}>
                {!selected && (
                  <option value={source}>Bộ từ không còn khả dụng</option>
                )}
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name} · {o.rows.length}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={clipsOnly}
                onChange={(e) => filterClips(e.target.checked)}
              />{" "}
              Chỉ từ có bản thu Audio-CMN ({clips.length}/{pool.length})
            </label>
            <small role="status">
              {active.length
                ? active.length.toLocaleString("vi-VN") +
                  " từ · Ưu tiên Audio-CMN, dùng giọng trình duyệt khi cần."
                : "Không có từ phù hợp. Đổi nguồn hoặc bỏ bộ lọc âm thanh."}
              {source === "due" && " Chơi để luyện thêm, giữ nguyên lịch ôn."}
              {active.length > 0 &&
                active.length < 4 &&
                " Đáp án nhiễu có thể lấy từ bộ nhập môn."}
            </small>
          </div>
          <div className="legChoose">
            <div>
              <h2>
                <Keyboard /> Typing Battle
              </h2>
              <p>
                Gõ đáp án để đánh bại 15 yêu linh. Bạn có 3 tim. Mỗi từ đúng hồi
                10 Linh lực. Mỗi từ thưởng vàng tối đa 3 lần/ngày.
              </p>
              <select
                aria-label="Độ khó nhập từ"
                value={level}
                onChange={(e) => choose(+e.target.value)}
              >
                {levels.map(([title, desc, value], i) => (
                  <option key={i} value={i}>
                    {title} · {desc} (+{value})
                  </option>
                ))}
              </select>
              <button disabled={!active.length} onClick={() => start("typing")}>
                Luyện gõ <ArrowRight size={18} />
              </button>
            </div>
            <div>
              <h2>
                <Swords /> Idle Battle
              </h2>
              <p>
                Tự động đánh quái kiếm vàng. Trả lời đúng để hồi 10 Linh lực.
                Chuỗi 5 câu đúng nhân đôi sát thương trong 30 giây.
              </p>
              <strong>
                Ải {stage(w)} · Đã hạ {w.kills} yêu linh
              </strong>
              <select
                aria-label="Dạng câu hỏi Idle"
                value={quiz}
                onChange={(e) =>
                  setQuiz(e.target.value as keyof typeof quizzes)
                }
              >
                {Object.entries(quizzes).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              <button disabled={!active.length} onClick={() => start("idle")}>
                Vào trận <ArrowRight size={18} />
              </button>
            </div>
          </div>
          {reward}
          <p>
            Chỉ Idle Battle tiêu hao 5 Linh lực/phút. Khi hết, bạn vẫn có thể
            trả lời để hồi sức. Không nhận thưởng khi rời game.
          </p>
        </>
      ) : (
        <>
          <div className="legBar">
            <button
              onClick={() => {
                if (
                  g.finished ||
                  window.confirm(
                    "Rời trận hiện tại? Phần thưởng đã nhận vẫn được giữ.",
                  )
                )
                  start();
              }}
            >
              <ArrowLeft size={16} />
              Game
            </button>
            <b>{typing ? "Typing Battle" : "Idle Battle"}</b>
            {!g.finished && (
              <button
                onClick={() => {
                  g.paused = !g.paused;
                  player.stop();
                  render();
                }}
              >
                {g.paused ? <Play size={16} /> : <Pause size={16} />}
                {g.paused ? "Tiếp tục" : "Tạm dừng"}
              </button>
            )}
          </div>
          <Purse w={w} />
          <div className="legStage">
            <Backdrop g={g} w={w} />
            <div className="legInfo">
              <b>
                {typing
                  ? "♥ ".repeat(g.lives) + " · " + g.correct + "/" + goal
                  : "Ải " + stage(w) + " · " + (w.kills % 10) + "/10"}
              </b>
              <span>
                <Flame size={16} />×{g.combo}
              </span>
              <strong>+{fmt(g.earned)} vàng</strong>
            </div>
            {!typing && (
              <div className="heroBar">
                {w.revive
                  ? "Hồi phục " + Math.ceil(w.revive / 1000) + "s"
                  : fmt(w.hero) + " / " + fmt(maxHp(w)) + " HP"}
              </div>
            )}
            {g.paused && (
              <div className="legOverlay">
                Tạm dừng · Không tiêu hao Linh lực
              </div>
            )}
          </div>
          {!g.paused &&
            (g.finished ? (
              <div className="legQuiz">
                <h2>{g.lives ? "Vượt ải!" : "Hết tim"}</h2>
                <p>
                  Đúng {g.correct}/{goal} · Chuỗi tốt nhất {g.best} · Kỷ lục gõ{" "}
                  {w.best}
                </p>
                {Array.from(g.missed as Set<(typeof lexicon)[number]>).map(
                  (v) => (
                    <p key={v.han + v.pin + v.vi}>
                      {v.han} · {v.pin} · {v.vi}
                    </p>
                  ),
                )}
                <button
                  disabled={!active.length}
                  onClick={() => start("typing")}
                >
                  Chơi lại
                </button>
              </div>
            ) : (
              <div className="legQuiz">
                {!typing && !w.energy && (
                  <strong className="legEmpty">
                    Hết Linh lực · Tạm ngừng nhận vàng và tiến ải. Trả lời đúng
                    để tiếp tục.
                  </strong>
                )}
                <div className="legLabel">
                  {typing ? levels[level][1] : quizzes[quiz]}
                  {typing && !g.listening && !reply && (
                    <b>{Math.ceil(g.remaining / 1000)}s</b>
                  )}
                </div>
                <div className="legPrompt">
                  <strong>
                    {reply
                      ? word.han
                      : tone
                        ? sounds.plain
                        : g.listening
                          ? "Nghe từ"
                          : typing && level === 3
                            ? word.vi
                            : word.han}
                  </strong>
                  {(reply || g.listening || !typing || level === 0) && (
                    <button aria-label="Nghe từ" onClick={listen}>
                      <Volume2 size={20} />
                    </button>
                  )}
                </div>
                {!reply && (
                  <>
                    {((typing && level === 0) ||
                      (!typing && quiz === "meaning")) && <b>{word.pin}</b>}
                    {((typing && level !== 3 && level !== 6) ||
                      (!typing && quiz === "pinyin")) && <p>{word.vi}</p>}
                    {typing && level === 3 && <p>{word.pin}</p>}
                    {tone && (
                      <p>
                        Mỗi âm tiết một số · 1–4 là bốn thanh, 5 là thanh nhẹ
                      </p>
                    )}
                  </>
                )}
                {g.listening && !reply && (
                  <small>{audioSource} · Nhấn loa để nghe lại</small>
                )}
                {error && (
                  <p role="alert">
                    {error}{" "}
                    {g.listening && !reply && (
                      <button onClick={proceed}>Đổi câu miễn phí</button>
                    )}
                  </p>
                )}
                {typing ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (composing.current) return;
                      if (reply) {
                        proceed();
                        return;
                      }
                      const text = entry.current.value.trim();
                      if (text) submit(text);
                    }}
                  >
                    <input
                      ref={entry}
                      autoFocus
                      aria-label="Đáp án"
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      readOnly={!!reply}
                      maxLength={200}
                      inputMode={level === 6 ? "numeric" : "text"}
                      placeholder={
                        level === 6
                          ? "Ví dụ 23"
                          : level === 3 || level === 4
                            ? "Nhập chữ Hán"
                            : level === 2 || level === 5
                              ? "píngguǒ hoặc ping2guo3"
                              : "Gõ Pinyin"
                      }
                      onCompositionStart={() => (composing.current = true)}
                      onCompositionEnd={() => (composing.current = false)}
                      onBlur={() => (composing.current = false)}
                    />
                    {reply ? (
                      <button type="submit">
                        {g.lives && g.correct < goal ? "Tiếp tục" : "Kết quả"}
                      </button>
                    ) : (
                      <button type="submit">Đánh</button>
                    )}
                  </form>
                ) : (
                  <div className="legChoices">
                    {g.choices.map((v) => (
                      <button
                        key={label(v, quiz)}
                        disabled={!!reply}
                        data-mark={
                          reply
                            ? v === word
                              ? "right"
                              : (tone ? label(v, quiz) : v.han) === reply.text
                                ? "wrong"
                                : ""
                            : ""
                        }
                        onClick={() => submit(tone ? label(v, quiz) : v.han)}
                      >
                        {label(v, quiz)}
                      </button>
                    ))}
                  </div>
                )}
                {reply ? (
                  <div ref={feedback} className="legResult" role="status">
                    <b>
                      {reply.ok
                        ? "Chính xác"
                        : reply.text === null
                          ? "Hết giờ hoặc bỏ qua"
                          : "Chưa đúng"}{" "}
                      · {word.han} · {word.pin} · {word.vi}
                    </b>
                    {(tone || (typing && [2, 5].includes(level))) && (
                      <small>
                        Dạng số · {numbered(word)} · Thanh {sounds.tones}
                      </small>
                    )}
                    {reply.ok && (
                      <p>
                        {reply.gold > 0 && "+" + reply.gold + " vàng · "}
                        {reply.gain === 10
                          ? "+10 Linh lực"
                          : "Linh lực đã hồi đầy"}
                        {reply.gem && " · +1 linh thạch"}
                        {typing &&
                          !reply.gold &&
                          " · Đã nhận đủ vàng từ này hôm nay"}
                        {reply.boost && " · ×2 sát thương Idle trong 30 giây"}
                      </p>
                    )}
                    {!typing && (
                      <button onClick={proceed}>
                        Câu tiếp <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                ) : typing ? (
                  <button className="legSkip" onClick={() => submit(null)}>
                    Bỏ qua (−1 tim)
                  </button>
                ) : (
                  <small>
                    Mỗi đáp án đúng hồi 10 Linh lực. Mỗi 5 câu đúng liên tiếp
                    tăng gấp đôi sát thương trong 30 giây.
                  </small>
                )}
              </div>
            ))}
          {!g.paused && !g.finished && (
            <small>
              Đúng {g.correct}/{g.attempts} · {g.pool.length} từ trong trận
            </small>
          )}
          {!g.paused && reward}
        </>
      )}
    </section>
  );
}
