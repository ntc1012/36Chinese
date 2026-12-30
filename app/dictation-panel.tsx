import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Lightbulb,
  Volume2,
  RotateCcw,
  BookOpen,
  TextCursorInput,
  PenLine,
  SpellCheck,
  Square,
} from "lucide-react";
import { Options, usePlayer } from "./listen";
import { bands } from "./vocab.mjs";
import { convertPinyinLive, parseInput } from "./pinyin.mjs";
import { PinyinBar } from "./pinyin-bar";
import { buildMask, nextHintCount } from "./hint-mask.mjs";
import lessons from "./grammar.json";
import { modes, wordPool, sentencePool, sample, grade } from "./dictation.mjs";
import "./study-session.css";
import "./dictation.css";

type Question = {
  mode: string;
  han: string;
  pin: string;
  vi: string;
  level: string;
  accept: string[];
  prompt: string;
};
type Answer = ReturnType<typeof grade> & { question: Question };
type Props = {
  lesson?: string[][];
  rows: string[][];
  best: Record<string, number>;
  finish: (mode: string, score: number) => void;
};
const descriptions = {
  pin: "Nghe một từ và gõ phiên âm có thanh điệu.",
  han: "Dựa vào âm đọc và nghĩa Việt để gõ chữ Hán.",
  gap: "Nghe cả câu rồi điền phần còn thiếu bằng chữ Hán.",
  full: "Nghe và chép lại trọn câu bằng chữ Hán.",
};
function AnswerDetails({ answer: a }: { answer: Answer }) {
  const q = a.question;
  return (
    <div className="dictFeedback">
      <b className={a.correct ? "right" : "miss"}>
        {a.correct ? "Chính xác" : !a.input ? "Đã bỏ qua" : "Chưa chính xác"}
      </b>
      {!a.correct && a.input && (
        <p>
          Bạn nhập <strong>{a.input}</strong>
        </p>
      )}
      <div className="dictHanzi">{q.han}</div>
      <div>{q.pin}</div>
      <p>{q.vi}</p>
      {q.mode === "gap" && (
        <p>
          Phần cần điền <b>{q.accept[0]}</b>
        </p>
      )}
      {a.input &&
        a.errors.map((e, i) => {
          const tone = parseInput(e.want).tone;
          return (
            <div className="dictError" key={i}>
              <strong>
                {e.kind} · {e.pos}
              </strong>
              <span>
                {e.got && <del>{e.got}</del>}
                {e.got && e.want && " → "}
                {e.want && <b>{e.want}</b>}
                {e.kind === "Thanh điệu" &&
                  (tone ? " (thanh " + tone + ")" : " (thanh nhẹ)")}
              </span>
            </div>
          );
        })}
    </div>
  );
}

