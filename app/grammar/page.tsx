"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { useStudy } from "../study-shell";

const Grammar = dynamic(() => import("../grammar-panel"), {
  ssr: false,
  loading: () => <p>Đang mở kho ngữ pháp…</p>,
});

export default function GrammarPage() {
  const { p, speak, player, touchNow, sync } = useStudy();
  return (
    <Grammar
      scores={p.grammar ?? {}}
      speak={speak}
      stop={player.stop}
      finish={(id, score) => {
        touchNow();
        sync.change({
          type: "grammar",
          id,
          score,
          date: dateKey(new Date()),
        });
      }}
    />
  );
}
