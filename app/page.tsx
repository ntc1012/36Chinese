"use client";
import { createPlayer } from "./listening.mjs";
import { ListenContext, ListenList, PlayerBar } from "./listen";
import { withPersonal } from "./decks.mjs";
import { useMemo, useState, useEffect, useRef } from "react";
import {
  Gamepad2,
  House,
  BookOpen,
  AudioLines,
  Bookmark,
  Layers,
  ArrowRight,
  Volume2,
  ChevronRight,
  Check,
  X,
  Search,
  RotateCcw,
  Flame,
  Clock3,
  NotebookText,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  ChartColumn,
  PenLine,
  Blocks,
  Mic,
  Languages,
  BookOpenText,
} from "lucide-react";
const GameCenter = dynamic(() => import("./game-center"), {
  ssr: false,
  loading: () => <p>Đang mở Game Center…</p>,
});
const Reading = dynamic(() => import("./reading-panel"), {
  ssr: false,
  loading: () => <p>Đang mở bài đọc…</p>,
});
const Shadowing = dynamic(() => import("./shadow-panel"), {
  ssr: false,
  loading: () => <p>Đang mở phòng luyện nói…</p>,
});
const Translation = dynamic(() => import("./translation-panel"), {
  ssr: false,
  loading: () => <p>Đang mở lộ trình dịch…</p>,
});
const Dictation = dynamic(() => import("./dictation-panel"), {
  ssr: false,
  loading: () => <p>Đang chuẩn bị bài nghe…</p>,
});
const Grammar = dynamic(() => import("./grammar-panel"), {
  ssr: false,
  loading: () => <p>Đang mở kho ngữ pháp…</p>,
});
const Hanzi = dynamic(() => import("./hanzi"), {
  ssr: false,
  loading: () => <p>Đang mở bảng bộ thủ…</p>,
});
const Decks = dynamic(() => import("./deck-panel"), {
  ssr: false,
  loading: () => <p>Đang mở bộ từ…</p>,
});
const Writing = dynamic(() => import("./writing-panel"), {
  ssr: false,
  loading: () => <p>Đang mở vở luyện viết…</p>,
});
import { Theme, Missions, Report, Rank, useStudyMinutes } from "./dashboard";
import { stats, dateKey } from "./stats.mjs";
import Landscape from "./Landscape";
import Pinyin from "./pinyin-panel";
import { lessons, words } from "./data";
import { schedule, dueWords } from "./review.mjs";

