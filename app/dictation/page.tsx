"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { CatalogGate, useStudy } from "../study-shell";

const Dictation = dynamic(() => import("../dictation-panel"), {
  ssr: false,
  loading: () => <p>Đang chuẩn bị bài nghe…</p>,
});

export default function DictationPage() {
  const { catalog, seed, practiceRows, s, touchNow, sync } = useStudy();
  return (
    <CatalogGate>
      <Dictation
        lesson={seed === "lesson" ? practiceRows : undefined}
        rows={catalog.all}
        best={s.dictationBest}
        finish={(mode, score) => {
          touchNow();
          sync.change({
            type: "dictation",
            mode,
            score,
            date: dateKey(new Date()),
          });
        }}
      />
    </CatalogGate>
  );
}
