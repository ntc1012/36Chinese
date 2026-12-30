import { useEffect, useRef } from "react";
import { supabase } from "./account";
import type { createPlayer } from "./listening.mjs";

export const version = "B03";
export const diagnosticKey = "36.diagnostics.disabled";
export const signals = {
  render: "Hiển thị trang",
  runtime: "Mã JavaScript",
  promise: "Tác vụ bất đồng bộ",
  catalog: "Tải kho HSK",
  sync: "Đồng bộ tiến độ",
  audio: "Phát âm thanh",
};
type Kind = keyof typeof signals;

// Do not send exception text, URLs, inputs, microphone data or stack traces.
export function useDiagnostics(
  account: string | undefined,
  screen: number,
  issue: boolean,
  status: string,
  player: ReturnType<typeof createPlayer>,
) {
  const sent = useRef(new Map<Kind, number>());
  useEffect(() => {
    if (!account) return;
    const client = supabase();
    if (!client) return;
    function report(kind: Kind) {
      try {
        if (localStorage.getItem(diagnosticKey) === "1") return;
        const slot = Math.floor(Date.now() / 600000);
        if (sent.current.get(kind) === slot) return;
        sent.current.set(kind, slot);
        void client
          .from("app_signals")
          .insert({ kind, screen, version })
          .abortSignal(AbortSignal.timeout(8000))
          .then(
            () => {},
            () => {},
          );
      } catch {}
    }
    const runtime = () => report("runtime"),
      promise = () => report("promise"),
      render = () => report("render");
    window.addEventListener("error", runtime);
    window.addEventListener("unhandledrejection", promise);
    window.addEventListener("36-render-error", render);
    if (issue) report("catalog");
    if (status === "error") report("sync");
    const off = player.subscribe(() => {
      if (player.snapshot().error) report("audio");
    });
    return () => {
      off();
      window.removeEventListener("error", runtime);
      window.removeEventListener("unhandledrejection", promise);
      window.removeEventListener("36-render-error", render);
    };
  }, [account, screen, issue, status, player]);
}
