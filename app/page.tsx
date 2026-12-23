"use client";
import { ArrowRight, BookOpen, ChevronRight, Clock3 } from "lucide-react";
import { PlanCard } from "./plan-card";
import { keyOf } from "./vocab.mjs";
import { Missions } from "./dashboard";
import { lessons, words } from "./data";
import Landscape from "./Landscape";
import { ListenList } from "./listen";
import { ROUTES } from "./routes.mjs";
import { NAV_ICONS, useStudy } from "./study-shell";

export default function HomePage() {
  const { p, s, due, catalog, go, start, renderRows } = useStudy();
  const count = (rows: string[][]) =>
    rows.filter((w) => p.cards[keyOf(w)]).length;
  const band = p.plan?.band;

  const rows: string[][] = catalog.groups.get(band) ?? [];
  const custom = !!rows.length;
  const unseen = custom ? rows.filter((w) => !p.cards[keyOf(w)]) : [];
  const next = custom
    ? unseen.length
      ? { title: "Từ mới HSK " + band, rows: unseen.slice(0, 10) }
      : undefined
    : lessons.find((l) => count(l.rows) < l.rows.length);
  const active =
    next ||
    (custom
      ? { title: "Ôn HSK " + band, rows: rows.slice(0, 10) }
      : lessons[0]);
  const review = due.length ? due : custom ? active.rows : words;
  const target = next ? active.rows.filter((w) => !p.cards[keyOf(w)]) : review;

  return (
    <>
      <div className="todayStrip">
        <b>
          Cấp {s.level} · {s.xp} XP
        </b>
        <span>
          +{s.today.points} XP hôm nay · {s.today.duration} phút
        </span>
      </div>
      <PlanCard />
      <section className="hero">
        <Landscape />
        <div className="copy">
          <div className="eyebrow">
            {custom
              ? "LỘ TRÌNH  ·  HSK " + band
              : next
                ? "BÀI 0" +
                  (lessons.findIndex((l) => l.title === active.title) + 1) +
                  "  ·  NHẬP MÔN"
                : "ÔN TẬP  ·  NHẬP MÔN"}
          </div>
          <h2>{next ? active.title : "Củng cố từ vựng"}</h2>
          <div className="meta">
            <BookOpen size={16} />
            {next
              ? active.rows.length - count(active.rows)
              : review.length} từ {next ? "mới" : ""}
            <i /> <Clock3 size={16} />
            {!custom && !next && !due.length ? 15 : 5} phút
          </div>
          <div className="actions">
            <button
              className="primary"
              onClick={() => start(next ? active.title : "Ôn tập", target)}
            >
              {!next
                ? "Ôn lại"
                : count(active.rows)
                  ? "Tiếp tục học"
                  : "Bắt đầu học"}
              <ArrowRight size={19} />
            </button>
            {target.length >= 2 && (
              <button
                onClick={() => {
                  start(
                    (next ? active.title : "Ôn tập") + " · Học 4 bước",
                    target.slice(0, 10),
                    "active",
                  );
                }}
              >
                Học 4 bước
              </button>
            )}
          </div>
        </div>
      </section>
      <Missions s={s} go={go} />
      <h2>Luyện tập nhanh</h2>
      <div className="tiles">
        {[2, 6, 5].map((n, i) => {
          const Icon = NAV_ICONS[n];
          return (
            <button key={n} onClick={() => go(n)}>
              <span>
                <Icon size={25} />
              </span>
              <div>
                <strong>{ROUTES[n].label}</strong>
                <small>
                  {
                    [
                      "Luyện thanh điệu",
                      Object.keys(p.writing || {}).length + " chữ đã viết",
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
      <div className="row heading">
        <h2>Từ vựng trong bài</h2>
        <button onClick={() => go(3)}>
          Xem tất cả <ArrowRight size={16} />
        </button>
      </div>
      <ListenList rows={active.rows} title={active.title} />
      <section>{renderRows(active.rows)}</section>
    </>
  );
}
