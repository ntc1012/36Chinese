"use client";
import dynamic from "next/dynamic";
import { CatalogGate, useStudy } from "../study-shell";

const Decks = dynamic(() => import("../deck-panel"), {
  ssr: false,
  loading: () => <p>Đang mở bộ từ…</p>,
});

export default function DecksPage() {
  const { catalog, p, sync, start, speak, notify } = useStudy();
  return (
    <CatalogGate>
      <Decks
        index={catalog}
        p={p}
        change={sync.change}
        start={start}
        speak={speak}
        notify={notify}
      />
    </CatalogGate>
  );
}
