import { useEffect, useRef, useState } from "react";
import {
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
  Trophy,
  ArrowLeft,
  MousePointer2,
  Smartphone,
} from "lucide-react";
import {
  createMatch,
  resize,
  tick,
  goal,
  clipSize,
  lexicon,
} from "./survivor.mjs";
import { poster, landscape, draw } from "./survivor-art.mjs";
import "./game.css";

const bestKey = "36chinese.survivor.best.v1";
function record() {
  try {
    return Number(localStorage.getItem(bestKey)) || 0;
  } catch {
    return 0;
  }
}
export default function GameCenter() {
  const cover = useRef<HTMLCanvasElement>(null);
  const [session, start] = useState(0);
  useEffect(() => {
    if (!session) poster(cover.current);
  }, [session]);
  if (session)
    return (
      <Match
        key={session}
        again={() => start(session + 1)}
        exit={() => start(0)}
      />
    );
  return (
    <section className="arcade">
      <div className="arcBanner">
        <canvas width={448} height={168} ref={cover} aria-hidden="true" />
        <div className="arcTitle">
          <span>
            <Gamepad2 size={18} /> SINH TỒN · 1 NGƯỜI
          </span>
          <h2>
            HANZI
            <br />
            <em>SURVIVOR</em>
          </h2>
          <p>Ải 01 · Sân đình hoa đào</p>
          <button onClick={() => start(1)}>
            <Play size={18} fill="currentColor" />
            Chơi ngay
          </button>
        </div>
      </div>
      <div className="arcRecord">
        <Trophy size={19} /> Kỷ lục trên máy <b>{record()} điểm</b>
      </div>
      <h3>Chọn đúng chữ, giữ chuỗi điểm</h3>
      <p>
        Tìm yêu linh mang chữ Hán khớp với nghĩa tiếng Việt rồi bắn trúng {goal}{" "}
        mục tiêu để vượt ải. Bắn nhầm sẽ mất chuỗi điểm. Sau 7 giây, chữ đúng sẽ
        sáng lên.
      </p>
      <div className="arcGuide">
        <div>
          <strong>
            <MousePointer2 size={18} />
            Máy tính
          </strong>
          <p>
            WASD hoặc phím mũi tên để di chuyển. Ngắm bằng chuột, giữ chuột trái
            để bắn.
          </p>
          <small>Space né · R nạp đạn · Esc tạm dừng</small>
        </div>
        <div>
          <strong>
            <Smartphone size={18} />
            Điện thoại
          </strong>
          <p>
            Kéo cần trái để di chuyển. Kéo cần phải để ngắm và bắn hoặc chạm
            trực tiếp vào yêu linh.
          </p>
          <small>Chạm nút sét để né · Tự nạp khi hết đạn</small>
        </div>
      </div>
      <p>
        {lexicon.length} từ nhập môn · 5 lần chịu đòn · Điểm game tính riêng với
        XP học tập.
      </p>
    </section>
  );
}