export default function Dictation({ lesson, rows, best, finish }: Props) {
  const { player, state } = usePlayer();
  const [mode, select] = useState("pin"),
    [level, band] = useState(lesson ? "lesson" : "1"),
    [size, length] = useState(10);
  const [queue, setQueue] = useState<Question[]>([]),
    [answers, save] = useState<Answer[]>([]),
    [index, turn] = useState(0);
  const [input, type] = useState(""),
    [hint, reveal] = useState(false),
    [revealed, setRevealed] = useState(0),
    [retry, setRetry] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const ctrlSolo = useRef(false);
  const words = mode === "pin" || mode === "han";
  const pool: Question[] = useMemo(
    () =>
      words
        ? wordPool(
            level === "lesson"
              ? lesson
              : rows.filter((w) => !level || w[5] === level),
            mode,
          )
        : sentencePool(
            lessons.filter((l) => !level || l.level === level),
            mode,
          ),
    [rows, mode, level, words, lesson],
  );
  const q = queue[index],
    answer = answers[index];
  const wrong = answers.filter((a) => !a.correct);
  const points = answers.length - wrong.length;
  const active = !!state.rows.length;
  function listen(item: Question) {
    player.speak(item.han, item.pin);
  }
  function reset() {
    player.stop();
    setQueue([]);
    save([]);
    turn(0);
    type("");
    reveal(false);
    setRevealed(0);
    setRetry(false);
    window.scrollTo(0, 0);
  }
  function start(items: Question[], again = false) {
    if (!items.length) return;
    reset();
    setQueue(items);
    setRetry(again);
    listen(items[0]);
  }
  function submit(value: string) {
    if (answer || !q || state.error) return;
    player.stop();
    const a = { question: q, ...grade(q, value.trim()) };
    save([...answers, a]);
    if (index + 1 === queue.length && !retry)
      finish(
        mode,
        Math.round((100 * (points + Number(a.correct))) / queue.length),
      );
  }
  function next() {
    player.stop();
    type("");
    turn(index + 1);
    reveal(false);
    setRevealed(0);
    if (queue[index + 1]) listen(queue[index + 1]);
    window.scrollTo(0, 0);
  }
  const maskMode = mode === "pin" ? "pin" : "han";
  useEffect(() => {
    if (!queue.length || !q) return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Control" && !e.altKey && !e.shiftKey && !e.metaKey) {
        ctrlSolo.current = true;
        return;
      }
      ctrlSolo.current = false;
      if (e.isComposing || e.keyCode === 229) return;
      if ((e.altKey && e.key.toLowerCase() === "r") || e.key === "F2") {
        e.preventDefault();
        listen(q);
        field.current?.focus();
      } else if (e.key === "Escape" && !answer && !state.error) {
        e.preventDefault();
        submit("");
      } else if (
        e.key === "Enter" &&
        answer &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        next();
      }
    }
    function onUp(e: KeyboardEvent) {
      if (e.key === "Control" && ctrlSolo.current && !answer) {
        ctrlSolo.current = false;
        setRevealed((r) => nextHintCount(q.accept[0], input, r, maskMode));
        field.current?.focus();
      }
    }
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  });
  const summary = !!queue.length && !q;
  const errors = new Map<string, number>();
  for (const a of wrong) {
    const types = a.input ? a.errors.map((e) => e.kind) : ["Bỏ qua"];
    for (const kind of types) errors.set(kind, (errors.get(kind) || 0) + 1);
  }
  return (
    <div className="dict" data-leave-warning={q ? "dictation" : undefined}>
      {!queue.length ? (
        <>
          <div className="dictIntro">
            <Headphones size={30} />
            <div>
              <h2>Nghe và viết lại</h2>
              <p>Chọn dạng bài, cấp độ và số câu cho lượt luyện này.</p>
            </div>
          </div>
          <div className="dictModes">
            {Object.entries(modes).map(([key, name], i) => {
              const Icon = [SpellCheck, PenLine, TextCursorInput, BookOpen][i];
              return (
                <button
                  key={key}
                  aria-pressed={mode === key}
                  onClick={() => {
                    if (level === "lesson" && key !== "pin" && key !== "han")
                      band("1");
                    select(key);
                  }}
                >
                  <Icon size={22} />
                  <strong>{name}</strong>
                  <span>{descriptions[key]}</span>
                  <small>
                    {best[key] == null
                      ? "Chưa luyện"
                      : "Tốt nhất · " + best[key] + "%"}
                  </small>
                </button>
              );
            })}
          </div>
          <section className="dictCard">
            <div className="dictSettings">
              <label>
                Trình độ
                <select value={level} onChange={(e) => band(e.target.value)}>
                  {lesson && words && (
                    <option value="lesson">Bài vừa học</option>
                  )}
                  <option value="">Tất cả</option>
                  {bands.map((b) => (
                    <option key={b} value={b}>
                      HSK {b}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Số câu
                <select
                  value={Math.min(size, pool.length)}
                  onChange={(e) => length(Number(e.target.value))}
                >
                  {Array.from(
                    new Set(
                      [5, 10, 20, size]
                        .sort((a, b) => a - b)
                        .map((n) => Math.min(n, pool.length)),
                    ),
                  ).map((n) => (
                    <option key={n} value={n}>
                      {n} câu
                    </option>
                  ))}
                </select>
              </label>
              <Options />
            </div>
            <p>
              {level === "lesson"
                ? pool.length +
                  "/" +
                  lesson.length +
                  " từ trong bài có bản thu phù hợp." +
                  (pool.length ? "" : " Chọn dạng chữ Hán hoặc đổi trình độ.")
                : words
                  ? pool.length +
                    " mục HSK có bản thu phù hợp. Khi tải lỗi, trình duyệt sẽ thử đọc thay."
                  : pool.length +
                    " câu từ kho ngữ pháp. Cần giọng đọc tiếng Trung trên thiết bị."}
            </p>
            {mode === "pin" && (
              <small>
                Dùng dấu hoặc số, ví dụ nǐ hǎo hoặc ni3hao3. Gõ v thay ü. Thanh
                nhẹ dùng 5 hoặc để trống. Chấm theo thanh gốc trong từ điển.
              </small>
            )}
            <div className="dictLine">
              <small>20 XP cho mỗi dạng hoàn thành lần đầu trong ngày</small>
              <button
                className="primary"
                disabled={!pool.length}
                onClick={() => start(sample(pool, size))}
              >
                Bắt đầu nghe <ArrowRight size={17} />
              </button>
            </div>
          </section>
        </>
      ) : (
        <>
          <div className="dictLine">
            <button
              onClick={() => {
                if (
                  !q ||
                  window.confirm("Dừng bài nghe đang làm và trở về chọn bài?")
                )
                  reset();
              }}
            >
              <ArrowLeft size={16} />
              Chọn dạng bài
            </button>
            <b>
              {modes[mode]}
              {retry ? " · Ôn lỗi" : ""}
            </b>
          </div>
          {summary ? (
            <>
              <div className="dictIntro">
                <div>
                  <h2>
                    Đúng {points}/{queue.length} câu ·{" "}
                    {Math.round((points / queue.length) * 100)}%
                  </h2>
                  <p>
                    {wrong.length
                      ? Array.from(
                          errors,
                          ([name, n]) => name + " (" + n + ")",
                        ).join(" · ")
                      : "Bạn đã viết đúng tất cả các câu."}
                  </p>
                  {retry && (
                    <small>Lượt ôn lỗi không thay đổi điểm cao nhất.</small>
                  )}
                </div>
              </div>
              <div className="dictLine">
                {wrong.length > 0 && (
                  <button
                    className="primary"
                    onClick={() =>
                      start(
                        wrong.map((a) => a.question),
                        true,
                      )
                    }
                  >
                    <RotateCcw size={16} />
                    Luyện lại {wrong.length} câu sai
                  </button>
                )}
                <button onClick={() => start(sample(pool, size))}>
                  Lượt mới <ArrowRight size={17} />
                </button>
              </div>
              <h2>Xem lại bài làm</h2>
              {answers.map((a, i) => (
                <details
                  key={i}
                  className="dictCard"
                  open={!a.correct || undefined}
                >
                  <summary>
                    {i + 1}. {a.question.han} · {a.correct ? "Đúng" : "Cần ôn"}
                  </summary>
                  <AnswerDetails answer={a} />
                  <button onClick={() => listen(a.question)}>
                    <Volume2 size={16} />
                    Nghe lại
                  </button>
                </details>
              ))}
              {state.error && <p role="alert">{state.error}</p>}
            </>
          ) : (
            <section className="dictCard">
              <div className="dictLine">
                <b>
                  Câu {index + 1} / {queue.length}
                </b>
                <small>
                  HSK {q.level} · Đúng {points} câu
                </small>
              </div>
              <progress max={queue.length} value={answers.length} />
              <div className="dictAudio">
                <button
                  className="dictPlay"
                  data-playing={
                    active && !state.paused && !state.error ? "true" : undefined
                  }
                  onClick={() => {
                    listen(q);
                    field.current?.focus();
                  }}
                >
                  <Volume2 size={26} />
                  Nghe lại
                </button>
                {active && (
                  <button aria-label="Dừng phát" onClick={player.stop}>
                    <Square size={16} />
                  </button>
                )}
                <Options />
              </div>
              {active && !state.error && (
                <small aria-live="polite">
                  {state.source} · Lần {state.pass}/{state.times}
                </small>
              )}
              {state.error && (
                <div role="alert">
                  <p>
                    Không phát được âm thanh. Kiểm tra kết nối hoặc giọng đọc
                    zh-CN rồi nhấn Nghe lại.
                  </p>
                  {!answer && (
                    <button
                      onClick={() => {
                        if (
                          !q ||
                          window.confirm(
                            "Dừng bài nghe đang làm và trở về chọn bài?",
                          )
                        )
                          reset();
                      }}
                    >
                      Đổi bài không tính điểm
                    </button>
                  )}
                </div>
              )}
              {!answer ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (input.trim()) submit(input);
                  }}
                >
                  <h3>{descriptions[mode]}</h3>
                  {q.prompt && <div className="dictHanzi">{q.prompt}</div>}
                  {hint || mode === "han" ? (
                    <p>{q.vi}</p>
                  ) : (
                    <button type="button" onClick={() => reveal(true)}>
                      Gợi ý nghĩa Việt
                    </button>
                  )}
                  <div className="maskRow" aria-label="Gợi ý độ dài đáp án">
                    {buildMask(q.accept[0], input, revealed, maskMode).map(
                      (slot, idx) =>
                        slot.state === "punct" ? (
                          <span className="maskPunct" key={idx}>
                            {slot.text}
                          </span>
                        ) : (
                          <span
                            className="maskCell"
                            data-state={slot.state}
                            key={idx}
                            lang={mode === "pin" ? undefined : "zh"}
                          >
                            {slot.state === "hidden"
                              ? mode === "pin"
                                ? "___"
                                : "□"
                              : slot.text}
                          </span>
                        ),
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRevealed((r) =>
                        nextHintCount(q.accept[0], input, r, maskMode),
                      );
                      field.current?.focus();
                    }}
                  >
                    <Lightbulb size={16} />
                    Gợi ý tiếp theo
                  </button>
                  <input
                    key={index}
                    ref={field}
                    autoFocus
                    aria-label="Câu trả lời"
                    placeholder={
                      mode === "pin" ? "Gõ Pinyin có dấu hoặc số" : "Gõ chữ Hán"
                    }
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    value={input}
                    maxLength={120}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const composing =
                        (e.nativeEvent as InputEvent).isComposing || false;
                      type(
                        mode === "pin" && !composing
                          ? convertPinyinLive(raw)
                          : raw,
                      );
                    }}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" &&
                        (e.nativeEvent.isComposing || e.keyCode === 229)
                      )
                        e.preventDefault();
                    }}
                  />
                  {mode === "pin" && (
                    <PinyinBar value={input} onChange={type} inputRef={field} />
                  )}
                  {mode !== "pin" && (
                    <small>Bỏ qua dấu câu và khoảng trắng.</small>
                  )}
                  <div className="dictLine">
                    <button
                      type="button"
                      disabled={!!state.error}
                      onClick={() => submit("")}
                    >
                      Bỏ qua
                    </button>
                    <button
                      className="primary"
                      disabled={!input.trim() || !!state.error}
                    >
                      Kiểm tra
                    </button>
                  </div>
                  <div className="kbdBar">
                    <span>
                      <kbd>Ctrl</kbd>Gợi ý tiếp
                    </span>
                    <span>
                      <kbd>Alt+R</kbd>Nghe lại
                    </span>
                    <span>
                      <kbd>Enter</kbd>Kiểm tra / Tiếp
                    </span>
                    <span>
                      <kbd>Esc</kbd>Bỏ qua
                    </span>
                  </div>
                </form>
              ) : (
                <>
                  <div aria-live="polite">
                    <AnswerDetails answer={answer} />
                  </div>
                  <button className="primary" autoFocus onClick={next}>
                    {index + 1 === queue.length
                      ? "Xem kết quả"
                      : "Câu tiếp theo"}
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
            </section>
          )}
        </>
      )}
      <small>
        Âm thanh từ{" "}
        <a href="/pinyin/NOTICE.txt" target="_blank" rel="noreferrer">
          Audio-CMN
        </a>{" "}
        và giọng đọc trình duyệt. Chỉ điểm tổng kết được lưu.
      </small>
    </div>
  );
}
