"use client";
import { createClient, type User } from "@supabase/supabase-js";
import { useEffect, useRef, useState } from "react";
import {
  CloudCheck,
  CloudOff,
  RefreshCw,
  LogOut,
  Import,
  X,
  UserRound,
} from "lucide-react";
import { apply, empty, synchronize } from "./sync.mjs";
export type EntryInfo = {
  custom?: string[];
  note?: string;
  hard?: boolean;
  archived?: boolean;
};
export type Deck = { name: string; items: Record<string, EntryInfo> };
export type DeckChange = {
  type: "deck";
  id: string;
  create?: boolean;
  name?: string;
  items?: Record<string, EntryInfo | null>;
  add?: boolean;
  remove?: boolean;
};
export type StudyPlan = {
  band: string;
  goal: "hsk" | "speak" | "read" | "write";
  minutes: number;
};
export type Progress = {
  plan?: StudyPlan | null;
  decks?: Record<string, Deck>;
  activity?: Record<
    string,
    {
      ink: Record<string, number>;
      dictation?: Record<string, number>;
      tones: Record<string, number>;
      minutes: number[];
    }
  >;
  writing?: Record<string, number>;
  reading?: Record<string, string>;
  shadow?: Record<string, string>;
  translation?: Record<string, string>;
  grammar?: Record<string, { score: number; date: string }>;
  toneBest?: Record<string, number>;
  saved: string[];
  cards: Record<string, { days: number; due: number }>;
  days: Record<string, string[]>;
};
type Change =
  | { type: "plan"; plan: StudyPlan | null }
  | { type: "translation" | "shadow" | "reading"; id: string; date: string }
  | { type: "dictation"; mode: string; score: number; date: string }
  | { type: "grammar"; id: string; score: number; date: string }
  | DeckChange
  | { type: "minute"; date: string; slot: number }
  | { type: "writing"; date: string; char: string; errors: number }
  | { type: "tone"; date: string; mode: string; score: number }
  | { type: "bookmark"; word: string; save: boolean }
  | {
      type: "review";
      word: string;
      date: string;
      card: Progress["cards"][string];
    }
  | { type: "import"; progress: Progress };
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const guestKey = "36zh.v1";
const connect = (url: string, key: string) =>
  createClient(url, key, {
    auth: { flowType: "pkce", detectSessionInUrl: false },
  });
