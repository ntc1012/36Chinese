import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Flag, MessageSquarePlus, X } from "lucide-react";
import { supabase } from "./account";
import { ROUTES } from "./routes.mjs";
import "./beta.css";

import { version, diagnosticKey } from "./diagnostics";
const email = "ntc10122003@gmail.com";
export const categories = {
  idea: "Góp ý tính năng",
  bug: "Lỗi ứng dụng",
  word: "Chữ Hán hoặc Pinyin",
  translation: "Nghĩa hoặc bản dịch",
  audio: "Âm thanh hoặc phát âm",
};
type Category = keyof typeof categories;
type Request = { category: Category; subject: string };
type Open = (value: Request | "info") => void;
const OpenContext = createContext<Open>(() => {});

export function useFeedback() {
  return useContext(OpenContext);
}
export function BetaProvider({
  account,
  page,
  children,
}: {
  account?: string;
  page: number;
  children: React.ReactNode;
}) {
  const [request, open] = useState<Request | "info" | null>(null);
  return (
    <OpenContext.Provider value={open}>
      {children}
      {request && (
        <BetaDialog
          account={account}
          request={request}
          page={page}
          close={() => open(null)}
        />
      )}
    </OpenContext.Provider>
  );
}
export function BetaTools() {
  const open = useContext(OpenContext);
  return (
    <div className="betaTools">
      <button
        onClick={() => open("info")}
        aria-label={"Beta " + version + " · Quyền riêng tư và cập nhật"}
      >
        Beta · {version}
      </button>
      <button onClick={() => open({ category: "bug", subject: "" })}>
        <Flag size={15} />
        Báo lỗi
      </button>
      <button onClick={() => open({ category: "idea", subject: "" })}>
        <MessageSquarePlus size={16} />
        Góp ý
      </button>
    </div>
  );
}
export function ReportWord({ word }: { word: string[] }) {
  const open = useContext(OpenContext);
  return (
    <button
      className="betaFlag"
      title="Báo lỗi từ này"
      aria-label={"Báo lỗi từ " + word[0]}
      onClick={() =>
        open({
          category: "word",
          subject: word.slice(0, 3).join(" · ").slice(0, 200),
        })
      }
    >
      <Flag size={14} />
    </button>
  );
}

function Privacy() {
  const [disabled, toggle] = useState(() => {
    try {
      return localStorage.getItem(diagnosticKey) === "1";
    } catch {
      return true;
    }
  });
  const [failed, fail] = useState(false);
  return (
    <>
      <h3>Quyền riêng tư</h3>
      <p>
        Chỉ khi bạn chọn tham gia Closed Beta, ứng dụng mới liên kết tài khoản
        với nhóm và ghi nhận thời điểm tham gia, lần hoàn thành bài đầu tiên và
        điểm đánh giá tự nguyện. Quản trị viên xem thống kê nhóm, bao gồm số
        thành viên gửi phản hồi. Rời nhóm ở trang Tổng quan sẽ xóa tư cách thành
        viên và điểm đánh giá, giữ lại tiến độ và các phản hồi đã gửi.
      </p>
      <p>
        Để theo dõi lỗi khi bạn đăng nhập, ứng dụng gửi loại lỗi, màn hình,
        phiên bản, thời gian và mã tài khoản đến Supabase. Báo cáo tổng hợp
        không hiển thị danh tính. Dữ liệu lỗi quá 30 ngày được dọn khi quản trị
        viên tải thống kê.
      </p>
      <label style={{ display: "flex", fontSize: 14 }}>
        <input
          type="checkbox"
          style={{ width: 18 }}
          checked={disabled}
          onChange={(e) => {
            try {
              localStorage.setItem(diagnosticKey, e.target.checked ? "1" : "0");
              toggle(e.target.checked);
              fail(false);
            } catch {
              fail(true);
            }
          }}
        />
        Tắt gửi lỗi tự động trên thiết bị này
      </label>
      {failed && (
        <p role="alert">Không thể lưu lựa chọn trên trình duyệt này.</p>
      )}
      <p>
        Ở chế độ khách, kế hoạch và tiến độ được lưu trong trình duyệt. Xóa dữ
        liệu trang sẽ xóa bản lưu trên thiết bị. Khi đăng nhập Google, Supabase
        quản lý tài khoản và đồng bộ tiến độ, bộ từ, kế hoạch và ví game. Thiết
        bị có thể giữ bản lưu và các thay đổi chờ đồng bộ.
      </p>
      <p>
        Luyện nói sử dụng micro khi bạn cho phép. Bản ghi được xử lý trong trình
        duyệt. Khi nghe, ứng dụng có thể tải âm thanh từ GitHub hoặc dùng dịch
        vụ đọc của thiết bị.
      </p>
      <p>
        Phản hồi trong ứng dụng được lưu trên Supabase kèm mã tài khoản, thời
        gian, phiên bản, tên trang và các trường bạn gửi. Nhóm vận hành dùng dữ
        liệu này để xử lý lỗi và cải thiện bài học. Không tự đính kèm ảnh, ghi
        âm hay lịch sử học.
      </p>
      <p>
        Liên hệ <a href={"mailto:" + email}>{email}</a> để yêu cầu xem hoặc xóa
        dữ liệu. Khi tài khoản được xóa, phản hồi liên kết cũng được xóa.
      </p>
    </>
  );
}

