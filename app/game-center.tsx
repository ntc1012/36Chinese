import { useState, useRef, useEffect, useReducer } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Coins,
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
  price,
  upgrade,
  damage,
  stage,
  unit,
  numbered,
  lexicon,
} from "./survivor.mjs";
import { poster, scene } from "./survivor-art.mjs";
import { createPlayer } from "./listening.mjs";
import "./game.css";

type Mode = "typing" | "idle";
type Game = ReturnType<typeof battle>;
type Wallet = ReturnType<typeof wallet>;
const fmt = (n: number) => n.toLocaleString("vi-VN");
function load(key: string) {
  try {
    const raw = localStorage.getItem(key);
    return { raw, w: wallet(JSON.parse(raw)), saved: true };
  } catch {
    return { raw: null, w: wallet(), saved: false };
  }
}

function Purse({ w }: { w: Wallet }) {
  return (
    <div className="legPurse">
      <span>
        <Coins size={19} /> <b>{fmt(w.gold)}</b> vàng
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
        <Swords size={18} /> Công <b>{damage(w)}</b>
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
  const key = "36chinese.legends.v2." + account;
  const [store] = useState(() => load(key));
  const [g, setGame] = useState<Game>(null);
  const [level, choose] = useState(1);
  const [player] = useState(() => createPlayer());
  const [error, warn] = useState("");
  const [notice, message] = useState("");
  const composing = useRef(false);
  const entry = useRef<HTMLInputElement>(null);
  const [, render] = useReducer((n) => n + 1, 0);
  const w = store.w;
  const typing = g?.mode === "typing";
  const reply = g?.reply;
  const word = g?.word;
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reply && !typing)
      feedback.current?.scrollIntoView({ block: "nearest" });
  }, [reply, typing]);

  function save() {
    if (!store.saved) return;
    try {
      if (localStorage.getItem(key) !== store.raw) {
        Object.assign(store, load(key));
        if (g) g.paused = true;
        message(
          "Tiến độ đã thay đổi ở tab khác. Đã tải lại ví vàng và Linh lực.",
        );
        return;
      }
      const raw = JSON.stringify(store.w);
      if (raw !== store.raw) {
        localStorage.setItem(key, raw);
        store.raw = raw;
      }
    } catch {
      store.saved = false;
    }
  }
  function start(mode?: Mode) {
    player.stop();
    if (store.saved) Object.assign(store, load(key));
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
    function other(e: StorageEvent) {
      if (e.key === key) {
        pause();
        Object.assign(store, load(key));
        message("Đã cập nhật tài nguyên từ tab khác.");
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.code === "Escape") pause();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    window.addEventListener("storage", other);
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
      advance(g, store.w, dt);
      if (g.mode === "idle") save();
      render();
    }, 200);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("storage", other);
      window.removeEventListener("keydown", escape);
    };
  }, [g, key, store, player]);
  function submit(value: string | null) {
    if (g.reply || g.paused) return;
    answer(g, w, value);
    save();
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
    <div className="legShop">
      <div>
        <b>Kiếm khí · Cấp {w.power}</b>
        <small>
          Sát thương cơ bản {8 + 4 * w.power} → {12 + 4 * w.power} mỗi đòn
        </small>
      </div>
      <button
        disabled={w.gold < price(w)}
        onClick={() => {
          upgrade(w);
          save();
          render();
        }}
      >
        Nâng cấp · {fmt(price(w))} vàng
      </button>
    </div>
  );
  return (
    <section className="legends">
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
                10 Linh lực và thưởng vàng.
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
            trả lời để hồi sức. Không nhận thưởng khi rời game. Dữ liệu lưu trên
            trình duyệt này, tách theo tài khoản.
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
              <strong>+{g.earned} vàng</strong>
            </div>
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
