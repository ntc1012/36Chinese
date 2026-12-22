"use client";
import dynamic from "next/dynamic";
import { dateKey } from "../stats.mjs";
import { useStudy } from "../study-shell";

const Writing = dynamic(() => import("../writing-panel"), {
  ssr: false,
  loading: () => <p>Đang mở vở luyện viết…</p>,
});

export default function WritingPage() {
  const { go, catalog, p, seed, sync, speak } = useStudy();
  return (
    <Writing
      go={go}
      catalog={catalog}
      saved={p.saved}
      best={p.writing ?? {}}
      seed={seed}
      finish={(char, errors) =>
        sync.change({
          type: "writing",
          date: dateKey(new Date()),
          char,
          errors,
        })
      }
      speak={speak}
    />
  );
}