let instance: ReturnType<typeof connect> | undefined;
export function supabase() {
  if (!url || !key) return;
  return (instance ??= connect(url, key));
}
let exchange: Promise<boolean> | undefined;
async function callback() {
  const client = supabase();
  if (!client) return true;
  const query = new URLSearchParams(location.search);
  const code = query.get("code");
  if (!code && !query.has("error") && !location.hash.includes("error="))
    return true;
  history.replaceState(null, "", location.pathname);
  if (!code) return false;
  const { error } = await client.auth.exchangeCodeForSession(code);
  return !error;
}
export function useIdentity() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [failed, fail] = useState(false);
  useEffect(() => {
    let active = true;
    const client = supabase();
    if (!client) {
      setUser(null);
      return;
    }
    const { data } = client.auth.onAuthStateChange((event, session) => {
      if (active && event !== "INITIAL_SESSION") setUser(session?.user ?? null);
    });
    (exchange ??= callback())
      .then(async (ok) => {
        const {
          data: { session },
        } = await client.auth.getSession();
        if (active) {
          fail(!ok);
          setUser(session?.user ?? null);
        }
      })
      .catch(() => {
        if (active) {
          fail(true);
          setUser(null);
        }
      });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return { user, failed };
}

function guest(): Progress {
  const raw = localStorage.getItem(guestKey);
  return raw ? JSON.parse(raw) : empty;
}
export function useProgress(
  user: User | null,
  notify: (message: string) => void,
) {
  const [progress, set] = useState<Progress>(empty);
  const [status, state] = useState<"busy" | "ok" | "error">("busy");
  const [initialized, init] = useState(false);
  const [canImport, offer] = useState(false);
  const control = useRef<{
    change: (c: Change) => void;
    refresh: () => void;
  } | null>(null);
  const id = user?.id;
  useEffect(() => {
    const client = supabase();
    let active = true,
      running = false;
    let current: Progress = empty;
    // Each tab acknowledges only its own writes, even if another tab is offline.
    const prefix = "36zh.pending." + id + ".";
    type Entry = { key: string; change: Change };
    let pending: Entry[] = [];
    let sequence = 0;
    function enqueue(change: Change) {
      const key =
        prefix +
        Date.now() +
        "." +
        String(sequence++).padStart(8, "0") +
        "." +
        crypto.randomUUID();
      pending.push({ key, change });
      localStorage.setItem(key, JSON.stringify(change));
    }
    async function refresh() {
      if (!client || !id || running || !active) return;
      running = true;
      state("busy");
      try {
        do {
          const batch = pending.slice();
          const result = await synchronize(
            client,
            id,
            batch.map((e) => e.change),
          );
          if (!active) return;
          pending = pending.slice(batch.length);
          for (const entry of batch) localStorage.removeItem(entry.key);
          current = pending.map((e) => e.change).reduce(apply, result);
          set(current);
        } while (pending.length);
        init(true);
        state("ok");
      } catch (err) {
        if (active) {
          state("error");
          if ((err as { code?: string })?.code === "23514")
            notify(
              "Không thể đồng bộ vì dữ liệu vượt giới hạn 2 MB trên máy chủ.",
            );
        }
      } finally {
        running = false;
      }
    }
    function change(c: Change) {
      current = apply(current, c);
      set(current);
      try {
        if (id) enqueue(c);
        else localStorage.setItem(guestKey, JSON.stringify(current));
      } catch {
        notify("Trình duyệt không cho lưu dữ liệu trên máy.");
      }
      void refresh();
    }
    control.current = { change, refresh };
    try {
      if (!id) current = guest();
      else {
        pending = Object.keys(localStorage)
          .filter((k) => k.startsWith(prefix))
          .sort()
          .map((key) => ({
            key,
            change: JSON.parse(localStorage.getItem(key)!),
          }));
        current = pending.map((e) => e.change).reduce(apply, empty);
        const local = guest();
        offer(
          !!(
            local.plan ||
            local.decks ||
            local.writing ||
            local.reading ||
            local.shadow ||
            local.translation ||
            local.grammar ||
            Object.values(local.activity ?? {}).some((a) => a.dictation) ||
            local.toneBest ||
            local.saved.length ||
            Object.keys(local.cards).length
          ),
        );
      }
    } catch {
      notify("Không thể đọc dữ liệu cũ trên thiết bị này.");
    }
    set(current);
    if (!id) {
      init(true);
      state("ok");
    }
    void refresh();
    const resume = () => {
      if (!document.hidden) void refresh();
    };
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);
    const timer = id ? setInterval(resume, 60000) : undefined;
    return () => {
      active = false;
      control.current = null;
      clearInterval(timer);
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
    };
  }, [id, notify]);
  return {
    progress,
    initialized,
    change: (c: Change) => control.current?.change(c),
    status,
    canImport,
    refresh: () => control.current?.refresh(),
    importGuest: () => {
      try {
        control.current?.change({ type: "import", progress: guest() });
        offer(false);
      } catch {
        notify("Không đọc được tiến độ khách.");
      }
    },
  };
}

export async function googleLogin() {
  const client = supabase();
  if (!client) throw new Error();
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: window.location.origin + "/",
      queryParams: { prompt: "select_account" },
    },
  });
  if (error) throw error;
}

