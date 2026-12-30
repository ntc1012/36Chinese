"use client";
import { useState } from "react";
import { ArrowRight, BookOpen, ChevronRight, Clock3 } from "lucide-react";
import { TrialCard } from "./cohort";
import { PlanCard } from "./plan-card";
import { keyOf } from "./vocab.mjs";
import { Missions } from "./dashboard";
import { lessons, words } from "./data";
import Landscape from "./Landscape";
import { ListenList } from "./listen";
import { ROUTES } from "./routes.mjs";
import { NAV_ICONS, useStudy } from "./study-shell";

export default function HomePage() {
  const {
    p,
    s,
    due,
    catalog,
    catalogReady,
    issue,
    retryCatalog,
    sync,
    go,
    start,
    renderRows,
  } = useStudy();
  const [preferNew, switchFocus] = useState(false);
  const [showSetup, configure] = useState(false);
  const first = p.plan === undefined && Object.keys(p.cards).length === 0;
  const prioritize = due.length > 0 && !preferNew;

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
  const review = (due.length ? due : custom ? active.rows : words).slice(0, 10);
  const reviewing = prioritize || !next;
  const waiting = (!!p.plan?.band && !catalogReady) || !sync.initialized;
  const display = reviewing ? review : active.rows;
  const target = !reviewing
    ? active.rows.filter((w) => !p.cards[keyOf(w)])
    : review;

  return (
    <>
      {!first && (
        <div className="todayStrip">
          <b>
            Cấp {s.level} · {s.xp} XP
          </b>
          <span>
            +{s.today.points} XP hôm nay · {s.today.duration} phút
          </span>
        </div>
      )}
      <TrialCard />
      {p.plan !== undefined && <PlanCard />}
      {issue && (
        <div className="syncReminder">
          Kho HSK chưa tải được. Bạn vẫn có thể xem bài nhập môn.
          <button onClick={retryCatalog}>Tải lại</button>
        </div>
      )}
      {waiting ? (
        <section className="studyPlan" aria-live="polite">
          {issue || sync.status === "error"
            ? "Chưa thể chuẩn bị lộ trình cá nhân."
            : "Đang chuẩn bị lộ trình của bạn…"}
        </section>
      ) : (
        <>
          {due.length > 0 && next && (
            <div className="focusSwitch">
              <button
                aria-pressed={prioritize}
                onClick={() => switchFocus(false)}
              >
                Đến hạn · {due.length}
              </button>
              <button
                aria-pressed={!prioritize}
                onClick={() => switchFocus(true)}
              >
                Học từ mới
              </button>
            </div>
          )}
          <section className="hero">
            <Landscape />
            <div className="copy">
              <div className="eyebrow">
                {reviewing
                  ? "ÔN TẬP  ·  HÔM NAY"
                  : custom
                    ? "LỘ TRÌNH  ·  HSK " + band
                    : next
                      ? "BÀI 0" +
                        (lessons.findIndex((l) => l.title === active.title) +
                          1) +
                        "  ·  NHẬP MÔN"
                      : "ÔN TẬP  ·  NHẬP MÔN"}
              </div>
              <h2>
                {reviewing
                  ? due.length
                    ? "Ôn từ đến hạn"
                    : "Củng cố từ vựng"
                  : active.title}
              </h2>
              <div className="meta">
                <BookOpen size={16} />
                {target.length} từ {!reviewing ? "mới" : ""}
                <i /> <Clock3 size={16} />
                {Math.max(1, Math.ceil(target.length / 2))} phút
              </div>
              {first && (
                <p className="firstHint">
                  Xem thẻ, nghe cách đọc rồi tự đánh giá. Bạn có thể tạm dừng và
                  học tiếp trên thiết bị này.
                </p>
              )}
              <div className="actions">
                <button
                  className="primary"
                  onClick={() =>
                    start(!reviewing ? active.title : "Ôn tập", target)
                  }
                >
                  {reviewing
                    ? "Ôn lại"
                    : count(active.rows)
                      ? "Tiếp tục học"
                      : "Bắt đầu học"}
                  <ArrowRight size={19} />
                </button>
                {!first && target.length >= 2 && (
                  <button
                    onClick={() => {
                      start(
                        (!reviewing ? active.title : "Ôn tập") +
                          " · Học 4 bước",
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
        </>
      )}
      {p.plan === undefined && sync.initialized && (
        <div className="firstPlan">
          <button
            aria-expanded={showSetup}
            onClick={() => configure((v) => !v)}
          >
            {showSetup ? "Ẩn thiết lập" : "Chọn trình độ và mục tiêu học"}
            <ChevronRight size={17} />
          </button>
          {showSetup && <PlanCard />}
        </div>
      )}
      {!first && <Missions s={s} go={go} />}
      {!first && (
        <>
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
        </>
      )}
      {!waiting && (
        <>
          <div className="row heading">
            <h2>Từ vựng trong bài</h2>
            <button onClick={() => go(3)}>
              Xem tất cả <ArrowRight size={16} />
            </button>
          </div>
          <ListenList
            rows={display}
            title={reviewing ? "Ôn tập" : active.title}
          />
          <section>{renderRows(display)}</section>
        </>
      )}
    </>
  );
}
