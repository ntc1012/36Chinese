"use client";
import { useMemo, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  FolderPlus,
  PenLine,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import type { Progress, useProgress } from "./account";
import { NextSteps, type Bookmark } from "./navigation";
import { ActiveStudy } from "./active-study";
import { PlayerBar } from "./listen";
import { ReportWord } from "./beta";
import { useModal } from "./modal-dialog";
import { keyOf } from "./vocab.mjs";

type Props = {
  initial: Bookmark | null;
  checkpoint: (value: Bookmark | null) => void;
  finished: boolean;
  finish: (v: boolean) => void;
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
  notify: (msg: string) => void;
  toast: React.ReactNode;
};

function AddToDeck({
  wordId,
  decks,
  change,
  notify,
}: {
  wordId: string;
  decks: NonNullable<Progress["decks"]>;
  change: ReturnType<typeof useProgress>["change"];
  notify: (msg: string) => void;
}) {
  const { askPrompt } = useModal();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const entries = Object.entries(decks);
  const inDecksCount = entries.filter(([, d]) => !!d.items[wordId]).length;

  useEffect(() => {
    setOpen(false);
  }, [wordId]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  return (
    <div className="addDeckWrap" ref={wrapRef}>
      <button
        type="button"
        className="addDeckBtn"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
      >
        <FolderPlus size={16} />
        <span>Thêm vào bộ từ</span>
        {inDecksCount > 0 && <em className="addDeckBadge">{inDecksCount}</em>}
        <ChevronDown size={15} className="addDeckChevron" />
      </button>
      {open && (
        <div className="addDeckMenu" role="menu" aria-label="Chọn bộ từ">
          {entries.map(([id, d]) => {
            const hasWord = !!d.items[wordId];
            return (
              <button
                key={id}
                type="button"
                role="menuitem"
                disabled={hasWord}
                className={hasWord ? "inDeck" : undefined}
                onClick={() => {
                  change({
                    type: "deck",
                    id,
                    add: true,
                    items: { [wordId]: {} },
                  });
                  setOpen(false);
                  notify(`Đã thêm vào “${d.name}”`);
                }}
              >
                <span className="addDeckIcon" aria-hidden="true">
                  {hasWord ? <Check size={15} /> : null}
                </span>
                <span className="addDeckName">{d.name}</span>
              </button>
            );
          })}
          {entries.length > 0 && <hr />}
          <button
            type="button"
            role="menuitem"
            className="addDeckNew"
            onClick={async () => {
              setOpen(false);
              const name = await askPrompt("Tên bộ từ mới", "", 70);
              if (!name) return;
              change({
                type: "deck",
                id: crypto.randomUUID(),
                create: true,
                name,
                add: true,
                items: { [wordId]: {} },
              });
              notify(`Đã tạo bộ “${name}” và thêm từ`);
            }}
          >
            <Plus size={15} />
            <span>Tạo bộ mới…</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function FlashcardDialog({
  initial,
  checkpoint,
  finished,
  finish,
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
  notify,
  toast,
}: Props) {
  const current = queue[index];
  const ids = useMemo(() => queue.map(keyOf), [queue]);
  const saveStage = useCallback(
    (stage: Bookmark["stage"]) => {
      if (stage.step === 4) {
        finish(true);
        checkpoint(null);
        return;
      }
      checkpoint({ label, ids, index: 0, mode: "active", stage });
    },
    [checkpoint, finish, label, ids],
  );
  useEffect(() => {
    if (mode !== "flashcard" || queue.length < 2) return;
    if (index >= queue.length) {
      checkpoint(null);
      finish(true);
    } else checkpoint({ label, ids, index, mode });
  }, [ids, index, label, mode, checkpoint, finish, queue.length]);
  function close() {
    if (
      !finished &&
      queue.length > 1 &&
      !window.confirm(
        "Tạm dừng bài học? Bạn có thể tiếp tục trên trang Tổng quan của thiết bị này.",
      )
    )
      return;
    dialogRef.current?.close();
  }
  function switchMode(next: "active" | "flashcard") {
    if (next === mode) return;
    if (
      !finished &&
      !window.confirm("Đổi chế độ sẽ thay vị trí học đang lưu. Tiếp tục?")
    )
      return;
    finish(false);
    setMode(next);
  }
  const isActive = mode === "active" && queue.length >= 2;

  return (
    <dialog
      ref={dialogRef}
      className={isActive ? "activeDialog" : undefined}
      aria-label={label}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <strong>{label}</strong>
        <button aria-label="Đóng" onClick={close}>
          <X />
        </button>
      </div>
      {queue.length >= 2 && (
        <div className="modeToggle" role="group" aria-label="Chế độ học">
          <button
            type="button"
            aria-pressed={!isActive}
            onClick={() => switchMode("flashcard")}
          >
            Flashcard
          </button>
          <button
            type="button"
            aria-pressed={isActive}
            onClick={() => switchMode("active")}
          >
            Học 4 bước
          </button>
        </div>
      )}
      {isActive ? (
        <ActiveStudy
          key={label + ":" + queue.map(keyOf).join(",")}
          initial={initial?.stage}
          saveStage={saveStage}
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
                <AddToDeck
                  wordId={keyOf(current)}
                  decks={p.decks ?? {}}
                  change={change}
                  notify={notify}
                />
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
              <NextSteps
                rows={queue}
                close={() => dialogRef.current?.close()}
              />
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