export function Account({
  user,
  sync,
  notify,
}: {
  user: User | null;
  sync: ReturnType<typeof useProgress>;
  notify: (msg: string) => void;
}) {
  const panel = useRef<HTMLDialogElement>(null);
  const [loading, busy] = useState(false);
  const [admin, allow] = useState(false);
  const [error, fail] = useState(false);
  if (!url || !key) return null;
  async function login() {
    busy(true);
    try {
      await googleLogin();
    } catch {
      busy(false);
      notify("Không thể mở Google. Hãy thử lại.");
    }
  }
  async function logout() {
    busy(true);
    try {
      const { error } = await supabase()!.auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      busy(false);
      fail(true);
    }
  }
  if (!user)
    return (
      <button
        className="login"
        onClick={login}
        disabled={loading}
        aria-label="Đăng nhập bằng Google"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285f4"
            d="M22.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.3h6a5.2 5.2 0 0 1-2.2 3.4v2.8h3.6c2.1-1.9 3.2-4.8 3.2-8.3"
          />
          <path
            fill="#34a853"
            d="M12 23c3 0 5.5-1 7.4-2.5l-3.6-2.8a6.7 6.7 0 0 1-10-3.5H2v2.9A11 11 0 0 0 12 23"
          />
          <path
            fill="#fbbc05"
            d="M5.8 14.2a7 7 0 0 1 0-4.4V6.9H2a11 11 0 0 0 0 10.2Z"
          />
          <path
            fill="#ea4335"
            d="M12 5.3c1.7 0 3 .6 4.2 1.6l3.2-3.1A10.7 10.7 0 0 0 12 1 11 11 0 0 0 2 6.9l3.8 2.9A6.6 6.6 0 0 1 12 5.3"
          />
        </svg>
        {loading ? "Đang mở…" : "Đăng nhập"}{" "}
      </button>
    );
  const Icon =
    sync.status === "ok"
      ? CloudCheck
      : sync.status === "error"
        ? CloudOff
        : RefreshCw;
  const text =
    sync.status === "ok"
      ? "Đã đồng bộ"
      : sync.status === "error"
        ? "Chưa đồng bộ"
        : "Đang đồng bộ";
  return (
    <>
      <button
        className={"login " + sync.status}
        aria-label={"Tài khoản · " + text}
        onClick={() => {
          panel.current?.showModal();
          allow(false);
          void supabase()
            ?.rpc("admin_portal", { action: "access" })
            .then(
              ({ data }) => allow(data === true),
              () => allow(false),
            );
        }}
      >
        <Icon size={18} />
        <span>{text}</span>
        <UserRound size={18} />
      </button>
      <dialog ref={panel} className="account" aria-label="Tài khoản">
        <div className="row">
          <strong>Tài khoản</strong>
          <button
            aria-label="Đóng tài khoản"
            onClick={() => panel.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>{user.email}</p>
        {admin && (
          <button
            className="primary"
            onClick={() => window.location.assign("/admin")}
          >
            Quản trị Beta
          </button>
        )}
        <button onClick={sync.refresh} disabled={sync.status === "busy"}>
          <Icon size={18} />
          {text} · Làm mới
        </button>
        {sync.status !== "ok" && (
          <p>
            Hãy đợi đồng bộ xong trước khi đăng xuất. Nếu mất mạng, thay đổi sẽ
            được thử lại khi kết nối trở lại.
          </p>
        )}
        {sync.canImport && (
          <section>
            <strong>Tiến độ khách trên máy này</strong>
            <p>
              Gộp bộ từ cá nhân, sổ từ, lịch học và kết quả đọc hiểu, dịch, ngữ
              pháp, luyện viết, nghe, nói vào tài khoản. Giữ lịch ôn trên tài
              khoản nếu trùng từ. Chỉ nhập mục tiêu khách khi tài khoản chưa có
              kế hoạch. Bản khách vẫn còn trên máy.
            </p>
            <button
              className="primary"
              disabled={sync.status !== "ok"}
              onClick={sync.importGuest}
            >
              <Import size={17} />
              Nhập tiến độ khách
            </button>
          </section>
        )}
        {error && <p>Không đăng xuất được. Vui lòng thử lại.</p>}
        <button onClick={logout} disabled={loading || sync.status === "busy"}>
          <LogOut size={17} />
          Đăng xuất
        </button>
      </dialog>
    </>
  );
}
