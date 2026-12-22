"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Layers, Search } from "lucide-react";
import { ListenList } from "../listen";
import { useStudy } from "../study-shell";
import { searchWords } from "../vocab.mjs";

export default function SavedPage() {
  const { catalog, catalogReady, issue, p, go, start, renderRows } = useStudy();
  const [query, search] = useState("");
  const list = useMemo(
    () =>
      p.saved
        .map((id) => catalog.byId.get(id))
        .filter((w): w is string[] => Boolean(w)),
    [p.saved, catalog.byId],
  );
  const filtered = useMemo(
    () => searchWords(catalog, list, query),
    [catalog, list, query],
  );

  if (!catalogReady && !issue) {
    return <div className="empty">Đang tải kho từ…</div>;
  }

  return (
    <>
      <div className="tools">
        <label>
          <Search size={19} />
          <input
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Tìm chữ Hán, Pinyin, nghĩa Việt"
          />
        </label>
        {filtered.length > 0 && (
          <button
            className="primary"
            onClick={() => start("Sổ từ", filtered)}
          >
            <Layers size={18} />
            Học {filtered.length} từ
          </button>
        )}
      </div>
      <ListenList rows={filtered} title="Sổ từ" />
      <section>
        {filtered.length === 0 ? (
          <div className="empty">
            {!query
              ? "Bấm biểu tượng đánh dấu cạnh một từ để lưu vào đây."
              : "Không tìm thấy từ phù hợp."}
            <button onClick={() => go(1)}>
              Mở bài học <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          renderRows(filtered)
        )}
      </section>
    </>
  );
}
