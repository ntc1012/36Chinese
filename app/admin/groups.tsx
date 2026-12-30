import { useEffect, useRef, useState } from "react";
import { Copy, Users, Plus } from "lucide-react";
import { cohort } from "../cohort";
import { stamp } from "./portal";

type Group = {
  code: string;
  label: string;
  capacity: number;
  members: number;
  completed: number;
  ratings: number;
  score: number | null;
  responded: number;
  expires_at: string;
  closed: boolean;
};

export function Groups({ revision }: { revision: number }) {
  const [rows, show] = useState<Group[]>([]);
  const [label, name] = useState(""),
    [capacity, limit] = useState(20);
  const [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [notice, say] = useState("");
  const [manual, link] = useState("");
  const seq = useRef(0);
  async function run(action: "create" | "groups" | "close", args = {}) {
    const id = ++seq.current;
    warn("");
    wait(true);
    if (action !== "groups") {
      say("");
      link("");
    }
    try {
      const list = await cohort<Group[]>(action, args);
      if (id !== seq.current) return;
      show(list);
      if (action === "create") {
        name("");
        say(
          "Đã tạo liên kết mời. Sao chép và chia sẻ riêng với người thử nghiệm.",
        );
      }
      if (action === "close")
        say("Đã ngừng nhận thành viên mới qua liên kết này.");
    } catch {
      if (id === seq.current)
        warn(
          "Không xác nhận được kết quả. Làm mới danh sách trước khi thử lại.",
        );
    } finally {
      if (id === seq.current) wait(false);
    }
  }
  useEffect(() => {
    void run("groups");
  }, [revision]);
  async function copy(g: Group) {
    const url = location.origin + "/#beta=" + g.code;
    link("");
    try {
      await navigator.clipboard.writeText(url);
      say("Đã sao chép liên kết · " + g.label);
    } catch {
      link(url);
      say("Chọn và sao chép liên kết bên dưới.");
    }
  }
  return (
    <>
      <section className="opsPanel">
        <div className="opsPanelHead">
          <h2>
            <Users size={18} /> Nhóm Closed Beta
          </h2>
        </div>
        <p>
          Chế độ khách và đăng nhập thông thường vẫn mở. Người có liên kết có
          thể tham gia bằng Google trong 14 ngày hoặc đến khi nhóm đủ chỗ. Mỗi
          tài khoản tham gia một nhóm.
        </p>
        <form
          className="groupCreate"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && label.trim())
              void run("create", { label: label.trim(), capacity });
          }}
        >
          <label>
            Tên nhóm
            <input
              maxLength={60}
              required
              placeholder="Nhóm HSK 1"
              value={label}
              onChange={(e) => name(e.target.value)}
            />
          </label>
          <label>
            Số chỗ
            <input
              required
              min={1}
              max={100}
              type="number"
              value={capacity || ""}
              onChange={(e) => limit(Number(e.target.value))}
            />
          </label>
          <button
            className="opsBtn"
            disabled={busy || !label.trim() || !capacity}
          >
            <Plus size={17} />
            Tạo liên kết
          </button>
        </form>
        {notice && (
          <p className="opsNotice" aria-live="polite">
            {notice}
          </p>
        )}
        {manual && (
          <input
            className="groupUrl"
            aria-label="Liên kết mời"
            readOnly
            onFocus={(e) => e.target.select()}
            value={manual}
          />
        )}
        {error && (
          <p role="alert" className="opsAlert">
            {error}
          </p>
        )}
        {!busy && !error && !rows.length && (
          <p>
            Chưa có nhóm thử nghiệm. Đặt tên và chọn số chỗ để tạo liên kết đầu
            tiên.
          </p>
        )}
      </section>
      {rows.map((g) => (
        <section className="opsPanel" key={g.code}>
          <div className="opsPanelHead">
            <div>
              <h2 style={{ overflowWrap: "anywhere" }}>{g.label}</h2>
              <small>
                {g.closed
                  ? "Đã đóng"
                  : g.members >= g.capacity
                    ? "Đủ chỗ"
                    : "Nhận thành viên đến " + stamp(g.expires_at)}
              </small>
            </div>
            {!g.closed && (
              <div>
                <button
                  disabled={busy || g.members >= g.capacity}
                  onClick={() => copy(g)}
                >
                  <Copy size={16} />
                  Sao chép lời mời
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Đóng liên kết này? Các thành viên hiện tại vẫn ở trong nhóm.",
                      )
                    )
                      void run("close", { code: g.code });
                  }}
                >
                  Đóng liên kết
                </button>
              </div>
            )}
          </div>
          <div className="opsStrip metrics">
            <div>
              <span>Thành viên</span>
              <b>
                {g.members}/{g.capacity}
              </b>
            </div>
            <div>
              <span>Đã học trọn bài</span>
              <b>{g.completed}</b>
            </div>
            <div>
              <span>Đã gửi phản hồi</span>
              <b>{g.responded}</b>
            </div>
            <div>
              <span>Độ dễ sử dụng</span>
              <b>{g.score === null ? "—" : g.score + "/5"}</b>
              <small>{g.ratings} lượt đánh giá</small>
            </div>
          </div>
          <p>
            Tính trên thành viên hiện tại từ khi tham gia. Bài hoàn tất là lượt
            Flashcard hoặc Học 4 bước có ít nhất hai từ. Phản hồi bao gồm cả báo
            lỗi.
          </p>
        </section>
      ))}
    </>
  );
}
