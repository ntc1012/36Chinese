import { useState, useRef, useEffect, useReducer } from "react";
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
    setGame(mode ? battle(mode, level) : null);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const unsubscribe = player.subscribe(() =>
      warn(player.snapshot().error || ""),
    );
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
    const event = answer(g, w, value);
    if (event) save({ type: "answer", event });
    render();
  }
  function proceed() {
    player.stop();
    if (entry.current) entry.current.value = "";
    next(g);
    render();
    if (!g.finished) entry.current?.focus();
  }
  const listen = () => player.speak(word.han, word.pin);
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
    <section className="legends">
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
              <p>Sân đình hoa đào · {lexicon.length} từ nhập môn</p>
            </div>
          </div>
          <Purse w={w} />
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
              <button onClick={() => start("typing")}>
                Luyện gõ <ArrowRight size={18} />
              </button>
            </div>
            <div>
              <h2>
                <Swords /> Idle Battle
              </h2>
              <p>
                Tự động đánh quái kiếm vàng. Chọn nghĩa đúng để hồi 10 Linh lực.
                Chuỗi 5 câu đúng nhân đôi sát thương trong 30 giây.
              </p>
              <strong>
                Ải {stage(w)} · Đã hạ {w.kills} yêu linh
              </strong>
              <button onClick={() => start("idle")}>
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
            <button onClick={() => start()}>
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
                    <p key={v.han}>
                      {v.han} · {v.pin} · {v.vi}
                    </p>
                  ),
                )}
                <button onClick={() => start("typing")}>Chơi lại</button>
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
                  {typing ? levels[level][1] : "Chọn nghĩa tiếng Việt"}
                  {typing && level !== 4 && !reply && (
                    <b>{Math.ceil(g.remaining / 1000)}s</b>
                  )}
                </div>
                <div className="legPrompt">
                  <strong>
                    {reply || !typing || level < 3
                      ? word.han
                      : level === 3
                        ? word.vi
                        : "Nghe từ"}
                  </strong>
                  {(reply || !typing || level === 0 || level === 4) && (
                    <button aria-label="Nghe từ" onClick={listen}>
                      <Volume2 size={20} />
                    </button>
                  )}
                  {typing && level === 0 && !reply && <b>{word.pin}</b>}
                </div>
                {error && <p role="alert">{error}</p>}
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
                      maxLength={50}
                      placeholder={
                        level >= 3
                          ? "Nhập chữ Hán"
                          : level === 2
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
                        key={v.han}
                        disabled={!!reply}
                        data-mark={
                          reply
                            ? v === word
                              ? "right"
                              : v.han === reply.text
                                ? "wrong"
                                : ""
                            : ""
                        }
                        onClick={() => submit(v.han)}
                      >
                        {v.vi}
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
                    {typing && level === 2 && (
                      <small>Dạng số · {numbered(word)}</small>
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
          {!g.paused && reward}
        </>
      )}
    </section>
  );
}
