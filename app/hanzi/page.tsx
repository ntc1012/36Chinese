"use client";
import dynamic from "next/dynamic";
import { useStudy } from "../study-shell";

const Hanzi = dynamic(() => import("../hanzi"), {
  ssr: false,
  loading: () => <p>Đang mở bảng bộ thủ…</p>,
});

export default function HanziPage() {
  const { seed, go, p, catalog, speak, start } = useStudy();
  return (
    <Hanzi
      key={seed}
      seed={seed}
      go={go}
      best={p.writing ?? {}}
      words={catalog.all}
      speak={speak}
      start={start}
    />
  );
}
