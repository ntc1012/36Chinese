import { useState } from "react";
import { ArrowRight, Check, Target, Settings2 } from "lucide-react";
import type { StudyPlan } from "./account";
import { useStudy } from "./study-shell";
import { bands } from "./vocab.mjs";

const goals = {
  hsk: ["Thi HSK", "Học từ theo cấp", 3],
  speak: ["Giao tiếp", "Luyện nói", 13],
  read: ["Đọc hiểu", "Đọc theo cấp", 14],
  write: ["Viết chữ Hán", "Luyện từng nét", 6],
} as const;

export function PlanCard() {
  const { p, s, sync, user, go } = useStudy();
  const [editing, edit] = useState(false);
  const plan = p.plan;
  if (!editing && plan === undefined && user && sync.status !== "ok")
    return null;
  if (editing || plan === undefined)
    return <Setup initial={plan} close={() => edit(false)} />;
  if (!plan)
    return (
      <button className="betaEdit" onClick={() => edit(true)}>
        <Target size={17} />
        Thiết lập mục tiêu học
      </button>
    );
  const goal = goals[plan.goal] ?? goals.hsk;
  const duration = s.today.duration;
  return (
    <section className="studyPlan">
      <div className="row">
        <strong>
          <Target size={18} /> {goal[0]} ·{" "}
          {plan.band ? "HSK " + plan.band : "Nhập môn"}
        </strong>
        <button onClick={() => edit(true)}>
          <Settings2 size={16} />
          Đổi mục tiêu
        </button>
      </div>
      <progress
        aria-label="Mục tiêu hằng ngày"
        value={Math.min(duration, plan.minutes)}
        max={plan.minutes}
      />
      <div className="row">
        <span>
          {duration}/{plan.minutes} phút{" "}
          {duration >= plan.minutes ? "· Đã đạt mục tiêu!" : "hôm nay"}
        </span>
        <button
          className="planLink"
          onClick={() => go(!plan.band && plan.goal === "speak" ? 2 : goal[2])}
        >
          {!plan.band && plan.goal === "speak" ? "Bắt đầu Pinyin" : goal[1]}
          <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}

function Setup({
  initial,
  close,
}: {
  initial?: StudyPlan | null;
  close: () => void;
}) {
  const { sync, user } = useStudy();
  const [step, setStep] = useState(1);
  const [band, select] = useState(initial?.band ?? "");
  const [goal, pick] = useState<StudyPlan["goal"]>(initial?.goal ?? "speak");
  const [minutes, setMinutes] = useState(initial?.minutes ?? 10);
  return (
    <section className="studyPlan setupPlan" aria-label="Thiết lập việc học">
      <div className="row">
        <strong>
          <Target size={18} />{" "}
          {initial ? "Kế hoạch học" : "Chào bạn đến với 36Chinese"}
        </strong>
        <span>{step}/2</span>
      </div>
      {step === 1 ? (
        <>
          <h2>Bạn đang ở trình độ nào?</h2>
          <p>
            Chọn mức gần nhất. Bạn có thể đổi bất cứ lúc nào trên trang Hôm nay.
          </p>
          <div className="planOptions">
            {["", ...bands].map((b) => (
              <button
                key={b}
                aria-pressed={band === b}
                onClick={() => select(b)}
              >
                {b ? "HSK " + b : "Mới bắt đầu"}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2>Bạn muốn tập trung vào đâu?</h2>
          <div className="planOptions">
            {(Object.keys(goals) as StudyPlan["goal"][]).map((g) => (
              <button key={g} aria-pressed={goal === g} onClick={() => pick(g)}>
                {goals[g][0]}
              </button>
            ))}
          </div>
          <b>Thời gian mỗi ngày</b>
          <div className="planOptions">
            {[5, 10, 15, 30].map((n) => (
              <button
                key={n}
                aria-pressed={minutes === n}
                onClick={() => setMinutes(n)}
              >
                {n} phút
              </button>
            ))}
          </div>
          <small>
            {user
              ? "Kế hoạch được đồng bộ cùng tiến độ."
              : "Kế hoạch khách chỉ lưu trên trình duyệt này."}{" "}
            Thời gian được tính khi bạn hoạt động trong ứng dụng.
          </small>
        </>
      )}
      <div className="row">
        <button
          onClick={() => {
            if (step === 2) return setStep(1);
            if (initial === undefined)
              sync.change({ type: "plan", plan: null });
            close();
          }}
        >
          {step === 2 ? "Quay lại" : initial === undefined ? "Để sau" : "Hủy"}
        </button>
        <button
          className="primary"
          onClick={() => {
            if (step === 1) return setStep(2);
            sync.change({ type: "plan", plan: { band, goal, minutes } });
            close();
          }}
        >
          {step === 1 ? (
            <>
              Tiếp theo <ArrowRight size={16} />
            </>
          ) : (
            <>
              Lưu kế hoạch <Check size={16} />
            </>
          )}
        </button>
      </div>
    </section>
  );
}
