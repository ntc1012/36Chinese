"use client";
import Pinyin from "../pinyin-panel";
import { dateKey } from "../stats.mjs";
import { useStudy } from "../study-shell";

export default function PinyinPage() {
  const { p, seed, sync } = useStudy();
  return (
    <Pinyin
      listen={seed === "listen"}
      best={p.toneBest ?? {}}
      onComplete={(mode, score) =>
        sync.change({
          type: "tone",
          date: dateKey(new Date()),
          mode,
          score,
        })
      }
    />
  );
}
