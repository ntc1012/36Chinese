"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { CatalogGate, useStudy } from "../study-shell";

const Reading = dynamic(() => import("../reading-panel"), {
  ssr: false,
  loading: () => <p>Đang mở bài đọc…</p>,
});

export default function ReadingPage() {
  const { base, p, sync, touchNow } = useStudy();
  return (
    <CatalogGate>
      <Reading
        band={p.plan?.band}
        byId={base.byId}
        decks={p.decks ?? {}}
        progress={p.reading ?? {}}
        change={sync.change}
        pass={(id) => {
          touchNow();
          sync.change({ type: "reading", id, date: dateKey(new Date()) });
        }}
      />
    </CatalogGate>
  );
}
