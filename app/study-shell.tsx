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
      <StudyShellInner>{children}</StudyShellInner>
    </Suspense>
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
    fetch("/hsk.json", { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw Error("HSK");
        return res.json();
      })
      .then((rows) => setCatalog(indexWords(rows, words)))
      .catch(() => {
        if (!controller.signal.aborted) setIssue(true);
      });
    return () => controller.abort();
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
  useEffect(() => {
    player.restore();
    return player.stop;
  }, [player]);

  const touchNow = useCallback(() => time(Date.now()), []);

  const go = useCallback(
    (n: number, word = "") => {
      player.stop();
      router.push(routeHref(n, word));
      window.scrollTo(0, 0);
    },
    [player, router],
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
    ) => {
      player.stop();
      title(name);
      play(rows);
      step(0);
      flip(false);
      setStudyMode(
        mode === "active" && rows.length >= 2 ? "active" : "flashcard",
      );
      dialog.current?.showModal();
    },
    [player],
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
          <aside>
            <button className="logo" onClick={() => go(0)}>
              <b lang="zh">中</b>36Chinese
            </button>
            <nav>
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
            <div key={pathname} className="routeStage">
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
            setMode={setStudyMode}
            commitBatch={commitBatch}
            onClose={player.stop}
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
        </BetaProvider>
      </ListenContext.Provider>
    </StudyContext.Provider>
  );
}
