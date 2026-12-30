"use client";
import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    window.dispatchEvent(new Event("36-render-error"));
  }, [error]);
  return (
    <section className="empty">
      <h2>Đã xảy ra lỗi khi hiển thị trang</h2>
      <p>{error?.message || "Vui lòng thử tải lại hoặc quay về trang chủ."}</p>
      <div className="actions">
        <button className="primary" onClick={reset}>
          Thử lại
        </button>
        <button onClick={() => window.location.assign("/")}>
          Về tổng quan
        </button>
      </div>
    </section>
  );
}
