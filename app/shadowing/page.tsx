"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { useStudy } from "../study-shell";

const Shadowing = dynamic(() => import("../shadow-panel"), {
  ssr: false,
  loading: () => <p>Đang mở phòng luyện nói…</p>,
});

export default function ShadowingPage() {
  const { p, touchNow, sync } = useStudy();
  return (
    <Shadowing
      progress={p.shadow ?? {}}
      pass={(id) => {
        touchNow();
        sync.change({ type: "shadow", id, date: dateKey(new Date()) });
      }}
    />
  );
}
