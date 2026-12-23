import { createContext, useContext, useSyncExternalStore } from "react";
import {
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from "lucide-react";
import { createPlayer, recording } from "./listening.mjs";
import "./listen.css";
export const ListenContext = createContext<ReturnType<typeof createPlayer>>(
  null!,
);
export function usePlayer() {
  const player = useContext(ListenContext);
  const state = useSyncExternalStore(
    player.subscribe,
    player.snapshot,
    player.snapshot,
  );
  return { player, state };
}
export function Options() {
  const { player, state } = usePlayer();
  return (
    <div className="listenOpts">
      <select
        aria-label="Tốc độ phát âm"
        value={state.rate}
        onChange={(e) => player.configure({ rate: Number(e.target.value) })}
      >
        <option value={1}>1×</option>
        <option value={0.75}>0,75×</option>
        <option value={0.5}>0,5×</option>
      </select>
      <select
        aria-label="Số lần lặp mỗi mục"
        value={state.times}
        onChange={(e) => player.configure({ times: Number(e.target.value) })}
      >
        {[1, 2, 3, 5].map((n) => (
          <option key={n} value={n}>
            {n === 1 ? "Một lần" : "Lặp " + n + " lần"}
          </option>
        ))}
      </select>
    </div>
  );
}
export function ListenList({
  rows,
  title,
}: {
  rows: string[][];
  title: string;
}) {
  const player = useContext(ListenContext);
  if (!rows.length) return null;
  return (
    <div className="listenList">
      <button onClick={() => player.play(rows, title)}>
        <Headphones size={18} />
        Nghe {rows.length.toLocaleString("vi-VN")} từ
      </button>
      <Options />
    </div>
  );
}
export function PlayerBar({ card }: { card?: string[] }) {
  const { player, state: s } = usePlayer();
  const w = s.rows[s.index];
  const source = (
    <a href="/pinyin/NOTICE.txt" target="_blank" rel="noreferrer">
      Audio-CMN
    </a>
  );
  if (!w)
    return card ? (
      <div className="cardListen">
        <small>{recording(card) ? source : "Giọng trình duyệt"}</small>
        <Options />
      </div>
    ) : null;
  const many = s.rows.length > 1;
  return (
    <div
      className={card ? "inlinePlayer" : "wordPlayer"}
      data-playing={!s.paused && !s.error ? "true" : undefined}
    >
      <div className="listenInfo">
        {!card && (
          <strong>
            {w[0]} {w[1]} {w[2] && " · " + w[2]}
          </strong>
        )}
        <small>
          {many && s.title + " · "}
          {many && s.index + 1 + " / " + s.rows.length + " · "}
          {s.source === "Audio-CMN" ? source : s.source}
          {s.times > 1 && " · Lần " + s.pass + "/" + s.times}
        </small>
        {s.error && <small role="alert">{s.error}</small>}
      </div>
      <div className="listenButtons">
        {many && (
          <button
            aria-label="Phát mục trước"
            disabled={s.index === 0}
            onClick={() => player.jump(s.index - 1)}
          >
            <SkipBack size={18} />
          </button>
        )}
        <button
          className="listenPlay"
          aria-label={s.paused ? "Phát tiếp" : "Tạm dừng"}
          onClick={player.toggle}
        >
          {s.paused ? <Play size={18} /> : <Pause size={18} />}
        </button>
        {many && (
          <button
            aria-label="Phát mục sau"
            disabled={s.index === s.rows.length - 1}
            onClick={() => player.jump(s.index + 1)}
          >
            <SkipForward size={18} />
          </button>
        )}
        <button aria-label="Dừng nghe" onClick={player.stop}>
          <X size={18} />
        </button>
      </div>
      <Options />
    </div>
  );
}
