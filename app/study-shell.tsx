"use client";
import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AudioLines,
  Blocks,
  BookOpen,
  BookOpenText,
  Bookmark,
  ChartColumn,
  Flame,
  Gamepad2,
  House,
  Languages,
  Layers,
  Mic,
  NotebookText,
  PenLine,
  Volume2,
} from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { Account, useIdentity, useProgress, type Progress } from "./account";
import { BetaProvider, BetaTools, ReportWord } from "./beta";
import { Navigation, type Bookmark as SavedLesson } from "./navigation";
import { useDiagnostics } from "./diagnostics";
import { BetaGroup } from "./cohort";
import { Rank, Theme, useStudyMinutes } from "./dashboard";
import { words } from "./data";
import { withPersonal } from "./decks.mjs";
import { FlashcardDialog } from "./flashcard-dialog";
import { ListenContext, PlayerBar } from "./listen";
import { createPlayer } from "./listening.mjs";
import { schedule, dueWords } from "./review.mjs";
import {
  NAV_GROUPS,
  ROUTES,
  readSeed,
  routeHref,
  routeIndex,
} from "./routes.mjs";
import { dateKey, stats } from "./stats.mjs";
import { indexWords, keyOf } from "./vocab.mjs";

const starter = indexWords([], words);

export const NAV_ICONS = [
  House,
  BookOpen,
  AudioLines,
  NotebookText,
  Bookmark,
  Layers,
  PenLine,
  ChartColumn,
  Layers,
  Blocks,
  BookOpen,
  AudioLines,
  Languages,
  Mic,
  BookOpenText,
  Gamepad2,
];

const GROUP_LABELS = [
  "Tổng quan",
  "Kho học",
  "Luyện tập",
  "Ôn tập",
  "Thống kê",
  "Game",
];
const GROUP_ICONS = [House, BookOpen, PenLine, Layers, ChartColumn, Gamepad2];

export type StudyContextValue = {
  user: User | null;
  p: Progress;
  sync: ReturnType<typeof useProgress>;
  s: ReturnType<typeof stats>;
  now: number;
  touchNow: () => void;
  page: number;
  seed: string;
  practice: (page: number, rows: string[][]) => void;
  practiceRows: string[][];
  base: ReturnType<typeof indexWords>;
  catalog: ReturnType<typeof indexWords>;
  catalogReady: boolean;
  issue: boolean;
  retryCatalog: () => void;
  due: string[][];
  player: ReturnType<typeof createPlayer>;
  speak: (h: string, pin?: string) => void;
  go: (n: number, word?: string) => void;
  start: (
    name: string,
    rows: string[][],
    mode?: "flashcard" | "active",
  ) => void;
  save: (h: string) => void;
  notify: (msg: string) => void;
  sound: (h: string, pin?: string) => React.ReactNode;
  mark: (h: string, display?: string) => React.ReactNode;
  renderRows: (filtered: string[][]) => React.ReactNode;
};

const StudyContext = createContext<StudyContextValue | null>(null);

export function useStudy() {
  const ctx = useContext(StudyContext);
  if (!ctx) throw new Error("useStudy must be used inside StudyShell");
  return ctx;
}

export function CatalogGate({ children }: { children: React.ReactNode }) {
  const { catalogReady, issue, retryCatalog } = useStudy();
  if (!catalogReady) {
    return (
      <div className="empty">
        {issue ? (
          <>
            Không tải được kho HSK.{" "}
            <button onClick={retryCatalog}>Thử lại</button>
          </>
        ) : (
          "Đang tải kho từ…"
        )}
      </div>
    );
  }
  return <>{children}</>;
}

export function StudyShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="loading">Đang mở 36Chinese…</div>}>
      <RouteShell>{children}</RouteShell>
    </Suspense>
  );
}

function RouteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return path === "/admin" ? (
    children
  ) : (
    <StudyShellInner>{children}</StudyShellInner>
  );
}

function StudyShellInner({ children }: { children: React.ReactNode }) {
  const { user, failed } = useIdentity();
  if (user === undefined)
    return <div className="loading">Đang mở 36Chinese…</div>;
  return (
    <StudyProvider user={user} failed={failed} key={user?.id ?? "guest"}>
      {children}
    </StudyProvider>
  );
}

