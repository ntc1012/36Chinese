"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { FlaskConical, Check, Star } from "lucide-react";
import { supabase, googleLogin } from "./account";
import { useStudy } from "./study-shell";
import { useFeedback } from "./beta";
import "./cohort.css";

type Member = {
  label?: string;
  completed?: boolean;
  rating?: number;
  unavailable?: boolean;
};
type Action =
  "me" | "join" | "leave" | "rate" | "complete" | "create" | "close" | "groups";
export async function cohort<T>(
  action: Action,
  args: Record<string, unknown> = {},
) {
  const client = supabase();
  if (!client) throw new Error();
  const { data, error } = await client
    .rpc("beta_cohort", { action, args })
    .abortSignal(AbortSignal.timeout(12000));
  if (error || !data) throw new Error();
  return data as T;
}
const inviteKey = "36.invite";
type State = {
  banner: React.ReactNode;
  member: Member;
  busy: boolean;
  error: string;
  send: (a: Action, args?: Record<string, unknown>) => void;
};
const Context = createContext<State | null>(null);

export function BetaGroup({ children }: { children: React.ReactNode }) {
  const { user } = useStudy();
  const [code, setCode] = useState("");
  const [member, set] = useState<Member>({});
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [ready, done] = useState(!user);
  const seq = useRef(0);
  function dismiss() {
    setCode("");
    warn("");
    try {
      sessionStorage.removeItem(inviteKey);
    } catch {}
  }
  async function send(action: Action, args = {}) {
    const n = ++seq.current;
    wait(true);
    warn("");
    try {
      const next = await cohort<Member>(action, args);
      if (n !== seq.current) return;
      if (next.unavailable) {
        warn(
          "Lời mời không hợp lệ, đã hết hạn hoặc hết chỗ. Bạn vẫn có thể học bình thường.",
        );
        return;
      }
      set(next);
      done(true);
      if (next.label || action === "leave") dismiss();
    } catch {
      if (n === seq.current)
        warn("Chưa kết nối được nhóm thử nghiệm. Hãy thử lại.");
    } finally {
      if (n === seq.current) wait(false);
    }
  }
  useEffect(() => {
    function read() {
      let token = location.hash.match(
        /^#beta=([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i,
      )?.[1];
      try {
        if (token) {
          sessionStorage.setItem(inviteKey, token);
          history.replaceState(
            history.state,
            "",
            location.pathname + location.search,
          );
        } else token = sessionStorage.getItem(inviteKey) ?? "";
      } catch {}
      setCode(token || "");
    }
    read();
    window.addEventListener("hashchange", read);
    if (user) void send("me");
    return () => {
      seq.current++;
      window.removeEventListener("hashchange", read);
    };
  }, [user?.id]);
  async function login() {
    wait(true);
    warn("");
    try {
      sessionStorage.setItem(inviteKey, code);
      await googleLogin();
    } catch {
      warn("Chưa mở được Google. Hãy cho phép lưu dữ liệu trang rồi thử lại.");
      wait(false);
    }
  }
  const banner =
    code && !member.label ? (
      <section className="trialBox">
        <strong>
          <FlaskConical size={18} />
          Bạn được mời thử 36Chinese
        </strong>
        <p>
          Thử một bài học, đánh giá trải nghiệm và góp ý. Tham gia là tùy chọn.
          Nhóm ghi nhận tài khoản, thời điểm tham gia, thời điểm hoàn tất bài
          đầu tiên và điểm bạn chọn. Quản trị viên xem số liệu tổng hợp.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="trialActions">
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              !user ? login() : !ready ? send("me") : send("join", { code })
            }
          >
            {busy
              ? "Đang kết nối…"
              : !user
                ? "Đăng nhập Google"
                : !ready
                  ? "Thử lại"
                  : "Tham gia Closed Beta"}
          </button>
          <button onClick={dismiss} disabled={busy}>
            {user ? "Bỏ qua" : "Học với tư cách khách"}
          </button>
        </div>
      </section>
    ) : null;
  return (
    <Context.Provider value={{ member, busy, error, send, banner }}>
      {children}
    </Context.Provider>
  );
}

export function TrialCard() {
  const { member, banner, busy, error, send } = useContext(Context);
  const open = useFeedback();
  if (!member.label) return banner;
  return (
    <details className="trialBox">
      <summary>
        Closed Beta · {member.label} ·{" "}
        {member.rating
          ? "Đã đánh giá"
          : member.completed
            ? "Đánh giá bài học"
            : "Thử một bài học"}
      </summary>
      <p>
        Hoàn thành một lượt Flashcard hoặc Học 4 bước với ít nhất hai từ, sau đó
        cho biết bạn thấy việc học có dễ sử dụng không.
      </p>
      {member.completed && <Rating />}
      {!member.completed && error && <p role="alert">{error}</p>}
      <div className="trialActions">
        <button
          onClick={() => open({ category: "idea", subject: "Closed Beta" })}
        >
          Góp ý cho nhóm
        </button>
        <button
          disabled={busy}
          onClick={() => {
            if (
              confirm(
                "Rời nhóm và xóa điểm đánh giá? Tiến độ học và phản hồi đã gửi vẫn được giữ.",
              )
            )
              send("leave");
          }}
        >
          Rời nhóm
        </button>
      </div>
    </details>
  );
}

function Rating() {
  const { member, busy, error, send } = useContext(Context);
  return (
    <div className="trialRate">
      <b>Học trên 36Chinese có dễ không?</b>
      <div>
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            disabled={busy}
            aria-pressed={member.rating === rating}
            aria-label={rating + " trên 5"}
            onClick={() => send("rate", { rating })}
          >
            <Star size={15} />
            {rating}
          </button>
        ))}
      </div>
      <small>
        {member.rating
          ? "Đã gửi " + member.rating + "/5 · Chọn lại để thay đổi"
          : "1 rất khó · 5 rất dễ · Chọn để gửi"}
      </small>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function LessonSurvey({ size }: { size: number }) {
  const { member, send, busy, error } = useContext(Context);
  const open = useFeedback();
  const tried = useRef(false);
  useEffect(() => {
    if (member.label && !member.completed && size >= 2 && !tried.current) {
      tried.current = true;
      send("complete");
    }
  }, [member.label, member.completed, size, send]);
  if (!member.label || size < 2) return null;
  return (
    <div className="trialBox">
      {member.completed ? (
        member.rating ? (
          <strong>
            <Check size={18} />
            Đã nhận đánh giá {member.rating}/5
          </strong>
        ) : (
          <Rating />
        )
      ) : error ? (
        <button disabled={busy} onClick={() => send("complete")}>
          Thử lưu mốc hoàn thành Beta
        </button>
      ) : (
        <small>Đang cập nhật nhóm thử nghiệm…</small>
      )}
      <button
        onClick={() =>
          open({ category: "idea", subject: "Closed Beta · Sau bài học" })
        }
      >
        Góp ý sau bài học
      </button>
    </div>
  );
}
