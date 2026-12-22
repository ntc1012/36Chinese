"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { useStudy } from "../study-shell";

const Translation = dynamic(() => import("../translation-panel"), {
  ssr: false,
  loading: () => <p>Đang mở lộ trình dịch…</p>,
});

export default function TranslationPage() {
  const { p, speak, player, touchNow, sync } = useStudy();
  return (
    <Translation
      progress={p.translation ?? {}}
      speak={speak}
      stop={player.stop}
      pass={(id) => {
        touchNow();
        sync.change({
          type: "translation",
          id,
          date: dateKey(new Date()),
        });
      }}
    />
  );
}