type Controls = {
  x: number;
  y: number;
  angle: number;
  fire: boolean;
  tap: boolean;
  dash: boolean;
  reload: boolean;
  cursor: { x: number; y: number } | null;
};
function Stick({ aim, input }: { aim?: boolean; input: Controls }) {
  const pointer = useRef<number>(null);
  function move(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return;
    const el = e.currentTarget,
      b = el.getBoundingClientRect();
    const x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2;
    const len = Math.hypot(x, y),
      radius = b.width * 0.32,
      scale = Math.max(len, radius);
    el.style.setProperty("--sx", (x / scale) * radius + "px");
    el.style.setProperty("--sy", (y / scale) * radius + "px");
    if (aim) {
      if (len > 4) input.angle = Math.atan2(y, x);
      input.fire = true;
      input.cursor = null;
    } else {
      input.x = x / scale;
      input.y = y / scale;
    }
  }
  return (
    <div
      className="arcStick"
      aria-label={aim ? "Ngắm và bắn" : "Di chuyển"}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        if (aim) input.tap = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onLostPointerCapture={(e) => {
        if (pointer.current !== e.pointerId) return;
        pointer.current = null;
        e.currentTarget.removeAttribute("style");
        if (aim) input.fire = false;
        else input.x = input.y = 0;
      }}
    >
      <span>{aim ? <Crosshair /> : <Gamepad2 />}</span>
    </div>
  );
}
function snapshot(g: ReturnType<typeof createMatch>) {
  return {
    hp: g.hp,
    ammo: g.ammo,
    reload: !!g.reload,
    combo: g.combo,
    score: g.score,
    kills: g.kills,
    dash: Math.ceil(g.dash),
    word: g.target,
    hit: !!g.wait,
    seconds: Math.floor(g.time),
  };
}
function Match({ again, exit }: { again: () => void; exit: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [g] = useState(() => createMatch(640, 440));
  const [hud, update] = useState(() => snapshot(g));
  const [phase, setPhase] = useState("play"),
    [muted, mute] = useState(false);
  const audio = useRef<AudioContext>(null);
  const [input] = useState(() => ({
    x: 0,
    y: 0,
    angle: 0,
    fire: false,
    tap: false,
    dash: false,
    reload: false,
    cursor: null as { x: number; y: number },
  }));
  const lastPointer = useRef<number>(null);
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    input.cursor = {
      x: ((e.clientX - r.left) * g.w) / r.width,
      y: ((e.clientY - r.top) * g.h) / r.height,
    };
    // The nameplate and body are both valid touch targets.
    const { x, y } = input.cursor;
    const enemy = g.enemies.find(
      (e) => Math.abs(x - e.x) <= 27 && y >= e.y - 49 && y <= e.y + 22,
    );
    if (enemy) input.cursor = { x: enemy.x, y: enemy.y };
  }
  function pause() {
    setPhase((old) => (old === "play" ? "pause" : old));
  }
  useEffect(() => {
    const overflow = document.body.style.overflow;
    const outside = document.querySelectorAll<HTMLElement>("aside,main>header");
    outside.forEach((el) => (el.inert = true));
    document.body.style.overflow = "hidden";
    function enable() {
      try {
        if (!audio.current && window.AudioContext)
          audio.current = new AudioContext();
        if (audio.current?.state === "suspended") void audio.current.resume();
      } catch {}
    }
    window.addEventListener("pointerdown", enable);
    window.addEventListener("keydown", enable);
    return () => {
      outside.forEach((el) => (el.inert = false));
      document.body.style.overflow = overflow;
      window.removeEventListener("pointerdown", enable);
      window.removeEventListener("keydown", enable);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    if (phase === "end") return;
    const el = canvas.current,
      c = el.getContext("2d");
    let bg: HTMLCanvasElement,
      frame = 0,
      previous = performance.now(),
      stamp = "";
    function fit() {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const unit = Math.max(0.72, Math.min(1.6, r.width / 420, r.height / 350));
      const w = Math.round(r.width / unit),
        h = Math.round(r.height / unit);
      resize(g, w, h);
      el.width = w;
      el.height = h;
      bg = landscape(w, h);
      draw(c, g, bg);
    }
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    fit();
    const keys = new Set<string>();
    function key(e: KeyboardEvent) {
      if (e.code === "Escape" && e.type === "keydown" && !e.repeat) {
        setPhase((old) =>
          old === "play" ? "pause" : old === "pause" ? "play" : old,
        );
        return;
      }
      if (
        phase !== "play" ||
        ![
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "ArrowLeft",
          "ArrowUp",
          "ArrowRight",
          "ArrowDown",
          "Space",
          "KeyR",
        ].includes(e.code)
      )
        return;
      e.preventDefault();
      if (e.type === "keyup") {
        keys.delete(e.code);
        return;
      }
      keys.add(e.code);
      if (!e.repeat && e.code === "Space") input.dash = true;
      if (!e.repeat && e.code === "KeyR") input.reload = true;
    }
    function hide() {
      if (document.hidden) pause();
    }
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hide);
    function sound(kind: string) {
      const a = audio.current;
      if (!a || muted || a.state !== "running") return;
      const o = a.createOscillator(),
        gain = a.createGain(),
        t = a.currentTime;
      const freq =
        { shoot: 240, hit: 680, wrong: 115, hurt: 82, dash: 355 }[kind] || 200;
      o.type = kind === "hit" ? "sine" : "triangle";
      o.frequency.setValueAtTime(freq, t);
      o.frequency.exponentialRampToValueAtTime(
        kind === "hit" ? 1250 : 50,
        t + 0.1,
      );
      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(gain).connect(a.destination);
      o.start();
      o.stop(t + 0.17);
    }
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    function loop(now: number) {
      let dt = Math.min(0.065, (now - previous) / 1000);
      previous = now;
      const x =
        input.x + down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft");
      const y = input.y + down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp");
      while (dt > 0) {
        const step = Math.min(dt, 1 / 100);
        if (input.cursor)
          input.angle = Math.atan2(input.cursor.y - g.y, input.cursor.x - g.x);
        const controls = { ...input, x, y, fire: input.fire || input.tap };
        input.tap = false;
        tick(g, controls, step, sound);
        input.dash = false;
        input.reload = false;
        dt -= step;
      }
      draw(c, g, bg);
      const next = snapshot(g),
        id = JSON.stringify(next);
      if (stamp !== id) {
        update(next);
        stamp = id;
      }
      if (g.finished) {
        try {
          localStorage.setItem(bestKey, String(Math.max(record(), g.score)));
        } catch {}
        setPhase("end");
        return;
      }
      frame = requestAnimationFrame(loop);
    }
    if (phase === "play") frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      keys.clear();
      lastPointer.current = null;
      Object.assign(input, {
        x: 0,
        y: 0,
        fire: false,
        tap: false,
        dash: false,
        reload: false,
        cursor: null,
      });
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [phase, g, input, muted]);
  return (
    <div
      className="arcMatch"
      role="dialog"
      aria-modal="true"
      aria-label="Hanzi Survivor"
    >
      <div className="arcHud">
        <div className="arcHealth" aria-label={"Máu " + hud.hp}>
          {[0, 20, 40, 60, 80].map((n) => (
            <i key={n} style={{ color: n < hud.hp ? "#ff706d" : "#50455e" }}>
              ♥
            </i>
          ))}
        </div>
        <b>
          {hud.kills}/{goal}
        </b>
        <strong>{hud.score} Đ</strong>
        <span>×{hud.combo}</span>
        <button
          aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
          onClick={() => mute(!muted)}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button aria-label="Tạm dừng" onClick={pause}>
          <Pause size={20} />
        </button>
      </div>
      <div className="arcTarget">
        {hud.hit ? "✓ " + hud.word.han + " · " + hud.word.pin : "Bắn đúng chữ"}{" "}
        <b>{hud.word.vi}</b>
      </div>
      <canvas
        ref={canvas}
        aria-label="Đấu trường hoa đào"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (e.button !== 0 || lastPointer.current !== null) return;
          lastPointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          point(e);
          input.tap = true;
          input.fire = true;
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse" || e.pointerId === lastPointer.current)
            point(e);
        }}
        onLostPointerCapture={(e) => {
          if (e.pointerId === lastPointer.current) {
            lastPointer.current = null;
            input.fire = false;
          }
        }}
      />
      <div className="arcPad">
        {phase === "play" && <Stick input={input} />}
        <button
          aria-label="Nạp đạn"
          onPointerDown={() => (input.reload = true)}
        >
          <RotateCcw size={16} />
          {hud.reload ? "Nạp…" : hud.ammo + "/" + clipSize}
        </button>
        <button
          aria-label="Né tránh"
          disabled={!!hud.dash}
          onPointerDown={() => (input.dash = true)}
        >
          <Zap size={17} />
          {hud.dash || "Né"}
        </button>
        {phase === "play" && <Stick aim input={input} />}
      </div>
      {phase !== "play" && (
        <div className="arcShade">
          <div className="arcPanel">
            <small>HANZI SURVIVOR · ẢI 01</small>
            <h2>
              {phase === "pause" ? "Tạm dừng" : g.hp ? "Vượt ải!" : "Hết lượt"}
            </h2>
            <p>
              {hud.score} điểm · {hud.kills}/{goal} mục tiêu · {hud.seconds}s
            </p>
            <p>
              Chuỗi tốt nhất ×{g.best} · {g.wrong} lần bắn nhầm
            </p>
            {phase === "end" && g.missed.size > 0 && (
              <div className="arcMiss">
                <b>Ôn lại {g.missed.size} từ</b>
                {Array.from(g.missed as Set<(typeof lexicon)[number]>).map(
                  (w) => (
                    <p key={w.han}>
                      {w.han} · {w.pin} — {w.vi}
                    </p>
                  ),
                )}
              </div>
            )}
            <button
              className="arcPlay"
              onClick={phase === "pause" ? () => setPhase("play") : again}
            >
              <Play size={16} />
              {phase === "pause" ? "Tiếp tục" : "Chơi lại"}
            </button>
            <button onClick={exit}>
              <ArrowLeft size={17} />
              Game Center
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
