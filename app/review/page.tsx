"use client";
import { ArrowRight, Layers } from "lucide-react";
import { ListenList } from "../listen";
import { useStudy } from "../study-shell";

export default function ReviewPage() {
  const { catalogReady, issue, due, go, start, renderRows } = useStudy();

  if (!catalogReady && !issue) {
    return <div className="empty">Đang tải kho từ…</div>;
  }

  return (
    <>
      <div className="tools">
        {due.length > 0 && (
          <button className="primary" onClick={() => start("Ôn tập", due)}>
            <Layers size={18} />
            Học {due.length} từ
          </button>
        )}
      </div>
      <ListenList rows={due} title="Ôn tập" />
      <section>
        {due.length === 0 ? (
          <div className="empty">
            Chưa có từ đến hạn. Từ chưa nhớ sẽ trở lại sau 10 phút.
            <button onClick={() => go(1)}>
              Mở bài học <ArrowRight size={17} />
            </button>
          </div>
        ) : (
          renderRows(due)
        )}
      </section>
    </>
  );
}