function StudyProvider({
  user,
  failed,
  children,
}: {
  user: User | null;
  failed: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const page = routeIndex(pathname);
  const seed = readSeed(page, searchParams);
  const group = NAV_GROUPS.findIndex((g) => g.includes(page));

  const [now, time] = useState(0);
  const [message, notify] = useState("");
  const [queue, play] = useState<string[][]>([]);
  const [index, step] = useState(0);
  const [show, flip] = useState(false);
  const [label, title] = useState("");
  const [studyMode, setStudyMode] = useState<"flashcard" | "active">(
    "flashcard",
  );
  const dialog = useRef<HTMLDialogElement>(null);

  const account = user?.id ?? "guest";
  const saveKey = "36.resume." + account;
  const practiceKey = "36.practice." + account;
  const [bookmark, setBookmark] = useState<SavedLesson | null>(null);
  const [initial, restore] = useState<SavedLesson | null>(null);
  const [ids, updateIds] = useState<string[]>([]);
  const [finished, finish] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(saveKey) || "null");
      if (
        Array.isArray(saved?.ids) &&
        saved.ids.length > 1 &&
        saved.index >= 0 &&
        saved.index < saved.ids.length
      )
        setBookmark(saved);
      const last = JSON.parse(sessionStorage.getItem(practiceKey) || "[]");
      if (Array.isArray(last)) updateIds(last);
    } catch {}
  }, [saveKey, practiceKey]);
  const checkpoint = useCallback(
    (value: SavedLesson | null) => {
      setBookmark(value);
      try {
        if (value) localStorage.setItem(saveKey, JSON.stringify(value));
        else localStorage.removeItem(saveKey);
      } catch {
        notify("Không thể lưu vị trí học trên thiết bị.");
      }
    },
    [saveKey],
  );
  const sync = useProgress(user, notify);
  const p = sync.progress;
  useStudyMinutes(sync.change);

  const s = useMemo(() => stats(p, now), [p, now]);
  const [base, setCatalog] = useState(starter);
  const catalog = useMemo(() => withPersonal(base, p.decks), [base, p.decks]);
  const catalogReady = base !== starter;
  const [issue, setIssue] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIssue(false);
    const deadline = setTimeout(() => {
      controller.abort();
      setIssue(true);
    }, 15000);
    fetch("/hsk.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error("HSK");
        return res.json();
      })
      .then((rows) => setCatalog(indexWords(rows, words)))
      .catch(() => {
        if (!controller.signal.aborted) setIssue(true);
      })
      .finally(() => clearTimeout(deadline));
    return () => {
      clearTimeout(deadline);
      controller.abort();
    };
  }, [retry]);

  useEffect(() => {
    if (failed) notify("Đăng nhập Google chưa hoàn tất. Bạn có thể thử lại.");
  }, [failed]);

  const hasCards = Object.keys(p.cards).length > 0;
  useEffect(() => {
    time(Date.now());
    if (!hasCards) return;
    const timer = setInterval(() => time(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [hasCards]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => notify(""), 4500);
    return () => clearTimeout(t);
  }, [message]);

  const player = useMemo(() => createPlayer(), []);
  const speak = player.speak;
  useDiagnostics(user?.id, page, issue, sync.status, player);
  useEffect(() => {
    player.restore();
    return player.stop;
  }, [player]);

  const touchNow = useCallback(() => time(Date.now()), []);

  const path = routeHref(page, seed);
  const destination = useRef("");
  const previous = useRef(path);
  useEffect(() => {
    if (previous.current === path) return;
    if (destination.current === path) {
      window.history.replaceState(
        { ...window.history.state, studyBack: true },
        "",
      );
    }
    destination.current = "";
    previous.current = path;
    player.stop();
    if (dialog.current?.open) dialog.current.close();
  }, [path, player]);
  const go = useCallback(
    (n: number, word = "") => {
      if (path === routeHref(n, word)) return;
      if (
        document.querySelector("[data-leave-warning]") &&
        !window.confirm(
          "Rời màn hình sẽ kết thúc lượt hiện tại. Bạn muốn tiếp tục?",
        )
      )
        return;
      player.stop();
      destination.current = routeHref(n, word);
      router.push(destination.current);
      window.scrollTo(0, 0);
    },
    [player, router, path],
  );

  function back() {
    if (!window.history.state?.studyBack) return go(0);
    if (
      document.querySelector("[data-leave-warning]") &&
      !window.confirm("Kết thúc lượt hiện tại và quay lại?")
    )
      return;
    router.back();
  }
  const practice = useCallback(
    (n: number, rows: string[][]) => {
      const list = rows.map(keyOf);
      updateIds(list);
      try {
        sessionStorage.setItem(practiceKey, JSON.stringify(list));
      } catch {}
      go(n, "lesson");
    },
    [go, practiceKey],
  );
  const save = useCallback(
    (h: string) => {
      sync.change({ type: "bookmark", word: h, save: !p.saved.includes(h) });
    },
    [p.saved, sync],
  );

  const start = useCallback(
    (
      name: string,
      rows: string[][],
      mode: "flashcard" | "active" = "flashcard",
      saved?: SavedLesson,
    ) => {
      player.stop();
      if (!rows.length) return;
      if (
        rows.length > 1 &&
        !saved &&
        bookmark &&
        !window.confirm(
          "Bài mới sẽ thay vị trí đã lưu của “" +
            bookmark.label +
            "”. Bắt đầu bài mới?",
        )
      )
        return;
      restore(saved ?? null);
      finish(false);
      title(name);
      play(rows);
      step(saved?.index ?? 0);
      flip(false);
      setStudyMode(
        mode === "active" && rows.length >= 2 ? "active" : "flashcard",
      );
      dialog.current?.showModal();
    },
    [player, bookmark],
  );

  const commitBatch = useCallback(
    (results: { word: string[]; known: boolean }[]) => {
      const ts = Date.now();
      const today = dateKey(new Date(ts));
      time(ts);
      for (const r of results) {
        const h = keyOf(r.word);
        sync.change({
          type: "review",
          word: h,
          date: today,
          card: schedule(p.cards[h], r.known, ts),
        });
      }
    },
    [p.cards, sync],
  );

  useEffect(() => {
    function before(e: BeforeUnloadEvent) {
      if (
        (!finished && queue.length > 1 && index < queue.length) ||
        document.querySelector("[data-leave-warning]")
      ) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [queue, index, finished]);
  const current = queue[index];
  function grade(known: boolean) {
    player.stop();
    const h = keyOf(current);
    const today = dateKey(new Date());
    time(Date.now());
    sync.change({
      type: "review",
      word: h,
      date: today,
      card: schedule(p.cards[h], known, Date.now()),
    });
    step(index + 1);
    flip(false);
  }

  const hidden = useMemo(
    () =>
      new Set(
        Object.values(p.decks ?? {}).flatMap((d) =>
          Object.keys(d.items).filter(
            (id) => id.startsWith("own:") && d.items[id].archived,
          ),
        ),
      ),
    [p.decks],
  );

  const due = useMemo(
    () =>
      dueWords(p.cards, now)
        .filter((id) => !hidden.has(id))
        .map((h) => catalog.byId.get(h)!)
        .filter(Boolean),
    [p.cards, now, hidden, catalog.byId],
  );

  const resolve = useCallback(
    (list: string[]) =>
      list
        .filter((id) => !hidden.has(id))
        .map((id) => catalog.byId.get(id))
        .filter(Boolean),
    [catalog, hidden],
  );
  const practiceRows = useMemo(
    () => (seed === "lesson" ? resolve(ids) : []),
    [resolve, ids, seed],
  );
  function resume() {
    if (!catalogReady) {
      if (issue) retryCatalog();
      return;
    }
    if (!sync.initialized) {
      sync.refresh();
      return;
    }
    const rows = resolve(bookmark.ids);
    if (rows.length !== bookmark.ids.length)
      return notify("Bộ từ đã thay đổi. Hãy bỏ phiên đã lưu và mở lại bài.");
    start(bookmark.label, rows, bookmark.mode, bookmark);
  }
  const sound = useCallback(
    (h: string, pin = "") => (
      <button
        className="sound"
        aria-label={"Nghe " + h}
        onClick={() => speak(h, pin)}
      >
        <Volume2 size={19} />
      </button>
    ),
    [speak],
  );

  const mark = useCallback(
    (h: string, display = h) => (
      <button
        className={p.saved.includes(h) ? "saved" : ""}
        aria-label={(p.saved.includes(h) ? "Bỏ lưu " : "Lưu ") + display}
        onClick={() => save(h)}
      >
        <Bookmark
          size={20}
          fill={p.saved.includes(h) ? "currentColor" : "none"}
        />
      </button>
    ),
    [p.saved, save],
  );

  const renderRows = useCallback(
    (filtered: string[][]) => (
      <section className="table wordList">
        <div className="word head">
          <span>Chữ Hán</span>
          <span>Pinyin</span>
          <span>Nghĩa tiếng Việt</span>
        </div>
        {filtered.map((w) => (
          <div className="word" key={keyOf(w)}>
            <button lang="zh" onClick={() => start("Chi tiết từ", [w])}>
              {w[0]}
            </button>
            <span>
              {w[1]}
              {w[5] && (
                <small className="band">
                  HSK {w[5]}
                  {p.cards[keyOf(w)] ? " · Đã học" : ""}
                </small>
              )}
            </span>
            <span>
              {w[2]} <ReportWord word={w} />
            </span>
            {sound(w[0], w[1])}
            {mark(keyOf(w), w[0])}
          </div>
        ))}
      </section>
    ),
    [p.cards, start, sound, mark],
  );

  const retryCatalog = useCallback(() => setRetry((r) => r + 1), []);

  const toast = message && <div role="status">{message}</div>;

  const value = useMemo<StudyContextValue>(
    () => ({
      user,
      p,
      sync,
      s,
      now,
      touchNow,
      page,
      seed,
      practice,
      practiceRows,
      base,
      catalog,
      catalogReady,
      issue,
      retryCatalog,
      due,
      player,
      speak,
      go,
      start,
      save,
      notify,
      sound,
      mark,
      renderRows,
    }),
    [
      user,
      p,
      sync,
      s,
      now,
      touchNow,
      page,
      seed,
      practice,
      practiceRows,
      base,
      catalog,
      catalogReady,
      issue,
      retryCatalog,
      due,
      player,
      speak,
      go,
      start,
      save,
      sound,
      mark,
      renderRows,
    ],
  );

  return (
    <StudyContext.Provider value={value}>
      <ListenContext.Provider value={player}>
        <BetaProvider account={user?.id} page={page}>
          <BetaGroup>
            <aside>
              <button className="logo" onClick={() => go(0)}>
                <b lang="zh">中</b>36Chinese
              </button>
              <nav aria-label="Điều hướng chính">
                {GROUP_LABELS.map((n, i) => {
                  const Icon = GROUP_ICONS[i];
                  return (
                    <button
                      key={n}
                      aria-current={group === i ? "page" : undefined}
                      onClick={() => go(NAV_GROUPS[i][0])}
                    >
                      <Icon size={21} />
                      {n}
                      {i === 3 && due.length > 0 && <small>{due.length}</small>}
                    </button>
                  );
                })}
              </nav>
              <div className="sideRank">
                <Rank s={s} />
              </div>
              <Theme />
            </aside>
            <main>
              <header>
                <h1>{page ? ROUTES[page].label : "Hôm nay"}</h1>
                <span className="streak">
                  <Flame size={20} fill="#ffab54" color="#ea742b" />
                  {s.streak} ngày
                </span>
                <Account user={user} sync={sync} notify={notify} />
              </header>
              <BetaTools />
              {user && sync.status === "error" && (
                <div className="syncReminder" role="alert">
                  {sync.initialized
                    ? "Tiến độ chưa đồng bộ. Ứng dụng sẽ thử lại khi có mạng."
                    : "Chưa tải được tiến độ tài khoản."}
                  <button onClick={sync.refresh}>Thử đồng bộ lại</button>
                </div>
              )}
              <Navigation
                group={group}
                name={GROUP_LABELS[group]}
                back={back}
                bookmark={bookmark}
                resume={resume}
                discard={() => {
                  if (window.confirm("Bỏ vị trí đã lưu? Lịch ôn vẫn được giữ."))
                    checkpoint(null);
                }}
              />
              {NAV_GROUPS[group]?.length > 1 && (
                <div
                  className={
                    group === 1 ? "subnav studyNav" : "subnav practiceNav"
                  }
                >
                  {NAV_GROUPS[group].map((n) => {
                    const Icon = NAV_ICONS[n];
                    return (
                      <button
                        key={n}
                        aria-pressed={page === n}
                        onClick={() => go(n)}
                      >
                        <Icon size={17} />
                        {ROUTES[n].label}
                      </button>
                    );
                  })}
                </div>
              )}
              <div key={path} className="routeStage">
                {children}
              </div>
            </main>
            {page !== 11 && <PlayerBar />}
            <FlashcardDialog
              dialogRef={dialog}
              label={label}
              queue={queue}
              pool={catalog.all}
              index={index}
              show={show}
              flip={flip}
              grade={grade}
              mode={studyMode}
              setMode={(mode) => {
                restore(null);
                step(0);
                flip(false);
                setStudyMode(mode);
              }}
              commitBatch={commitBatch}
              initial={initial}
              checkpoint={checkpoint}
              finished={finished}
              finish={finish}
              onClose={() => {
                player.stop();
                play([]);
                restore(null);
              }}
              user={user}
              p={p}
              change={sync.change}
              go={go}
              speak={speak}
              sound={sound}
              mark={mark}
              notify={notify}
              toast={toast}
            />
            {toast}
          </BetaGroup>
        </BetaProvider>
      </ListenContext.Provider>
    </StudyContext.Provider>
  );
}
