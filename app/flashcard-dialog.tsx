"use client";
import { ArrowRight, Check, PenLine, RotateCcw, X } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type { Progress, useProgress } from "./account";
import { ActiveStudy } from "./active-study";
import { PlayerBar } from "./listen";
import { ReportWord } from "./beta";
import { useModal } from "./modal-dialog";
import { keyOf } from "./vocab.mjs";

type Props = {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  label: string;
  queue: string[][];
  pool: string[][];
  index: number;
  show: boolean;
  flip: (value: boolean) => void;
  grade: (known: boolean) => void;
  mode: "flashcard" | "active";
  setMode: (mode: "flashcard" | "active") => void;
  commitBatch: (results: { word: string[]; known: boolean }[]) => void;
  onClose: () => void;
  user: User | null;
  p: Progress;
  change: ReturnType<typeof useProgress>["change"];
  go: (n: number, word?: string) => void;
  speak: (h: string, pin?: string) => void;
  sound: (h: string, pin?: string) => React.ReactNode;
  mark: (h: string, display?: string) => React.ReactNode;
  toast: React.ReactNode;
};

export function FlashcardDialog({
  dialogRef,
  label,
  queue,
  pool,
  index,
  show,
  flip,
  grade,
  mode,
  setMode,
  commitBatch,
  onClose,
  user,
  p,
  change,
  go,
  speak,
  sound,
  mark,
  toast,
}: Props) {
  const { askPrompt } = useModal();
  const current = queue[index];
  const isActive = mode === "active" && queue.length >= 2;

  return (
    <dialog
      ref={dialogRef}
      className={isActive ? "activeDialog" : undefined}
      aria-label={label}
      onClose={onClose}
    >
      <div className="row">
        <strong>{label}</strong>
        <button aria-label="Đóng" onClick={() => dialogRef.current?.close()}>
          <X />
        </button>
      </div>
      {queue.length >= 2 && (
        <div className="modeToggle" role="group" aria-label="Chế độ học">
          <button
            type="button"
            aria-pressed={!isActive}
            onClick={() => setMode("flashcard")}
          >
            Flashcard
          </button>
          <button
            type="button"
            aria-pressed={isActive}
            onClick={() => setMode("active")}
          >
            Học 4 bước
          </button>
        </div>
      )}
      {isActive ? (
        <ActiveStudy
          key={label + ":" + queue.map(keyOf).join(",")}
          rows={queue}
          pool={pool}
          speak={speak}
          sound={sound}
          mark={mark}
          onCommit={commitBatch}
          onClose={() => dialogRef.current?.close()}
          user={user}
        />
      ) : (
        <>
          <progress value={index} max={queue.length || 1} />
          {current ? (
            <div key={index + ":" + keyOf(current)} className="card cardStage">
              <small>
                {current[5] && "HSK " + current[5] + " · "}Thẻ {index + 1} /{" "}
                {queue.length}
              </small>
              <div lang="zh" className={current[0].length > 3 ? "wide" : ""}>
                {current[0]}
              </div>
              <div className="controls">
                {sound(current[0], current[1])}
                {mark(keyOf(current), current[0])}
                <ReportWord word={current} />
                <button
                  onClick={() => {
                    dialogRef.current?.close();
                    go(6, current[0]);
                  }}
                >
                  <PenLine size={17} />
                  Luyện viết
                </button>
              </div>
              <PlayerBar card={current} />
              <div className="hanQuick">
                Phân tích chữ{" "}
                {Array.from(
                  new Set(
                    Array.from(current[0]).filter((c) =>
                      /\p{Script=Han}/u.test(c),
                    ),
                  ),
                ).map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      dialogRef.current?.close();
                      go(9, c);
                    }}
                  >
                    {c}
                  </button>
                ))}
              </div>
              {!keyOf(current).startsWith("own:") && (
                <select
                  className="addDeck"
                  aria-label="Thêm vào bộ từ"
                  value=""
                  onChange={async (e) => {
                    const value = e.target.value;
                    const create = value === "new";
                    const name = create
                      ? await askPrompt("Tên bộ từ mới", "", 70)
                      : undefined;
                    if (create && !name) return;
                    change({
                      type: "deck",
                      id: create ? crypto.randomUUID() : value,
                      create,
                      name: name ?? undefined,
                      add: true,
                      items: { [keyOf(current)]: {} },
                    });
                  }}
                >
                  <option value="" disabled>
                    ＋ Thêm vào bộ từ
                  </option>
                  {Object.entries(p.decks ?? {}).map(([id, d]) => (
                    <option
                      key={id}
                      value={id}
                      disabled={!!d.items[keyOf(current)]}
                    >
                      {d.items[keyOf(current)] ? "✓ " : ""}
                      {d.name}
                    </option>
                  ))}
                  <option value="new">Tạo bộ mới…</option>
                </select>
              )}
              {show ? (
                <div className="cardReveal">
                  <h2>
                    {current[1]} · {current[2]}
                  </h2>
                  {current[8] && <p>{current[8]}</p>}
                  {current[3] && (
                    <>
                      <div className="example">
                        <span lang="zh">{current[3]}</span>
                        {sound(current[3])}
                      </div>
                      <p>{current[4]}</p>
                    </>
                  )}
                  <div className="actions">
                    <button onClick={() => grade(false)}>
                      <RotateCcw size={17} />
                      Chưa nhớ
                    </button>
                    <button className="primary" onClick={() => grade(true)}>
                      <Check size={17} />
                      Đã nhớ
                    </button>
                  </div>
                </div>
              ) : (
                <button className="primary" onClick={() => flip(true)}>
                  Xem nghĩa <ArrowRight size={17} />
                </button>
              )}
            </div>
          ) : (
            <div className="card">
              <h2>Đã học {queue.length} từ!</h2>
              <p>
                {user
                  ? "Xem trạng thái đồng bộ trong Tài khoản."
                  : "Lịch ôn đã được cập nhật trên thiết bị này."}
              </p>
              <button
                className="primary"
                onClick={() => dialogRef.current?.close()}
              >
                Hoàn tất
              </button>
            </div>
          )}
        </>
      )}
      {toast}
    </dialog>
  );
}
