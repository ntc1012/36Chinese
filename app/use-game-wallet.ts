import { useEffect, useRef, useState } from "react";
import { supabase } from "./account";
import { synchronize } from "./sync.mjs";
import {
  openLedger,
  enqueue,
  batch,
  persist,
  reconcile,
} from "./legends-sync.mjs";

type Command =
  | { type: "time"; ms: number }
  | { type: "answer"; event: unknown }
  | { type: "buy"; key: string; count: string; from: string };
export function useGameWallet(
  account: string,
  onConflict: (msg: string) => void,
) {
  const guest = account === "guest";
  const [store] = useState(() => openLedger(account));
  const [status, label] = useState(guest ? "Máy này" : "Đang tải tiến độ…");
  const [ready, enable] = useState(guest);
  const conflict = useRef(onConflict);
  conflict.current = onConflict;
  const send = useRef<() => void>(() => {});
  function reload() {
    Object.assign(store, openLedger(account));
    conflict.current(
      "Ví đã thay đổi ở tab khác. Hãy kiểm tra lại trước khi tiếp tục.",
    );
  }
  function save(command: Command) {
    if (!guest) enqueue(store, command);
    if (!persist(store)) {
      reload();
      return;
    }
    if (!guest && command.type !== "time") send.current();
  }
  useEffect(() => {
    if (!persist(store)) reload();
    let active = true,
      running = false,
      dirty = false;
    const client = guest ? null : supabase();
    async function flush() {
      if (guest) return;
      if (running) {
        dirty = true;
        return;
      }
      if (!client) {
        if (active) {
          label("Chưa kết nối");
          enable(true);
        }
        return;
      }
      running = true;
      const request = batch(store);
      if (!persist(store)) {
        running = false;
        if (active) reload();
        return;
      }
      if (active) label("Đang đồng bộ…");
      try {
        const writes = request.ops.length || request.seed ? [request] : [];
        const result = await synchronize(client, account, writes);
        if (!active) return;
        if (!persist(store)) {
          reload();
          return;
        }
        const changed = reconcile(store, result.legends);
        if (!persist(store)) {
          reload();
          return;
        }
        if (changed && request.ops.length)
          conflict.current(
            "Đã cập nhật từ Supabase. Các giao dịch không đủ tiền hoặc đã đổi giá sẽ không được thực hiện.",
          );
        label(store.ops.length ? "Đã lưu trên máy" : "Đã đồng bộ");
      } catch {
        if (active) label("Chờ kết nối lại");
      } finally {
        running = false;
        if (active) enable(true);
        if (dirty && active) {
          dirty = false;
          void flush();
        }
      }
    }
    send.current = flush;
    function remote(e: StorageEvent) {
      if (e.key === store.key && e.newValue !== store.raw) reload();
    }
    function hidden() {
      if (document.hidden && store.ops.length) void flush();
    }
    function resume() {
      if (!document.hidden) void flush();
    }
    window.addEventListener("storage", remote);
    window.addEventListener("online", resume);
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", hidden);
    const timer = guest
      ? undefined
      : setInterval(() => {
          if (store.ops.length && !document.hidden) void flush();
        }, 15000);
    void flush();
    return () => {
      window.removeEventListener("storage", remote);
      window.removeEventListener("online", resume);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", hidden);
      clearInterval(timer);
      active = false;
      if (store.ops.length && !running) void flush();
    };
  }, [account, store, guest]);
  return { store, save, status, ready, flush: () => send.current() };
}
