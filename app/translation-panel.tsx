import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LockKeyhole,
  Map,
  LayoutGrid,
  RotateCcw,
  Volume2,
  Lightbulb,
} from "lucide-react";
import {
  topics,
  directions,
  compare,
  earned,
  taskKey,
  unlocked,
} from "./translation.mjs";
import { shuffleChunks } from "./grammar.mjs";
import { buildMask, nextHintCount } from "./hint-mask.mjs";
import "./study-session.css";
import "./translation.css";
type Props = {
  progress: Record<string, string>;
  speak: (s: string) => void;
  stop: () => void;
  pass: (id: string) => void;
};
type Topic = (typeof topics)[number];
type Item = Topic["items"][number];
type Mark = ReturnType<typeof compare> & { i: number; input: string };
export default function Translation(props: Props) {
  const { progress, stop } = props;
  const [mode, direction] = useState("zh"),
    [free, browse] = useState(false),
    [current, select] = useState(-1);
  const frontier = unlocked(progress);
  const completed = topics.reduce((n, t) => n + earned(t, mode, progress), 0);
  function open(n: number) {
    stop();
    select(n);
    window.scrollTo(0, 0);
  }
  const topic = topics[current];
  if (topic)
    return (
      <Session
        key={topic.id + mode}
        {...props}
        topic={topic}
        mode={mode}
        back={() => open(-1)}
        next={
          current + 1 < topics.length && (free || current < frontier)
            ? () => open(current + 1)
            : undefined
        }
      />
    );
  return (
    <div className="translate">
      <div className="trHero">
        <div>
          <small>HÀNH TRÌNH GIAO TIẾP</small>
          <h2>
            {frontier} / {topics.length} chặng đã qua
          </h2>
          <p>
            Đúng 4 trong 5 câu ở một dạng để mở chặng kế tiếp. Kết quả được cộng
            dồn qua các lần luyện.
          </p>
        </div>
        {frontier < topics.length && (
          <button className="primary" onClick={() => open(frontier)}>
            Đến chặng {frontier + 1}
            <ArrowRight size={17} />
          </button>
        )}
      </div>
      <div className="trModes">
        {Object.entries(directions).map(([id, name]) => (
          <button
            key={id}
            aria-pressed={mode === id}
            onClick={() => direction(id)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="trLine">
        <div>
          <b>
            {completed} / {topics.reduce((sum, t) => sum + t.items.length, 0)}{" "}
            câu đúng
          </b>
          <small>{directions[mode]} · 5 XP mỗi câu đúng lần đầu</small>
        </div>
        <button onClick={() => browse(!free)}>
          {free ? <Map size={17} /> : <LayoutGrid size={17} />}
          {free ? "Về bản đồ" : "Chọn chủ đề tự do"}
        </button>
      </div>
      <div className={free ? "trTopics" : "trMap"}>
        {topics.map((t, i) => {
          const score = earned(t, mode, progress),
            locked = !free && i > frontier;
          return (
            <button
              key={t.id}
              disabled={locked}
              className={i === frontier ? "trCurrent" : ""}
              onClick={() => open(i)}
            >
              <span lang="zh">{t.glyph}</span>
              <div>
                <small>
                  Chặng {String(i + 1).padStart(2, "0")} · {score}/5
                </small>
                <strong>{t.title}</strong>
                <div className="trStars" aria-hidden>
                  {t.items.map((_, j) => (
                    <i key={j} data-done={!!progress[taskKey(t, mode, j)]} />
                  ))}
                </div>
              </div>
              {locked ? (
                <LockKeyhole size={17} />
              ) : score === 5 ? (
                <Check size={18} />
              ) : (
                <ArrowRight size={17} />
              )}
            </button>
          );
        })}
      </div>
      <small>
        Chế độ tự do cho phép luyện chủ đề bất kỳ. Điểm vẫn được tính vào lộ
        trình.
      </small>
    </div>
  );
}
function Session({
  topic,
  mode,
  progress,
  speak,
  stop,
  pass,
  back,
  next,
}: Props & {
  topic: Topic;
  mode: string;
  back: () => void;
  next?: () => void;
}) {
  const all = topic.items.map((_, i) => i);
  const [queue, setQueue] = useState(all),
    [marks, save] = useState<Mark[]>([]),
    [pos, turn] = useState(0);
  const i = queue[pos],
    item = topic.items[i],
    mark = marks[pos],
    wrong = marks.filter((m) => !m.correct);
  function restart(list: number[]) {
    stop();
    setQueue(list);
    save([]);
    turn(0);
    window.scrollTo(0, 0);
  }
  function submit(input: string) {
    if (mark) return;
    stop();
    const result = compare(item, mode, input);
    const id = taskKey(topic, mode, i);
    if (result.correct && !progress[id]) pass(id);
    save([...marks, { ...result, i, input }]);
  }
  return (
    <div className="translate">
      <div className="trLine">
        <button onClick={back}>
          <ArrowLeft size={17} />
          Chủ đề
        </button>
        <b>{directions[mode]}</b>
      </div>
      <div className="trCard">
        <div className="trLine">
          <h2>{topic.title}</h2>
          <small>
            {item
              ? "Câu " + (pos + 1) + " / " + queue.length
              : "Đã hoàn thành lượt"}
          </small>
        </div>
        <progress max={queue.length} value={marks.length} />
        {item ? (
          <Question
            key={pos}
            {...{ item, mode, mark, submit, speak }}
            advance={() => {
              stop();
              turn(pos + 1);
              window.scrollTo(0, 0);
            }}
            last={pos === queue.length - 1}
          />
        ) : (
          <>
            <h2>
              Đúng {marks.length - wrong.length}/{marks.length} câu
            </h2>
            <p>
              Đã làm đúng {earned(topic, mode, progress)}/5 câu ở dạng này qua
              các lượt.
            </p>
            <div className="trLine">
              {wrong.length > 0 && (
                <button
                  className="primary"
                  onClick={() => restart(wrong.map((m) => m.i))}
                >
                  <RotateCcw size={16} />
                  Ôn {wrong.length} câu chưa khớp
                </button>
              )}
              <button onClick={() => restart(all)}>Làm lại cả bài</button>
              {next && (
                <button onClick={next}>
                  Chặng kế tiếp <ArrowRight size={16} />
                </button>
              )}
            </div>
            {marks.map((m, k) => (
              <details key={k} open={!m.correct || undefined}>
                <summary>
                  {m.correct ? "✓" : "○"} {topic.items[m.i].vi}
                </summary>
                <Feedback item={topic.items[m.i]} mark={m} speak={speak} />
              </details>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
type FeedbackProps = { mark: Mark; item: Item; speak: Props["speak"] };
function Feedback({ mark: m, item: l, speak }: FeedbackProps) {
  const zh = l.zh;
  return (
    <div className="trFeedback" aria-live="polite">
      <b className={m.correct ? "" : "trMiss"}>
        {m.correct
          ? "Khớp đáp án"
          : !m.input
            ? "Đã bỏ qua"
            : m.order
              ? "Cần xem lại trật tự"
              : "Chưa khớp đáp án có sẵn"}
      </b>
      {m.input && (
        <p>
          Bạn viết <strong>{m.input}</strong>
        </p>
      )}
      {!m.correct && m.input && (
        <div className="trDiff">
          <small>Đối chiếu với “{m.model}”</small>
          {!m.order &&
            m.errors.map((e, n) => (
              <span key={n}>
                {e.got && <del>{e.got}</del>}
                {e.got && e.want && " → "}
                {e.want && <ins>{e.want}</ins>}
              </span>
            ))}
          {!m.order && (
            <small>
              Gạch ngang phần thừa hoặc khác mẫu, gạch dưới phần cần thêm theo
              mẫu.
            </small>
          )}
        </div>
      )}
      <div className="trSentence">
        {zh}
        <button aria-label="Nghe câu tiếng Trung" onClick={() => speak(zh)}>
          <Volume2 size={18} />
        </button>
      </div>
      <div>{l.pinyin}</div>
      <p>{l.vi}</p>
      <div className="trNote">
        <Lightbulb size={18} />
        {l.note}
      </div>
    </div>
  );
}
function Question({
  item: l,
  mode,
  mark,
  submit,
  speak,
  advance,
  last,
}: FeedbackProps & {
  mode: string;
  submit: (v: string) => void;
  advance: () => void;
  last: boolean;
}) {
  const [text, type] = useState(""),
    [hint, reveal] = useState(false),
    [revealed, setRevealed] = useState(0),
    [picked, pick] = useState<number[]>([]);
  const [tiles] = useState<string[]>(() => shuffleChunks(l.words.split(" ")));
  const ctrlSolo = useRef(false);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const order = mode === "order",
    vi = mode === "vi";
  const targetText = vi ? l.vi : l.zh;
  const maskMode = vi ? "vi" : "han";
  const answer = order ? picked.map((n) => tiles[n]).join("") : text.trim();
  useEffect(() => {
    function onDown(e: KeyboardEvent) {
      if (e.key === "Control" && !e.altKey && !e.shiftKey && !e.metaKey) {
        ctrlSolo.current = true;
        return;
      }
      ctrlSolo.current = false;
      if (e.isComposing || e.keyCode === 229) return;
      if ((e.altKey && e.key.toLowerCase() === "r") || e.key === "F2") {
        e.preventDefault();
        speak(l.zh);
      } else if (e.key === "Escape" && !mark) {
        e.preventDefault();
        submit("");
      } else if (
        e.key === "Enter" &&
        mark &&
        !(e.target instanceof HTMLButtonElement)
      ) {
        e.preventDefault();
        advance();
      }
    }
    function onUp(e: KeyboardEvent) {
      if (e.key === "Control" && ctrlSolo.current && !mark && !order) {
        ctrlSolo.current = false;
        setRevealed((r) => nextHintCount(targetText, text, r, maskMode));
        areaRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  });
  if (mark)
    return (
      <>
        <Feedback item={l} mark={mark} speak={speak} />
        <button className="primary" autoFocus onClick={advance}>
          {last ? "Xem kết quả" : "Câu tiếp theo"}
          <ArrowRight size={16} />
        </button>
      </>
    );
  return (
    <>
      <small>
        {order
          ? "Chạm các cụm để tạo câu tiếng Trung. Chạm lại để gỡ."
          : vi
            ? "Dịch câu sau sang tiếng Việt."
            : "Dịch câu sau sang tiếng Trung."}
      </small>
      <div className="trSentence">
        {vi ? l.zh : l.vi}
        {vi && (
          <button aria-label="Nghe câu tiếng Trung" onClick={() => speak(l.zh)}>
            <Volume2 size={19} />
          </button>
        )}
      </div>
      {order ? (
        <>
          <div className="trTiles trAnswer">
            {!picked.length && <small>Câu của bạn</small>}
            {picked.map((n) => (
              <button
                key={n}
                onClick={() => pick(picked.filter((x) => x !== n))}
              >
                {tiles[n]}
              </button>
            ))}
          </div>
          <div className="trTiles">
            {tiles.map((w, n) => (
              <button
                disabled={picked.includes(n)}
                onClick={() => pick([...picked, n])}
                key={n}
              >
                {w}
              </button>
            ))}
            <button aria-label="Xếp lại" onClick={() => pick([])}>
              <RotateCcw size={16} />
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="maskRow" aria-label="Gợi ý độ dài đáp án">
            {buildMask(targetText, text, revealed, maskMode).map((slot, idx) =>
              slot.state === "punct" ? (
                <span className="maskPunct" key={idx}>
                  {slot.text}
                </span>
              ) : (
                <span
                  className="maskCell"
                  data-state={slot.state}
                  key={idx}
                  lang={vi ? undefined : "zh"}
                >
                  {slot.state === "hidden" ? (vi ? "___" : "□") : slot.text}
                </span>
              ),
            )}
          </div>
          <textarea
            ref={areaRef}
            aria-label="Bản dịch"
            autoFocus
            rows={3}
            placeholder={
              vi ? "Nhập bản dịch tiếng Việt có dấu" : "Nhập chữ Hán giản thể"
            }
            value={text}
            maxLength={220}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.keyCode !== 229
              ) {
                e.preventDefault();
                if (answer) submit(answer);
              }
            }}
          />
        </>
      )}
      <div className="trLine">
        {!order && (
          <button
            className="trHint"
            onClick={() => {
              setRevealed((r) => nextHintCount(targetText, text, r, maskMode));
              areaRef.current?.focus();
            }}
          >
            <Lightbulb size={16} />
            Gợi ý tiếp theo
          </button>
        )}
        {hint ? (
          <div className="trNote">
            {vi ? l.pinyin : "Cụm đầu theo mẫu · " + l.words.split(" ")[0]}
          </div>
        ) : (
          <button className="trHint" onClick={() => reveal(true)}>
            <Lightbulb size={16} />
            {vi ? "Xem Pinyin" : "Gợi ý cụm đầu"}
          </button>
        )}
      </div>
      <div className="trLine">
        <button onClick={() => submit("")}>Bỏ qua</button>
        <button
          className="primary"
          disabled={order ? picked.length !== tiles.length : !answer}
          onClick={() => submit(answer)}
        >
          Kiểm tra <Check size={16} />
        </button>
      </div>
      {!order && (
        <div className="kbdBar">
          <span>
            <kbd>Ctrl</kbd>Gợi ý tiếp
          </span>
          <span>
            <kbd>Enter</kbd>Kiểm tra / Tiếp
          </span>
          <span>
            <kbd>Shift+Enter</kbd>Xuống dòng
          </span>
          <span>
            <kbd>Esc</kbd>Bỏ qua
          </span>
        </div>
      )}
      <small>
        Chấm theo các bản dịch có sẵn, bỏ qua dấu câu và chữ hoa. Cách diễn đạt
        khác vẫn có thể đúng.
      </small>
    </>
  );
}
