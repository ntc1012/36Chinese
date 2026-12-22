"use client";
import { lessons } from "../data";
import { useStudy } from "../study-shell";

export default function LessonsPage() {
  const { p, start } = useStudy();
  const count = (rows: string[][]) => rows.filter((w) => p.cards[w[0]]).length;
  return (
    <div className="grid">
      {lessons.map((l, i) => (
        <button key={l.title} onClick={() => start(l.title, l.rows)}>
          <span lang="zh">{l.sub}</span>
          <strong>
            0{i + 1} · {l.title}
          </strong>
          <small>
            Đã học {count(l.rows)}/{l.rows.length} từ
          </small>
          <progress value={count(l.rows)} max={l.rows.length} />
        </button>
      ))}
    </div>
  );
}
