"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Search,
  Play,
  X,
  Headphones,
  Gamepad2,
  Layers,
} from "lucide-react";
import { useStudy } from "./study-shell";
import { LessonSurvey } from "./cohort";
import { lessons } from "./data";
import { normalize, searchWords } from "./vocab.mjs";
import { ROUTES, NAV_GROUPS } from "./routes.mjs";
import "./navigation.css";

export type Stage = {
  step: number;
  introIdx: number;
  groupIdx: number;
  matched: string[];
  quizIdx: number;
  order: string[];
  recallQueue: string[];
  mistakes: Record<string, number>;
};
export type Bookmark = {
  ids: string[];
  label: string;
  index: number;
  mode: "active" | "flashcard";
  stage?: Stage;
};

export function Navigation({
  group,
  name,
  back,
  bookmark,
  resume,
  discard,
}: {
  group: number;
  name: string;
  back: () => void;
  bookmark: Bookmark | null;
  resume: () => void;
  discard: () => void;
}) {
  const { page, go, catalogReady, issue, sync } = useStudy();
  const loading =
    (!catalogReady && !issue) || (!sync.initialized && sync.status === "busy");
  const [open, toggle] = useState(false);
  useEffect(() => {
    function hotkey(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        toggle(true);
      }
    }
    window.addEventListener("keydown", hotkey);
    return () => window.removeEventListener("keydown", hotkey);
  }, []);
  useEffect(() => toggle(false), [page]);
  return (
    <>
      <div className="wayBar">
        {page !== 0 && (
          <button
            onClick={back}
            title="Quay lại"
            aria-label="Quay lại màn hình trước"
          >
            <ArrowLeft size={18} />
          </button>
        )}
        <div role="navigation" aria-label="Đường dẫn">
          {page !== 0 && (
            <>
              <button onClick={() => go(0)}>Trang chủ</button>
              <ChevronRight size={14} />
            </>
          )}
          {NAV_GROUPS[group].length > 1 && (
            <>
              <button onClick={() => go(NAV_GROUPS[group][0])}>{name}</button>
              <ChevronRight size={14} />
            </>
          )}
          <b aria-current="page">{ROUTES[page].label}</b>
        </div>
        <button
          aria-label="Tìm kiếm toàn ứng dụng"
          onClick={() => toggle(true)}
        >
          <Search size={17} />
          <span>Tìm kiếm</span>
          <kbd>Ctrl K</kbd>
        </button>
      </div>
      {open && <Finder close={() => toggle(false)} />}
      {!page && bookmark && (
        <div className="resumeLesson">
          <button onClick={resume} disabled={loading}>
            <Play size={18} />
            <span>
              {issue
                ? "Thử tải lại kho từ"
                : loading
                  ? "Đang chuẩn bị bài học…"
                  : !sync.initialized
                    ? "Thử lại đồng bộ"
                    : "Tiếp tục bài đang học"}
              <small>
                {bookmark.label} ·{" "}
                {bookmark.mode === "active"
                  ? "Bước " + ((bookmark.stage?.step ?? 0) + 1) + "/4"
                  : "Thẻ " + (bookmark.index + 1) + "/" + bookmark.ids.length}
              </small>
            </span>
          </button>
          <button
            title="Bỏ phiên đã lưu"
            aria-label="Bỏ phiên đã lưu"
            onClick={discard}
          >
            <X size={18} />
          </button>
        </div>
      )}
    </>
  );
}
function Finder({ close }: { close: () => void }) {
  const { go, start, catalog, catalogReady, p, due, issue } = useStudy();
  const ref = useRef<HTMLDialogElement>(null);
  const [q, type] = useState("");
  const [pos, move] = useState(0);
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  const query = normalize(q.trim());
  const words = useMemo(
    () =>
      query
        ? searchWords(catalog, Array.from(catalog.byId.values()), q).slice(
            0,
            12,
          )
        : due.slice(0, 4),
    [catalog, due, q, query],
  );
  const results = [
    ...ROUTES.flatMap(({ label }, i) =>
      (
        query
          ? normalize(
              label +
                " " +
                [
                  "trang chủ dashboard",
                  "nhập môn",
                  "phát âm",
                  "hsk",
                  "đã lưu",
                  "srs",
                  "chữ hán",
                  "xp",
                  "cá nhân",
                  "hán việt",
                  "",
                  "nghe",
                  "",
                  "shadowing",
                  "",
                  "trò chơi",
                ][i],
            ).includes(query)
          : [3, 5, 2, 15].includes(i)
      )
        ? [{ title: label, info: "Tính năng", run: () => go(i) }]
        : [],
    ),
    ...lessons
      .filter((l) => query && normalize(l.title + l.sub).includes(query))
      .map((l) => ({
        title: l.title,
        info: "Bài học · " + l.sub,
        run: () => start(l.title, l.rows),
      })),
    ...Object.values(p.decks ?? {})
      .filter((d) => query && normalize(d.name).includes(query))
      .flatMap((d) => {
        const rows = Object.keys(d.items)
          .filter((id) => !d.items[id].archived)
          .map((id) => catalog.byId.get(id))
          .filter(Boolean);
        return rows.length
          ? [
              {
                title: d.name,
                info: "Bộ cá nhân · " + rows.length + " từ",
                run: () => start(d.name, rows),
              },
            ]
          : [];
      })
      .slice(0, 5),
    ...words.map((w) => ({
      title: w[0] + " · " + w[1],
      info: w[2],
      run: () => start("Chi tiết từ", [w]),
    })),
  ];
  const index = Math.min(pos, results.length - 1);
  function pick(i: number) {
    if (results[i]) {
      ref.current.close();
      close();
      results[i].run();
    }
  }
  useEffect(() => {
    ref.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [index, q]);
  return (
    <dialog
      className="wayFind"
      aria-label="Tìm kiếm toàn ứng dụng"
      ref={ref}
      onCancel={close}
      onKeyDown={(e) => e.stopPropagation()}
      onKeyUp={(e) => e.stopPropagation()}
    >
      <div>
        <Search size={20} />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="wayResults"
          aria-activedescendant={index >= 0 ? "result" + index : undefined}
          aria-label="Nội dung tìm kiếm"
          placeholder="Từ, Pinyin, nghĩa, bài học, tính năng…"
          value={q}
          onChange={(e) => {
            type(e.target.value);
            move(0);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Enter") {
              e.preventDefault();
              pick(index);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              move(
                Math.max(
                  0,
                  Math.min(
                    results.length - 1,
                    index + (e.key === "ArrowDown" ? 1 : -1),
                  ),
                ),
              );
            }
          }}
        />
        <button onClick={close} aria-label="Đóng tìm kiếm">
          <X size={20} />
        </button>
      </div>
      <section role="listbox" id="wayResults">
        {results.map((r, i) => (
          <button
            role="option"
            aria-selected={i === index}
            id={"result" + i}
            key={i}
            onClick={() => pick(i)}
          >
            <span>
              {r.title}
              <small>{r.info}</small>
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </section>
      {!catalogReady && (
        <p>
          {issue
            ? "Không tải được kho từ. Hãy thử lại ở trang Từ vựng."
            : "Đang tải kho từ…"}
        </p>
      )}
      {catalogReady && !results.length && (
        <p>Không tìm thấy. Thử một từ khóa khác.</p>
      )}
    </dialog>
  );
}

export function NextSteps({
  rows,
  close,
}: {
  rows: string[][];
  close: () => void;
}) {
  const { go, practice } = useStudy();
  return (
    <>
      <LessonSurvey size={rows.length} />
      <div className="wayNext">
        <button
          onClick={() => {
            close();
            practice(11, rows);
          }}
        >
          <Headphones size={16} />
          Nghe chép
        </button>
        <button
          onClick={() => {
            close();
            practice(15, rows);
          }}
        >
          <Gamepad2 size={16} />
          Game với bộ này
        </button>
        <button
          onClick={() => {
            close();
            go(5);
          }}
        >
          <Layers size={16} />
          Ôn tập
        </button>
      </div>
    </>
  );
}