function BetaDialog({
  account,
  request,
  page,
  close,
}: {
  account?: string;
  request: Request | "info";
  page: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [category, choose] = useState<Category>(
    request === "info" ? "idea" : request.category,
  );
  const [subject, edit] = useState(request === "info" ? "" : request.subject);
  const [message, type] = useState("");
  const [busy, wait] = useState(false),
    [done, finish] = useState(false),
    [error, warn] = useState("");
  const [route] = useState(ROUTES[page]);
  const valid = message.trim().length >= 5;
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  async function send() {
    if (!valid || busy) return;
    const client = supabase();
    if (!account || !client) {
      warn("Chưa kết nối được tài khoản. Hãy đăng nhập và thử lại.");
      return;
    }
    wait(true);
    warn("");
    try {
      const { error } = await client
        .from("beta_feedback")
        .insert({
          category,
          subject: subject.trim(),
          message: message.trim(),
          page: route.path,
          version,
        })
        .abortSignal(AbortSignal.timeout(15000));
      if (error) {
        warn(
          error.code === "23505"
            ? "Bạn vừa gửi phản hồi. Vui lòng đợi 30 giây rồi thử lại."
            : "Chưa gửi được. Hãy kiểm tra kết nối và đăng nhập rồi thử lại.",
        );
        return;
      }
      finish(true);
    } catch {
      warn("Chưa xác nhận được kết quả. Kiểm tra mạng và thử lại sau.");
    } finally {
      wait(false);
    }
  }
  const mail =
    "mailto:" +
    email +
    "?subject=" +
    encodeURIComponent("36Chinese " + version + " · " + categories[category]) +
    "&body=" +
    encodeURIComponent([route.label, subject, message].join("\n"));
  return (
    <dialog
      ref={ref}
      aria-labelledby="betaTitle"
      className="betaDialog"
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <h2 id="betaTitle">
          {request === "info"
            ? "36Chinese · Beta " + version
            : done
              ? "Đã gửi phản hồi"
              : category === "idea"
                ? "Gửi góp ý"
                : "Báo lỗi"}
        </h2>
        <button disabled={busy} aria-label="Đóng" onClick={close}>
          <X size={19} />
        </button>
      </div>
      {request === "info" ? (
        <>
          <h3>Cập nhật {version}</h3>
          <p>
            Chế độ khách vẫn mở. Thành viên Closed Beta có thể đánh giá sau bài
            học và rời nhóm từ trang Tổng quan.
          </p>
          <p>
            B02 · Bảng quản trị phản hồi, thống kê và theo dõi lỗi. Bạn có thể
            tắt gửi lỗi tự động trong mục Quyền riêng tư.
          </p>
          <p>
            B01.5 · Tìm kiếm toàn ứng dụng, tiếp tục bài dở và chuyển từ bài học
            sang game hoặc nghe chép.
          </p>
          <p>
            B01 · Thiết lập trình độ, theo dõi mục tiêu mỗi ngày và gửi góp ý
            ngay từ bài học.
          </p>
          <p>
            G04 · Hai chế độ game đã hỗ trợ kho HSK, bộ từ cá nhân và luyện
            nghe.
          </p>
          <Privacy />
        </>
      ) : done ? (
        <>
          <p>Cảm ơn bạn đã giúp cải thiện 36Chinese.</p>
          <button className="primary" onClick={close}>
            Quay lại học
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (account) void send();
          }}
        >
          <small>
            {route.label} · Beta {version}
          </small>
          <label>
            Loại phản hồi
            <select
              disabled={busy}
              value={category}
              onChange={(e) => choose(e.target.value as Category)}
            >
              {Object.entries(categories).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Từ hoặc bài liên quan (tùy chọn)
            <input
              disabled={busy}
              maxLength={200}
              value={subject}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <label>
            Nội dung · {message.length}/1500
            <textarea
              disabled={busy}
              required
              minLength={5}
              maxLength={1500}
              rows={4}
              value={message}
              onChange={(e) => type(e.target.value)}
              placeholder={
                category === "idea"
                  ? "Bạn muốn cải thiện điều gì? Tối thiểu 5 ký tự."
                  : "Bạn gặp lỗi gì? Hãy mô tả cách tái hiện hoặc đề xuất cách sửa. Tối thiểu 5 ký tự."
              }
            />
          </label>
          <small>
            Tránh gửi thông tin nhạy cảm.{" "}
            {account
              ? "Phản hồi được gửi kèm mã tài khoản."
              : "Đăng nhập để gửi trong app hoặc mở bản nháp và tự gửi từ email của bạn."}
          </small>
          <details>
            <summary>Quyền riêng tư</summary>
            <Privacy />
          </details>
          {error && <p role="alert">{error}</p>}
          {account ? (
            <button className="primary" disabled={!valid || busy}>
              {busy ? "Đang gửi…" : "Gửi phản hồi"}
            </button>
          ) : (
            <>
              <a
                className="betaMail"
                aria-disabled={!valid}
                href={valid ? mail : undefined}
              >
                Mở bản nháp email
              </a>
              <small>
                Nếu thiết bị chưa cài ứng dụng email, gửi đến {email}.
              </small>
            </>
          )}
        </form>
      )}
    </dialog>
  );
}
