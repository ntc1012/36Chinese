import { ListenList } from "./listen";
import { useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Search,
  BookOpen,
} from "lucide-react";
import { bands, keyOf, searchWords, indexWords } from "./vocab.mjs";
import { words } from "./data";
import type { Progress } from "./account";
type Props = {
  index: ReturnType<typeof indexWords>;
  p: Progress;
  start: (name: string, rows: string[][]) => void;
  renderRows: (rows: string[][]) => React.ReactNode;
};
const format = (n: number) => n.toLocaleString("vi-VN");
const size = 24;
const levelName = (id: string) =>
  id === "all" ? "Tất cả" : id === "intro" ? "Nhập môn" : "HSK " + id;
export function Library({ index, p, start, renderRows }: Props) {
  const [band, select] = useState("all"),
    [status, filter] = useState("all"),
    [query, search] = useState(""),
    [offset, move] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const known = (row: string[]) => !!p.cards[keyOf(row)];
  const saved = new Set(p.saved);
  const options = ["all", ...bands, "intro"];
  const rows: string[][] =
    band === "all"
      ? index.all
      : band === "intro"
        ? words
        : index.groups.get(band);
  const total = rows.length;
  const studied = rows.filter(known).length;
  const scope =
    band === "all" && query.trim() ? Array.from(index.byId.values()) : rows;
  const results = searchWords(index, scope, query).filter((r: string[]) =>
    status === "new"
      ? !known(r)
      : status === "done"
        ? known(r)
        : status === "saved"
          ? saved.has(keyOf(r))
          : true,
  );
  const last = Math.max(0, Math.ceil(results.length / size) - 1);
  const page = Math.min(last, offset);
  const visible = results.slice(page * size, (page + 1) * size);
  const batch = results.filter((w: string[]) => !known(w)).slice(0, 10);
  const reset = () => {
    move(0);
    filter("all");
    search("");
    select("all");
  };
  const turn = (n: number) => {
    move(n);
    top.current?.scrollIntoView({ block: "start" });
  };
  return (
    <div className="library">
      <section className="summary">
        <div className="row">
          <strong>
            <BookOpen size={20} />{" "}
            {band === "intro"
              ? "Bài học nhập môn"
              : "HSK 3.0 · " + (band === "all" ? "Cấp 1–9" : levelName(band))}
          </strong>
          <span>
            {format(studied)} / {format(total)} đã học
          </span>
        </div>
        <progress max={total || 1} value={studied} />
        <div className="row">
          <small>{format(total - studied)} mục chưa học</small>
          <button
            className="primary"
            disabled={!batch.length}
            onClick={() => start(levelName(band) + " · Từ mới", batch)}
          >
            <Layers size={17} />
            {batch.length
              ? "Học " + batch.length + " từ mới"
              : "Hết từ mới trong bộ lọc"}
          </button>
        </div>
      </section>
      <div className="levels" role="group" aria-label="Cấp độ">
        {options.map((id) => (
          <button
            key={id}
            aria-pressed={id === band}
            onClick={() => {
              select(id);
              move(0);
            }}
          >
            {levelName(id)}
          </button>
        ))}
      </div>
      <div className="tools" ref={top}>
        <label>
          <Search size={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              move(0);
              search(e.target.value);
            }}
            placeholder="Chữ Hán, Pinyin, nghĩa Việt"
            aria-label="Tìm từ vựng"
          />
        </label>
        <select
          value={status}
          aria-label="Trạng thái học"
          onChange={(e) => {
            move(0);
            filter(e.target.value);
          }}
        >
          <option value="all">Mọi trạng thái</option>
          <option value="new">Chưa học</option>
          <option value="done">Đã học</option>
          <option value="saved">Đã lưu</option>
        </select>
      </div>
      <ListenList
        rows={results}
        title={band === "all" ? "HSK" : levelName(band)}
      />
      <div className="row resultBar">
        <small aria-live="polite">{format(results.length)} kết quả</small>
        {visible.length > 0 && (
          <button
            onClick={() =>
              start(levelName(band) + " · Trang " + (page + 1), visible)
            }
          >
            Học trang này <ChevronRight size={16} />
          </button>
        )}
      </div>
      {visible.length ? (
        renderRows(visible)
      ) : (
        <div className="empty table">
          Không có mục phù hợp.<button onClick={reset}>Xóa bộ lọc</button>
        </div>
      )}
      {last > 0 && (
        <div className="pager">
          <button
            disabled={!page}
            aria-label="Trang trước"
            onClick={() => turn(page - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <select
            aria-label="Chọn trang"
            value={page}
            onChange={(e) => turn(Number(e.target.value))}
          >
            {Array.from({ length: last + 1 }, (_, i) => (
              <option key={i} value={i}>
                Trang {i + 1} / {last + 1}
              </option>
            ))}
          </select>
          <button
            disabled={page === last}
            aria-label="Trang sau"
            onClick={() => turn(page + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
      <small className="credit">
        Phân cấp theo GF 0025-2021, khác đề cương thi 2025. Nghĩa Việt tham khảo
        từ CVDICT.{" "}
        <a href="/hsk-sources.txt" target="_blank" rel="noreferrer">
          Nguồn và giấy phép
        </a>
        {" · "}
        <a href="/example-sources.txt" target="_blank" rel="noreferrer">
          Ví dụ từ Tatoeba
        </a>
      </small>
    </div>
  );
}
