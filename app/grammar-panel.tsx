import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Search,
  CheckCircle2,
  Volume2,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { bands, normalize } from "./vocab.mjs";
import { shuffleChunks, gradeGrammar, sentence } from "./grammar.mjs";
import lessons from "./grammar.json";
import "./grammar.css";
type Lesson = (typeof lessons)[number];
type Props = {
  scores: Record<string, { score: number; date: string }>;
  speak: (s: string) => void;
  stop: () => void;
  finish: (id: string, score: number) => void;
};
export default function Grammar({ scores, speak, stop, finish }: Props) {
  const [band, setBand] = useState(""),
    [status, filter] = useState("all"),
    [q, search] = useState("");
  const [selected, select] = useState<Lesson>(),
    [queue, setQueue] = useState<Lesson[]>([]);
  const group = lessons.filter((l) => !band || l.level === band);
  const done = group.filter((l) => scores[l.id]?.score === 2).length;
  const query = normalize(q.replaceAll("…", ""));
  const visible = group.filter((l) => {
    const result = scores[l.id];
    if (
      (status === "new" && result) ||
      (status === "done" && result?.score !== 2) ||
      (status === "retry" && (!result || result.score === 2))
    )
      return false;
    return [
      l.title,
      l.focus.replaceAll("…", ""),
      l.pattern,
      l.rule,
      l.example,
      l.vi,
      l.pinyin,
      l.before + l.answer + l.after,
    ].some((t) => normalize(t).includes(query));
  });
  function open(l?: Lesson) {
    stop();
    select(l);
    window.scrollTo(0, 0);
  }
  function begin(l: Lesson) {
    setQueue(visible);
    open(l);
  }
  const next = selected && queue[queue.indexOf(selected) + 1];
  const suggested = visible.find((l) => scores[l.id]?.score !== 2);
  if (selected)
    return (
      <Article
        key={selected.id}
        item={selected}
        back={() => open()}
        next={next ? () => open(next) : undefined}
        {...{ scores, speak, stop, finish }}
      />
    );
  return (
    <div className="grammar">
      <div className="gramHero">
        <div>
          <small>LỘ TRÌNH NGỮ PHÁP · {band ? "HSK " + band : "TẤT CẢ"}</small>
          <h2>
            {done} / {group.length} bài đạt 2/2
          </h2>
          <progress max={group.length} value={done} />
        </div>
        {suggested && (
          <button className="primary" onClick={() => begin(suggested)}>
            Học {suggested.focus}
            <ArrowRight size={17} />
          </button>
        )}
      </div>
      <div className="gramLevels">
        {["", ...bands].map((b) => (
          <button key={b} aria-pressed={b === band} onClick={() => setBand(b)}>
            {b ? "HSK " + b : "Tất cả"}
          </button>
        ))}
      </div>
      <div className="gramTools">
        <label>
          <Search size={17} />
          <input
            type="search"
            placeholder="Tìm cấu trúc, Pinyin, nghĩa Việt"
            aria-label="Tìm ngữ pháp"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <select
          aria-label="Tiến độ ngữ pháp"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="all">Tất cả bài</option>
          <option value="new">Chưa làm</option>
          <option value="retry">Cần luyện lại</option>
          <option value="done">Đã đạt 2/2</option>
        </select>
      </div>
      <small>{visible.length} bài · Mỗi bài có hai câu luyện tập</small>
      <div className="gramGrid">
        {visible.map((l) => {
          const score = scores[l.id]?.score;
          return (
            <button key={l.id} onClick={() => begin(l)}>
              <small>
                HSK {l.level} {score != null && " · " + score + "/2"}
              </small>
              <strong>{l.focus}</strong>
              <span>{l.title}</span>
              {score === 2 ? (
                <CheckCircle2 size={19} />
              ) : (
                <ChevronRight size={18} />
              )}
            </button>
          );
        })}
      </div>
      {!visible.length && (
        <div className="empty">
          Không có bài phù hợp.
          <button
            onClick={() => {
              filter("all");
              search("");
              setBand("");
            }}
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
      <small>
        {lessons.length} điểm chọn lọc, phân cấp tham khảo{" "}
        <a
          target="_blank"
          rel="noreferrer"
          href="https://github.com/krmanik/HSK-3.0/tree/main/New%20HSK%20(2021)/HSK%20Grammar"
        >
          GF 0025-2021
        </a>
        . Câu mẫu có thể dùng từ ngoài cấp.
      </small>
    </div>
  );
}
function Article({
  item: l,
  back,
  next,
  scores,
  speak,
  stop,
  finish,
}: Props & { item: Lesson; back: () => void; next?: () => void }) {
  const [attempt, reset] = useState(0);
  const best = scores[l.id]?.score;
  function practice() {
    stop();
    reset((n) => n + 1);
    window.scrollTo(0, 0);
  }
  const example = sentence(l);
  return (
    <div className="grammar">
      <div className="gramHead">
        <button onClick={back}>
          <ArrowLeft size={17} />
          Kho ngữ pháp
        </button>
        <small>
          HSK {l.level}
          {best != null && " · Tốt nhất " + best + "/2"}
        </small>
      </div>
      <div className="gramTitle">
        <strong>{l.focus}</strong>
        <h2>{l.title}</h2>
      </div>
      {!attempt ? (
        <div className="gramLesson">
          <section>
            <h3>Cách dùng</h3>
            <div className="formula">{l.pattern}</div>
            <p>{l.rule}</p>
            <h3>Câu mẫu</h3>
            <div className="gramExample">
              {example}
              <button onClick={() => speak(example)} aria-label="Nghe câu mẫu">
                <Volume2 size={19} />
              </button>
            </div>
            <p>{l.pinyin}</p>
            <p>{l.vi}</p>
          </section>
          <section>
            <h3>Lỗi thường gặp</h3>
            <div className="gramWrong">
              <small>Dễ nhầm</small>
              {l.before}
              <del>{l.wrong}</del>
              {l.after}
            </div>
            <div className="gramExample">
              {l.before}
              <b>{l.answer}</b>
              {l.after}
              <button
                onClick={() => speak(l.before + l.answer + l.after)}
                aria-label="Nghe câu đã sửa"
              >
                <Volume2 size={18} />
              </button>
            </div>
            <p>{l.why}</p>
          </section>
          <div className="gramHead">
            <small>Đạt 2/2 lần đầu nhận 25 XP</small>
            <button className="primary" onClick={practice}>
              Làm bài tập
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      ) : (
        <Quiz
          key={attempt}
          item={l}
          review={() => {
            reset(0);
            stop();
          }}
          retry={practice}
          next={next}
          finish={(s) => finish(l.id, s)}
        />
      )}
    </div>
  );
}
function Quiz({
  item: l,
  review,
  retry,
  next,
  finish,
}: {
  item: Lesson;
  review: () => void;
  retry: () => void;
  next?: () => void;
  finish: (score: number) => void;
}) {
  const [pool] = useState(() => shuffleChunks(l.example.split(" ")));
  const [options] = useState(() =>
    Math.random() < 0.5 ? [l.answer, l.wrong] : [l.wrong, l.answer],
  );
  const [choice, setChoice] = useState(""),
    [picked, pick] = useState<number[]>([]),
    [checked, check] = useState(false);
  const result = gradeGrammar(
    l,
    choice,
    picked.map((i) => pool[i]),
  );
  const score = result.filter(Boolean).length;
  return (
    <div className="gramLesson">
      <section>
        <h3>1 · Điền vào chỗ trống</h3>
        <div className="gramExample">
          {l.before}
          <b>{choice || "____"}</b>
          {l.after}
        </div>
        <div className="gramChips">
          {options.map((c) => (
            <button
              disabled={checked}
              aria-pressed={choice === c}
              key={c}
              onClick={() => setChoice(c)}
            >
              {c}
            </button>
          ))}
        </div>
        {checked && (
          <p>
            <b>{result[0] ? "Chính xác" : "Đáp án đúng là " + l.answer}.</b>{" "}
            {l.why}
          </p>
        )}
      </section>
      <section>
        <h3>2 · Xếp lại đúng câu mẫu</h3>
        <p>{l.vi}</p>
        <div className="gramChips gramTray">
          {!picked.length && (
            <small>Chọn từng cụm bên dưới. Nhấn lại để gỡ.</small>
          )}
          {picked.map((i) => (
            <button
              disabled={checked}
              key={i}
              onClick={() => pick(picked.filter((n) => n !== i))}
            >
              {pool[i]}
            </button>
          ))}
        </div>
        {!checked && (
          <div className="gramChips">
            {pool.map((c, i) => (
              <button
                key={i}
                disabled={picked.includes(i)}
                onClick={() => pick([...picked, i])}
              >
                {c}
              </button>
            ))}
            <button onClick={() => pick([])} aria-label="Xếp lại">
              <RotateCcw size={16} />
            </button>
          </div>
        )}
        {checked && (
          <p>
            <b>{result[1] ? "Đúng câu mẫu." : "Chưa khớp câu mẫu."}</b>{" "}
            {sentence(l)}
            <br />
            {l.pattern}
          </p>
        )}
      </section>
      {checked && <h2 aria-live="polite">Kết quả · {score}/2</h2>}
      <div className="gramHead">
        <button onClick={review}>Xem lại bài</button>
        {!checked ? (
          <button
            className="primary"
            disabled={!choice || picked.length !== pool.length}
            onClick={() => {
              check(true);
              finish(score);
            }}
          >
            Kiểm tra
          </button>
        ) : (
          <>
            <button onClick={retry}>
              <RotateCcw size={16} />
              Làm lại
            </button>
            {next && (
              <button className="primary" onClick={next}>
                Bài sau
                <ArrowRight size={16} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