import { Library } from "./library";
import { indexWords, keyOf, searchWords } from "./vocab.mjs";
const starter = indexWords([], words);
const nav = [
  "Tổng quan",
  "Bài học",
  "Pinyin",
  "Từ vựng",
  "Sổ từ",
  "Ôn tập",
  "Luyện viết",
  "Thống kê",
  "Bộ từ",
  "Bộ thủ",
  "Ngữ pháp",
  "Chép chính tả",
  "Luyện dịch",
  "Luyện nói",
  "Đọc hiểu",
  "Game Center",
];
const icons = [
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
import { Account, useIdentity, useProgress, type Progress } from "./account";
import type { User } from "@supabase/supabase-js";
export default function Home() {
  const { user, failed } = useIdentity();
  if (user === undefined)
    return <div className="loading">Đang mở 36Chinese…</div>;
  return <Study user={user} failed={failed} key={user?.id ?? "guest"} />;
}
function Study({ user, failed }: { user: User | null; failed: boolean }) {
  const [now, time] = useState(0),
    [page, tab] = useState(0);
  const [query, search] = useState(""),
    [message, notify] = useState("");
  const [queue, play] = useState<string[][]>([]),
    [index, step] = useState(0),
    [show, flip] = useState(false);
  const [label, title] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const sync = useProgress(user, notify);
  const p = sync.progress;
  useStudyMinutes(sync.change);
  const s = stats(p, now);
  const groups = [
    [0],
    [1, 3, 8, 9, 10, 4],
    [2, 6, 11, 12, 13, 14],
    [5],
    [7],
    [15],
  ];
  const group = groups.findIndex((g) => g.includes(page));
  const [base, setCatalog] = useState(starter);
  const catalog = useMemo(() => withPersonal(base, p.decks), [base, p.decks]);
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
  useEffect(() => {
    time(Date.now());
    const timer = setInterval(() => time(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 4500);
      return () => clearTimeout(t);
    }
  }, [message]);
  const [seed, openWord] = useState("");
  const player = useMemo(() => createPlayer(), []);
  const speak = player.speak;
  useEffect(() => {
    player.restore();
    return player.stop;
  }, [player]);
  function go(n: number, word = "") {
    player.stop();
    openWord(word);
    tab(n);
    search("");
    window.scrollTo(0, 0);
  }
  function save(h: string) {
    sync.change({ type: "bookmark", word: h, save: !p.saved.includes(h) });
  }
  function start(name: string, rows: string[][]) {
    player.stop();
    title(name);
    play(rows);
    step(0);
    flip(false);
    dialog.current?.showModal();
  }
  const current = queue[index];
  function grade(known: boolean) {
    player.stop();
    const h = keyOf(current),
      today = dateKey(new Date());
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
  const hidden = new Set(
    Object.values(p.decks ?? {}).flatMap((d) =>
      Object.keys(d.items).filter(
        (id) => id.startsWith("own:") && d.items[id].archived,
      ),
    ),
  );
  const due = dueWords(p.cards, now)
    .filter((id) => !hidden.has(id))
    .map((h) => catalog.byId.get(h)!)
    .filter(Boolean);
  const count = (rows: string[][]) => rows.filter((w) => p.cards[w[0]]).length;
  const next = lessons.find((l) => count(l.rows) < l.rows.length);
  const active = next || lessons[0];
  const list =
    page === 0
      ? active.rows
      : page === 5
        ? due
        : p.saved.map((id) => catalog.byId.get(id)).filter(Boolean);
  const filtered = page === 3 ? [] : searchWords(catalog, list, query);
  function sound(h: string, pin = "") {
    return (
      <button
        className="sound"
        aria-label={"Nghe " + h}
        onClick={() => speak(h, pin)}
      >
        <Volume2 size={19} />
      </button>
    );
  }
  function mark(h: string, display = h) {
    return (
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
    );
  }
  function renderRows(filtered: string[][]) {
    return (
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
            <span>{w[2]}</span>
            {sound(w[0], w[1])}
            {mark(keyOf(w), w[0])}
          </div>
        ))}
      </section>
    );
  }
  const toast = message && <div role="status">{message}</div>;
  return (
    <ListenContext.Provider value={player}>
      <aside>
        <button className="logo" onClick={() => go(0)}>
          <b lang="zh">中</b>36Chinese
        </button>
        <nav>
          {[
            "Tổng quan",
            "Kho học",
            "Luyện tập",
            "Ôn tập",
            "Thống kê",
            "Game",
          ].map((n, i) => {
            const Icon = [
              House,
              BookOpen,
              PenLine,
              Layers,
              ChartColumn,
              Gamepad2,
            ][i];
            return (
              <button
                key={n}
                aria-current={group === i ? "page" : undefined}
                onClick={() => go(groups[i][0])}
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
          <h1>{page ? nav[page] : "Hôm nay"}</h1>
          <span className="streak">
            <Flame size={20} fill="#ffab54" color="#ea742b" />
            {s.streak} ngày
          </span>
          <Account user={user} sync={sync} notify={notify} />
        </header>
        {groups[group].length > 1 && (
          <div
            className={group === 1 ? "subnav studyNav" : "subnav practiceNav"}
          >
            {groups[group].map((n) => {
              const Icon = icons[n];
              return (
                <button key={n} aria-pressed={page === n} onClick={() => go(n)}>
                  <Icon size={17} />
                  {nav[n]}
                </button>
              );
            })}
          </div>
        )}
        {page === 15 && <GameCenter account={user?.id ?? "guest"} />}
        {page === 14 && base !== starter && (
          <Reading
            byId={base.byId}
            decks={p.decks ?? {}}
            progress={p.reading ?? {}}
            change={sync.change}
            pass={(id) => {
              time(Date.now());
              sync.change({ type: "reading", id, date: dateKey(new Date()) });
            }}
          />
        )}
        {page === 13 && (
          <Shadowing
            progress={p.shadow ?? {}}
            pass={(id) => {
              time(Date.now());
              sync.change({ type: "shadow", id, date: dateKey(new Date()) });
            }}
          />
        )}
        {page === 12 && (
          <Translation
            progress={p.translation ?? {}}
            speak={speak}
            stop={player.stop}
            pass={(id) => {
              time(Date.now());
              sync.change({
                type: "translation",
                id,
                date: dateKey(new Date()),
              });
            }}
          />
        )}
        {page === 11 && base !== starter && (
          <Dictation
            rows={catalog.all}
            best={s.dictationBest}
            finish={(mode, score) => {
              time(Date.now());
              sync.change({
                type: "dictation",
                mode,
                score,
                date: dateKey(new Date()),
              });
            }}
          />
        )}
        {page === 10 && (
          <Grammar
            scores={p.grammar ?? {}}
            speak={speak}
            stop={player.stop}
            finish={(id, score) => {
              time(Date.now());
              sync.change({
                type: "grammar",
                id,
                score,
                date: dateKey(new Date()),
              });
            }}
          />
        )}
        {page === 7 && <Report p={p} s={s} go={go} />}
        {!page && (
          <>
            <div className="todayStrip">
              <b>
                Cấp {s.level} · {s.xp} XP
              </b>
              <span>
                +{s.today.points} XP hôm nay · {s.today.duration} phút
              </span>
            </div>
            <section className="hero">
              <Landscape />
              <div className="copy">
                <div className="eyebrow">
                  {next
                    ? "BÀI 0" + (lessons.indexOf(active) + 1) + "  ·  NHẬP MÔN"
                    : "ÔN TẬP  ·  NHẬP MÔN"}
                </div>
                <h2>{next ? active.title : "Củng cố từ vựng"}</h2>
                <div className="meta">
                  <BookOpen size={16} />
                  {next
                    ? active.rows.length - count(active.rows)
                    : due.length || words.length}{" "}
                  từ {next ? "mới" : ""}
                  <i /> <Clock3 size={16} />
                  {!next && !due.length ? 15 : 5} phút
                </div>
                <button
                  className="primary"
                  onClick={() =>
                    start(
                      next ? active.title : "Ôn tập",
                      next
                        ? active.rows.filter((w) => !p.cards[w[0]])
                        : due.length
                          ? due
                          : words,
                    )
                  }
                >
                  {!next
                    ? "Ôn lại"
                    : count(active.rows)
                      ? "Tiếp tục học"
                      : "Bắt đầu học"}
                  <ArrowRight size={19} />
                </button>
              </div>
            </section>
            <Missions s={s} go={go} />
            <h2>Luyện tập nhanh</h2>
            <div className="tiles">
              {[2, 6, 5].map((n, i) => {
                const Icon = icons[n];
                return (
                  <button key={n} onClick={() => go(n)}>
                    <span>
                      <Icon size={25} />
                    </span>
                    <div>
                      <strong>{nav[n]}</strong>
                      <small>
                        {
                          [
                            "Luyện thanh điệu",
                            Object.keys(p.writing || {}).length +
                              " chữ đã viết",
                            due.length + " từ đến hạn",
                          ][i]
                        }
                      </small>
                    </div>
                    <ChevronRight size={18} />
                  </button>
                );
              })}
            </div>
          </>
        )}
        {page === 1 && (
          <div className="grid">
            {lessons.map((l, i) => (
              <button key={l.title} onClick={() => start(l.title, l.rows)}>
                <span lang="zh">{l.sub}</span>
                <strong>
                  0{i + 1} · {l.title}
                </strong>
                <small>
                  Đã học {count(l.rows)}/{l.rows.length} từ
                </small>
                <progress value={count(l.rows)} max={l.rows.length} />
              </button>
            ))}
          </div>
        )}
        {page === 2 && (
          <Pinyin
            listen={seed === "listen"}
            best={p.toneBest ?? {}}
            onComplete={(mode, score) =>
              sync.change({
                type: "tone",
                date: dateKey(new Date()),
                mode,
                score,
              })
            }
          />
        )}
        {[3, 4, 5, 8, 11, 14].includes(page) && base === starter && (
          <div className="empty">
            {issue ? (
              <>
                Không tải được kho HSK.{" "}
                <button onClick={() => setRetry(retry + 1)}>Thử lại</button>
              </>
            ) : (
              "Đang tải kho từ…"
            )}
          </div>
        )}
        {page === 8 && base !== starter && (
          <Decks
            index={catalog}
            p={p}
            change={sync.change}
            start={start}
            speak={speak}
            notify={notify}
          />
        )}
        {page === 3 && base !== starter && (
          <Library
            index={catalog}
            p={p}
            start={start}
            renderRows={renderRows}
          />
        )}
        {page === 9 && (
          <Hanzi
            key={seed}
            seed={seed}
            go={go}
            best={p.writing ?? {}}
            words={catalog.all}
            speak={speak}
            start={start}
          />
        )}
        {page === 6 && (
          <Writing
            go={go}
            catalog={catalog}
            saved={p.saved}
            best={p.writing ?? {}}
            seed={seed}
            finish={(char, errors) =>
              sync.change({
                type: "writing",
                date: dateKey(new Date()),
                char,
                errors,
              })
            }
            speak={speak}
          />
        )}
        {[0, 4, 5].includes(page) &&
          (page === 0 || base !== starter || issue) && (
            <>
              {!page ? (
                <div className="row heading">
                  <h2>Từ vựng trong bài</h2>
                  <button onClick={() => go(3)}>
                    Xem tất cả <ArrowRight size={16} />
                  </button>
                </div>
              ) : (
                <div className="tools">
                  {page !== 5 && (
                    <label>
                      <Search size={19} />
                      <input
                        value={query}
                        onChange={(e) => search(e.target.value)}
                        placeholder="Tìm chữ Hán, Pinyin, nghĩa Việt"
                      />
                    </label>
                  )}
                  {filtered.length > 0 && (
                    <button
                      className="primary"
                      onClick={() => start(nav[page], filtered)}
                    >
                      <Layers size={18} />
                      Học {filtered.length} từ
                    </button>
                  )}
                </div>
              )}
              <ListenList
                rows={filtered}
                title={page ? nav[page] : active.title}
              />
              <section>
                {filtered.length === 0 ? (
                  <div className="empty">
                    {page === 5
                      ? "Chưa có từ đến hạn. Từ chưa nhớ sẽ trở lại sau 10 phút."
                      : page === 4 && !query
                        ? "Bấm biểu tượng đánh dấu cạnh một từ để lưu vào đây."
                        : "Không tìm thấy từ phù hợp."}
                    <button onClick={() => go(1)}>
                      Mở bài học <ArrowRight size={17} />
                    </button>
                  </div>
                ) : (
                  <>{renderRows(filtered)}</>
                )}
              </section>
            </>
          )}
      </main>
      {page !== 11 && <PlayerBar />}
      <dialog ref={dialog} aria-label={label} onClose={player.stop}>
        <div className="row">
          <strong>{label}</strong>
          <button aria-label="Đóng" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <progress value={index} max={queue.length || 1} />
        {current ? (
          <div className="card">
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
              <button
                onClick={() => {
                  dialog.current?.close();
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
                    dialog.current?.close();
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
                onChange={(e) => {
                  const create = e.target.value === "new";
                  const name = create
                    ? prompt("Tên bộ từ mới")?.trim().slice(0, 70)
                    : undefined;
                  if (create && !name) return;
                  sync.change({
                    type: "deck",
                    id: create ? crypto.randomUUID() : e.target.value,
                    create,
                    name,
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
              <>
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
              </>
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
            <button className="primary" onClick={() => dialog.current?.close()}>
              Hoàn tất
            </button>
          </div>
        )}
        {toast}
      </dialog>
      {toast}
    </ListenContext.Provider>
  );
}
