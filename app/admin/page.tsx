"use client";
import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Activity,
  FlaskConical,
  Inbox as Tray,
  RefreshCw,
  Users,
  ShieldCheck,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Search,
  X,
  Check,
} from "lucide-react";
import { useIdentity } from "../account";
import { categories } from "../beta";
import { ROUTES } from "../routes.mjs";
import { version } from "../diagnostics";
import {
  portal,
  states,
  priorities,
  stamp,
  forbidden,
  PortalError,
  type Summary,
  type Ticket,
  type Inbox,
} from "./portal";
import { Groups } from "./groups";
import { Statistics, Health } from "./reports";
import "./admin.css";

const tabs = [
  ["Phản hồi", Tray],
  ["Người dùng", Users],
  ["Tình trạng", Activity],
  ["Closed Beta", FlaskConical],
] as const;
const filters = {
  category: "",
  priority: "",
  status: "",
  sort: "latest",
  q: "",
  offset: 0,
};
const pageName = (path: string) =>
  ROUTES.find((r) => r.path === path)?.label ?? path;
const home = (
  <a className="opsHome" href="/">
    <ArrowLeft size={16} />
    Về 36Chinese
  </a>
);

export default function Admin() {
  const { user } = useIdentity();
  if (user === undefined)
    return <div className="loading">Đang kiểm tra phiên…</div>;
  if (!user)
    return (
      <Gate>
        Đăng nhập Google trên trang chủ bằng tài khoản quản trị rồi mở lại trang
        này.
      </Gate>
    );
  return <Dashboard key={user.id} />;
}
function Gate({ children }: { children: React.ReactNode }) {
  return (
    <div className="ops opsGate">
      <ShieldCheck size={36} />
      <h1>Quản trị 36Chinese</h1>
      <p>{children}</p>
      {home}
    </div>
  );
}
function Dashboard() {
  const [tab, choose] = useState(0);
  const [query, filter] = useState(filters);
  const [input, type] = useState("");
  const [summary, show] = useState<Summary | null>(null);
  const [data, list] = useState<Inbox | null>(null);
  const [ticket, edit] = useState<Ticket | null>(null);
  const [blocked, deny] = useState(false);
  const [failed, fail] = useState(false);
  const [loading, busy] = useState(true);
  const [revision, refresh] = useState(0);
  const [ms, latency] = useState(0);
  const [notice, say] = useState("");
  const reload = () => refresh((r) => r + 1);
  useEffect(() => {
    if (blocked) return;
    let live = true;
    const start = performance.now();
    busy(true);
    fail(false);
    portal<Summary>("summary")
      .then((s) => {
        if (!live) return;
        latency(Math.round(performance.now() - start));
        show(s);
      })
      .catch((e) => {
        if (live) {
          if (forbidden(e)) deny(true);
          else fail(true);
        }
      })
      .finally(() => {
        if (live) busy(false);
      });
    return () => {
      live = false;
    };
  }, [revision, blocked]);
  const [listError, setListError] = useState(false);
  const allowed = !!summary && !blocked;
  useEffect(() => {
    if (!allowed || tab !== 0) return;
    let live = true;
    list(null);
    setListError(false);
    portal<Inbox>("list", query)
      .then((result) => {
        if (!live) return;
        if (!result.items.length && query.offset > 0) {
          filter({ ...query, offset: 0 });
          return;
        }
        list(result);
      })
      .catch((e) => {
        if (live) {
          if (forbidden(e)) deny(true);
          else setListError(true);
        }
      });
    return () => {
      live = false;
    };
  }, [revision, query, tab, allowed]);
  useEffect(() => {
    if (!allowed) return;
    function tick() {
      if (!document.hidden) reload();
    }
    const timer = setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [allowed]);
  useEffect(() => {
    const timeout = setTimeout(
      () =>
        filter((q) =>
          q.q === input.trim() ? q : { ...q, q: input.trim(), offset: 0 },
        ),
      300,
    );
    return () => clearTimeout(timeout);
  }, [input]);
  if (blocked)
    return (
      <Gate>Tài khoản này chưa có quyền quản trị hoặc phiên đã hết hạn.</Gate>
    );
  if (!summary && !failed)
    return <div className="loading">Đang xác minh quyền quản trị…</div>;
  const reset = () => {
    filter(filters);
    type("");
    say("");
  };
  return (
    <div className="ops">
      <div className="opsTop">
        {home}
        <span>
          <ShieldCheck size={16} /> Quản trị · {version}
        </span>
      </div>
      <div className="opsHead">
        <div>
          <h1>Điều hành Beta</h1>
          <p>
            {summary
              ? "Cập nhật " + stamp(summary.time) + " · Giờ Việt Nam"
              : "Chưa nhận được dữ liệu"}
          </p>
        </div>
        <button className="opsBtn" onClick={reload} disabled={loading}>
          <RefreshCw size={16} />
          {loading ? "Đang tải…" : "Làm mới"}
        </button>
      </div>
      {failed && (
        <p className="opsAlert" role="alert">
          Không kết nối được với Supabase.{" "}
          {summary
            ? "Dữ liệu bên dưới là lần tải thành công gần nhất."
            : "Kiểm tra kết nối hoặc đăng nhập lại."}
        </p>
      )}
      {summary && (
        <>
          <div className="opsStrip">
            {(
              [
                ["Chờ tiếp nhận", summary.new, "new", ""],
                ["Đang xử lý", summary.working, "working", ""],
              ] as const
            ).map(([name, total, status, priority]) => (
              <button
                key={name}
                onClick={() => {
                  reset();
                  choose(0);
                  filter({ ...filters, status, priority });
                }}
              >
                <span>{name}</span>
                <b>{total}</b>
              </button>
            ))}
            <div>
              <span>Khẩn cấp còn mở</span>
              <b>{summary.urgent}</b>
            </div>
            <button onClick={() => choose(1)}>
              <span>Hoạt động 7 ngày</span>
              <b>
                {summary.active7}
                <small>/ {summary.users} tài khoản</small>
              </b>
            </button>
          </div>
          <div className="opsTabs">
            {tabs.map(([name, Icon], i) => (
              <button
                key={name}
                aria-pressed={tab === i}
                onClick={() => {
                  choose(i);
                  say("");
                }}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </div>
          {tab === 0 && (
            <>
              <div className="opsFilters">
                <label>
                  <Search size={17} />
                  <input
                    placeholder="Tìm mã, nội dung, ghi chú…"
                    aria-label="Tìm phản hồi"
                    maxLength={100}
                    value={input}
                    onChange={(e) => type(e.target.value)}
                  />
                </label>
                {(
                  [
                    ["status", "Trạng thái", states],
                    ["category", "Loại phản hồi", categories],
                    ["priority", "Ưu tiên", priorities],
                    [
                      "sort",
                      "Sắp xếp",
                      { latest: "Mới nhất", priority: "Ưu tiên cao trước" },
                    ],
                  ] as const
                ).map(([key, title, values]) => (
                  <select
                    key={key}
                    aria-label={title}
                    value={query[key]}
                    onChange={(e) =>
                      filter({ ...query, [key]: e.target.value, offset: 0 })
                    }
                  >
                    {key !== "sort" && <option value="">{title}</option>}
                    {Object.entries(values).map(([id, text]) => (
                      <option key={id} value={id}>
                        {text}
                      </option>
                    ))}
                  </select>
                ))}
                <button onClick={reset}>Đặt lại</button>
              </div>
              {notice && (
                <p className="opsNotice" aria-live="polite">
                  <Check size={16} />
                  {notice}
                </p>
              )}
              <section className="opsPanel">
                <div className="opsPanelHead">
                  <h2>Hộp phản hồi</h2>
                  <span>
                    {data ? data.total + " / " + summary.total + " phiếu" : "…"}
                  </span>
                </div>
                {listError ? (
                  <p className="opsAlert">
                    Chưa tải được danh sách.{" "}
                    <button onClick={reload}>Thử lại</button>
                  </p>
                ) : !data ? (
                  <p className="opsEmpty">Đang tải phản hồi…</p>
                ) : !data.items.length ? (
                  <div className="opsEmpty">
                    <Tray size={30} />
                    <h3>
                      {summary.total
                        ? "Không có kết quả phù hợp"
                        : "Chưa có phản hồi"}
                    </h3>
                    <p>
                      {summary.total
                        ? "Thử đổi bộ lọc hoặc từ khóa."
                        : "Báo lỗi và góp ý gửi trong ứng dụng sẽ xuất hiện tại đây."}
                    </p>
                  </div>
                ) : (
                  <>
                    {data.items.map((t) => (
                      <button
                        className="opsTicket"
                        key={t.id}
                        onClick={() => {
                          say("");
                          edit(t);
                        }}
                      >
                        <span>
                          <small>
                            {categories[t.category]} · {pageName(t.page)} ·{" "}
                            {stamp(t.created_at)}
                          </small>
                          <strong>{t.subject || t.message}</strong>
                          {t.subject && <small>{t.message}</small>}
                        </span>
                        <span data-priority={t.priority}>
                          {priorities[t.priority]}
                        </span>
                        <span className="opsState" data-state={t.status}>
                          {states[t.status]}
                        </span>
                        <ChevronRight size={17} />
                      </button>
                    ))}
                    <div className="opsPager">
                      <button
                        disabled={!query.offset}
                        aria-label="Trang trước"
                        onClick={() =>
                          filter({ ...query, offset: query.offset - 15 })
                        }
                      >
                        <ChevronLeft size={18} />
                      </button>
                      {query.offset / 15 + 1} / {Math.ceil(data.total / 15)}
                      <button
                        aria-label="Trang sau"
                        disabled={query.offset + 15 >= data.total}
                        onClick={() =>
                          filter({ ...query, offset: query.offset + 15 })
                        }
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </>
                )}
              </section>
            </>
          )}
          {tab === 3 && <Groups revision={revision} />}
          {tab === 1 && <Statistics summary={summary} />}
          {tab === 2 && (
            <Health
              summary={summary}
              failed={failed}
              ms={ms}
              revision={revision}
            />
          )}
        </>
      )}
      {ticket && (
        <Editor
          item={ticket}
          deny={() => deny(true)}
          close={() => edit(null)}
          saved={() => {
            edit(null);
            say("Đã lưu phiếu #" + ticket.id.slice(0, 8));
            reload();
          }}
        />
      )}
    </div>
  );
}
function Editor({
  item,
  deny,
  close,
  saved,
}: {
  item: Ticket;
  deny: () => void;
  close: () => void;
  saved: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, state] = useState(item.status),
    [priority, rank] = useState(item.priority),
    [note, write] = useState(item.note);
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const dirty =
    status !== item.status ||
    priority !== item.priority ||
    note.trim() !== item.note;
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    if (!dirty) return;
    function guard(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);
  function cancel() {
    if (!busy && (!dirty || confirm("Bỏ thay đổi chưa lưu?"))) close();
  }
  async function submit() {
    if (!dirty || busy) return;
    wait(true);
    warn("");
    try {
      await portal("edit", {
        id: item.id,
        revision: item.revision,
        status,
        priority,
        note: note.trim(),
      });
      saved();
    } catch (e) {
      if (forbidden(e)) deny();
      else
        warn(
          e instanceof PortalError && e.message === "P0002"
            ? "Phiếu đã thay đổi. Sao chép ghi chú nếu cần, đóng và làm mới trước khi sửa lại."
            : "Chưa xác nhận được kết quả. Hãy làm mới để kiểm tra trước khi thử lại.",
        );
      wait(false);
    }
  }
  return (
    <dialog
      className="opsEditor"
      aria-labelledby="ticketTitle"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        cancel();
      }}
    >
      <div className="opsPanelHead">
        <h2 id="ticketTitle">
          {categories[item.category]} · #{item.id.slice(0, 8)}
        </h2>
        <button aria-label="Đóng phiếu" disabled={busy} onClick={cancel}>
          <X size={19} />
        </button>
      </div>
      <small>
        {pageName(item.page)} · {item.version} · {stamp(item.created_at)}
      </small>
      {item.subject && <h3>{item.subject}</h3>}
      <p className="opsText">{item.message}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="opsPair">
          <label>
            Trạng thái
            <select
              disabled={busy}
              value={status}
              onChange={(e) => state(e.target.value as Ticket["status"])}
            >
              {Object.entries(states).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ưu tiên
            <select
              disabled={busy}
              value={priority}
              onChange={(e) => rank(e.target.value as Ticket["priority"])}
            >
              {Object.entries(priorities).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Ghi chú nội bộ
          <textarea
            placeholder="Cách tái hiện, hướng xử lý hoặc lý do đóng phiếu…"
            rows={5}
            maxLength={2000}
            value={note}
            onChange={(e) => write(e.target.value)}
            disabled={busy}
          />
        </label>
        <small>
          {item.updated_at
            ? "Sửa lần cuối " + stamp(item.updated_at)
            : "Chưa chỉnh sửa"}{" "}
          · {note.length}/2000
        </small>
        {error && (
          <p role="alert" className="opsAlert">
            <AlertCircle size={16} /> {error}
          </p>
        )}
        <div className="opsPager">
          <button type="button" disabled={busy} onClick={cancel}>
            Hủy
          </button>
          <button className="opsBtn" disabled={busy || !dirty}>
            {busy ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
