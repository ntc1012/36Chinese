"use client";
import { ArrowRight, Layers } from "lucide-react";
import { ListenList } from "../listen";
import { useStudy } from "../study-shell";

export default function ReviewPage() {
  const { catalogReady, retryCatalog, issue, due, go, start, renderRows } =
    useStudy();

  if (issue)
    return (
      <div className="empty">
        Chưa tải được danh sách ôn tập.{" "}
        <button onClick={retryCatalog}>Thử lại</button>
      </div>
    );
  if (!catalogReady) {
    return <div className="empty">Đang tải kho từ…</div>;
  }

  return (
    <>
      <div className="tools">
        {due.length > 0 && (
          <>
            {due.length > 10 && (
              <button onClick={() => start("Ôn nhanh", due.slice(0, 10))}>
                Ôn nhanh 10 từ
              </button>
            )}
            <button className="primary" onClick={() => start("Ôn tập", due)}>
              <Layers size={18} />
              Học {due.length} từ
            </button>
          </>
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
