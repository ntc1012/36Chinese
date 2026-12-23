import { dictationModes } from "./stats.mjs";
import { useEffect, useState, useRef } from "react";
import {
  Moon,
  Sun,
  Check,
  ArrowRight,
  BookOpen,
  AudioLines,
  PenLine,
  Flame,
  Star,
} from "lucide-react";
import { targets, dateKey, stats } from "./stats.mjs";
import type { Progress, useProgress } from "./account";
import "./dashboard.css";

export function useStudyMinutes(
  change: ReturnType<typeof useProgress>["change"],
) {
  const send = useRef(change);
  send.current = change;
  useEffect(() => {
    let last = 0,
      elapsed = 0,
      previous = Date.now();
    function action() {
      last = Date.now();
    }
    function tick() {
      const now = Date.now();
      if (
        !document.hidden &&
        document.hasFocus() &&
        now - last < 60000 &&
        now - previous < 10000
      )
        elapsed += now - previous;
      previous = now;
      if (elapsed >= 60000) {
        elapsed -= 60000;
        send.current({
          type: "minute",
          slot: Math.floor(now / 60000),
          date: dateKey(new Date(now)),
        });
      }
    }
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((e) => window.addEventListener(e, action, true));
    const timer = setInterval(tick, 3000);
    return () => {
      clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, action, true));
    };
  }, []);
}
export function Theme() {
  const [dark, set] = useState(false);
  useEffect(() => set(document.documentElement.dataset.theme === "dark"), []);
  const name = dark ? "Chế độ sáng" : "Chế độ tối";
  return (
    <button
      className="themeSwitch"
      aria-label={name}
      title={name}
      onClick={() => {
        const value = dark ? "light" : "dark";
        document.documentElement.dataset.theme = value;
        set(!dark);
        try {
          localStorage.setItem("36.theme", value);
        } catch {}
      }}
    >
      {dark ? <Sun key="sun" size={20} /> : <Moon key="moon" size={20} />}
    </button>
  );
}
type Props = {
  s: ReturnType<typeof stats>;
  go: (n: number, word?: string) => void;
};
export function Missions({ s, go }: Props) {
  const t = s.today;
  return (
    <div className="dashPair">
      <div className="dashBox">
        <div className="dashLine">
          <h2>Nhiệm vụ hôm nay</h2>
          <b>{t.completed}/3</b>
        </div>
        {[BookOpen, PenLine, AudioLines].map((Icon, i) => {
          const n = t.counts[i],
            goal = targets[i],
            ok = n >= goal;
          return (
            <button
              className="quest"
              key={i}
              onClick={() => go([3, 6, 2][i], i === 2 ? "listen" : "")}
            >
              <span>{ok ? <Check size={18} /> : <Icon size={18} />}</span>
              <div>
                {
                  [
                    "Học hoặc ôn 6 từ",
                    "Viết 2 chữ khác nhau",
                    "Luyện thanh điệu hoặc chép chính tả",
                  ][i]
                }
                <progress max={goal} value={Math.min(n, goal)} />
              </div>
              <small>
                {Math.min(n, goal)}/{goal}
              </small>
            </button>
          );
        })}
        <div className="bonus" data-complete={t.completed === 3 || undefined}>
          <Star size={15} fill="currentColor" />
          {t.completed === 3
            ? "Đã nhận 50 XP thưởng"
            : "Hoàn thành cả 3 để nhận thêm 50 XP"}
        </div>
      </div>
      <Week s={s} go={go} />
    </div>
  );
}
function Week({ s, go, full }: Props & { full?: boolean }) {
  const [time, toggle] = useState(false);
  const values = s.week.map((d) => (time ? d.duration : d.points));
  return (
    <div className="dashBox">
      <div className="dashLine">
        <h2>7 ngày qua</h2>
        <div className="units">
          {["XP", "Phút"].map((u, i) => (
            <button
              key={u}
              aria-pressed={time === !!i}
              onClick={() => toggle(!!i)}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      <div className="bars">
        {s.week.map((d, i) => (
          <div key={d.date} title={d.date}>
            <small>{values[i]}</small>
            <i
              style={{
                height: Math.max(4, (85 * values[i]) / Math.max(1, ...values)),
              }}
            />
            {d.label}
          </div>
        ))}
      </div>
      <div className="dashLine">
        <b>
          {values.reduce((a, b) => a + b, 0)} {time ? "phút" : "XP"}
        </b>
        {!full && (
          <button onClick={() => go(7)}>
            Thống kê <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
export function Rank({ s }: Pick<Props, "s">) {
  return (
    <div className="rank">
      <div className="dashLine">
        <b>Cấp {s.level}</b>
        <span>{s.xp} XP</span>
      </div>
      <progress max={500} value={s.xp % 500} />
      <small>Còn {500 - (s.xp % 500)} XP để lên cấp</small>
    </div>
  );
}
export function Report({ s, p, go }: Props & { p: Progress }) {
  const ink = Object.values(p.writing || {});
  const totals = [
    [Object.keys(p.reading ?? {}).length, "Câu đọc hiểu đã làm đúng"],
    [Object.keys(p.shadow ?? {}).length, "Mẫu đã luyện nói"],
    [Object.keys(p.translation ?? {}).length, "Bài tập dịch đã làm đúng"],
    [
      Object.values(p.grammar ?? {}).filter((r) => r.score === 2).length,
      "Bài ngữ pháp đạt 2/2",
    ],
    [Object.keys(p.cards).length, "Từ đã học"],
    [ink.length, "Chữ đã viết"],
    [ink.filter((n) => !n).length, "Chữ viết không lỗi"],
    [s.active, "Ngày có XP"],
    [s.minutes, "Phút hoạt động"],
    [p.saved.length, "Từ đã lưu"],
  ];
  return (
    <>
      <div className="dashPair">
        <div className="dashBox">
          <h2>Thành tích cá nhân</h2>
          <Rank s={s} />
          <p>
            <Flame size={16} /> Chuỗi {s.streak} ngày · Hôm nay +
            {s.today.points} XP
          </p>
          <small>
            Phút hoạt động được tính khi cửa sổ học đang mở và có tương tác
            trong phút vừa qua.
          </small>
        </div>
        <Week s={s} go={go} full />
      </div>
      <div className="totals">
        {totals.map(([n, l]) => (
          <div key={l} className="dashBox">
            <strong>{n}</strong>
            {l}
          </div>
        ))}
      </div>
      <div className="dashBox">
        <h2>Điểm nghe tốt nhất</h2>
        {["single", "contrast", "words"].map((m, i) => (
          <p className="dashLine" key={m}>
            {["Thanh đơn", "Phân biệt thanh 2 và 3", "Thanh cuối"][i]}
            <b>
              {p.toneBest?.[m] === undefined
                ? "Chưa luyện"
                : p.toneBest[m] + "/10"}
            </b>
          </p>
        ))}
        <button onClick={() => go(2, "listen")}>
          Luyện thanh điệu <ArrowRight size={16} />
        </button>
      </div>
      <div className="dashBox dictStats">
        <h2>Điểm chép chính tả tốt nhất</h2>
        {Object.entries(dictationModes).map(([key, name]) => (
          <p className="dashLine" key={key}>
            {name}
            <b>
              {s.dictationBest[key] == null
                ? "Chưa luyện"
                : s.dictationBest[key] + "%"}
            </b>
          </p>
        ))}
        <button onClick={() => go(11)}>
          Chép chính tả <ArrowRight size={16} />
        </button>
      </div>
      <details className="dashBox">
        <summary>Cách tính XP và cấp độ</summary>
        <p>
          Mỗi 500 XP tăng một cấp. Mỗi từ được 5 XP lần đầu và 2 XP mỗi ngày ôn
          sau đó. Mỗi chữ viết xong được 5 XP, hoặc 10 XP nếu viết không lỗi.
          Lần đầu ghi được cao độ của mỗi mẫu nói được 5 XP. Mỗi câu đọc hiểu,
          dịch hoặc xếp câu đúng lần đầu được 5 XP theo từng dạng. Lần đầu đạt
          2/2 ở mỗi bài ngữ pháp được 25 XP. Hoàn thành mỗi dạng nghe thanh điệu
          hoặc chép chính tả được 20 XP mỗi ngày. Hoàn tất cả ba nhiệm vụ được
          thêm 50 XP.
        </p>
        <p>
          Mỗi từ, chữ hoặc dạng nghe chỉ tính một lần mỗi ngày. Luyện lại có thể
          cải thiện thành tích. Lịch ôn từ cũ được tính vào XP. Điểm viết và
          nghe theo ngày bắt đầu từ khi cập nhật.
        </p>
      </details>
    </>
  );
}
