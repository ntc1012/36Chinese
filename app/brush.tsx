import HanziWriter, { type CharacterJson } from "hanzi-writer";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  Lightbulb,
  Play,
  RotateCcw,
  Square,
  ArrowRight,
} from "lucide-react";
import { direction } from "./writing.mjs";

const size = 360,
  padding = 22;
const shape = HanziWriter.getScalingTransform(size, size, padding);

// Hanzi Writer 3.7.3 installs persistent document listeners by default.
// Keep each pointer (including styluses) captured by the current board instead.
class Brush extends HanziWriter {
  _setupListeners() {
    const node = this.target.node;
    let active: number | null = null;
    function point(e: PointerEvent) {
      const rect = node.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) * size) / rect.width,
        y: ((e.clientY - rect.top) * size) / rect.height,
      };
    }
    node.addEventListener("pointerdown", (e) => {
      if (!this._quiz || active !== null || e.button !== 0) return;
      e.preventDefault();
      node.setPointerCapture(e.pointerId);
      active = e.pointerId;
      this._quiz.startUserStroke(point(e));
    });
    node.addEventListener("pointermove", (e) => {
      if (active === e.pointerId) this._quiz?.continueUserStroke(point(e));
    });
    const end = (e: PointerEvent) => {
      if (e.pointerId !== active) return;
      active = null;
      this._quiz?.endUserStroke();
    };
    node.addEventListener("pointerup", end);
    node.addEventListener("pointercancel", end);
    node.addEventListener("lostpointercapture", end);
  }
  dispose() {
    this.cancelQuiz();
    this._renderState?.cancelAll();
    this._hanziWriterRenderer?.destroy();
  }
}

type Props = {
  char: string;
  data: CharacterJson;
  best?: number;
  next?: string;
  advance: () => void;
  finish: (errors: number) => void;
};
export default function Practice({
  char,
  data,
  best,
  next,
  advance,
  finish,
}: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const writer = useRef<Brush | null>(null);
  const save = useRef(finish);
  save.current = finish;
  const [progress, update] = useState(0);
  const [errors, count] = useState(0);
  const [message, say] = useState("");
  const [outline, show] = useState(true);
  const [ready, enable] = useState(false);
  const [demo, watch] = useState<number | null>(null);
  const [attempt, restart] = useState(0);
  const [failed, fail] = useState(false);
  const total = data.strokes.length;
  const done = progress === total;
  const current = demo ?? Math.min(progress, total - 1);
  const [x, y] = data.medians[current][0];
  const hint = direction(data.medians[current]);
  useEffect(() => {
    let live = true;
    const node = holder.current!;
    const brush = new Brush(node, {
      width: size,
      height: size,
      padding,
      showCharacter: false,
      showOutline: true,
      outlineColor: "#d9dfd6",
      drawingColor: "#255b51",
      strokeColor: "#193a34",
      highlightColor: "#d45135",
      strokeHighlightSpeed: 1.25,
      drawingWidth: 9,
      strokeFadeDuration: 90,
      charDataLoader: () => data,
    });
    writer.current = brush;
    brush.target.node.setAttribute("viewBox", "0 0 360 360");
    brush
      .setCharacter(char)
      .then(async () => {
        if (!live) return;
        await brush.quiz({
          leniency: 0.92,
          acceptBackwardsStrokes: false,
          markStrokeCorrectAfterMisses: false,
          showHintAfterMisses: 2,
          highlightOnComplete: false,
          onCorrectStroke: ({ strokeNum }) => {
            if (live) {
              update(strokeNum + 1);
              say("");
            }
          },
          onMistake: ({ isBackwards, totalMistakes }) => {
            if (!live) return;
            count(totalMistakes);
            say(
              isBackwards
                ? "Ngược chiều. Thử lại từ đầu nét."
                : "Chưa khớp. Kiểm tra điểm đầu và hướng viết.",
            );
          },
          onComplete: ({ totalMistakes }) => {
            if (live) save.current(totalMistakes);
          },
        });
        if (live) enable(true);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      brush.dispose();
      node.replaceChildren();
      writer.current = null;
    };
  }, [char, data, attempt]);
  useEffect(() => {
    if (!ready) return;
    if (outline) writer.current?.showOutline({ duration: 0 });
    else writer.current?.hideOutline({ duration: 0 });
  }, [outline, ready]);
  function reset() {
    enable(false);
    watch(null);
    update(0);
    count(0);
    say("");
    fail(false);
    restart((i) => i + 1);
  }
  return (
    <>
      <div className="writeLayout">
        <div className="paper">
          <div
            className="brushPad"
            aria-label={"Ô luyện viết " + char}
            ref={holder}
          />
          {demo !== null ? (
            <Example char={char} data={data} onStep={watch} />
          ) : (
            !done &&
            outline &&
            ready && (
              <svg
                className="startDot"
                viewBox="0 0 360 360"
                aria-hidden="true"
              >
                <circle
                  cx={shape.x + x * shape.scale}
                  cy={size - shape.y - y * shape.scale}
                  r="6"
                  fill="#cf4934"
                  stroke="white"
                  strokeWidth="2"
                />
              </svg>
            )
          )}
        </div>
        <div className="writeTools">
          <div aria-live="polite" className="writeFeedback">
            <div className="row">
              <strong>
                {demo !== null
                  ? "Đang xem mẫu"
                  : done
                    ? "Đã hoàn thành"
                    : "Nét " + (progress + 1) + " / " + total}
              </strong>
              <span>
                {demo !== null ? demo + 1 + " / " + total : errors + " lần sai"}
              </span>
            </div>
            <progress value={demo !== null ? demo + 1 : progress} max={total} />
            {failed ? (
              <p>Không mở được ô luyện viết. Hãy nhấn Viết lại.</p>
            ) : demo !== null ? (
              <p>
                Nét {demo + 1} bắt đầu theo hướng {hint}.
              </p>
            ) : done ? (
              <p className="correct">
                <Check size={18} />
                Đã viết đúng {total} nét của chữ {char}.
              </p>
            ) : (
              <>
                {message ? (
                  <p className="miss">{message}</p>
                ) : progress > 0 ? (
                  <p className="correct">Đúng nét {progress}!</p>
                ) : null}
                <p>
                  {outline
                    ? "Bắt đầu ở chấm đỏ, viết " + hint + "."
                    : "Viết theo trí nhớ. Mỗi lần nhấc bút sẽ kiểm tra một nét."}
                </p>
              </>
            )}
          </div>
          {demo !== null ? (
            <button className="primary" onClick={() => watch(null)}>
              <Square size={16} />
              Trở lại viết
            </button>
          ) : (
            <>
              {done && next ? (
                <button className="primary" onClick={advance}>
                  Chữ tiếp theo · {next}
                  <ArrowRight size={17} />
                </button>
              ) : (
                <button
                  className="primary"
                  disabled={!ready || done}
                  onClick={() => writer.current?.highlightStroke(progress)}
                >
                  <Lightbulb size={18} />
                  Gợi ý nét {current + 1}
                </button>
              )}
              <button disabled={!ready} onClick={() => watch(0)}>
                <Play size={16} />
                Xem thứ tự nét
              </button>
              <div className="row">
                <button onClick={() => show(!outline)}>
                  {outline ? <EyeOff size={16} /> : <Eye size={16} />}
                  {outline ? "Ẩn mẫu" : "Hiện mẫu"}
                </button>
                <button onClick={reset}>
                  <RotateCcw size={16} />
                  Viết lại
                </button>
              </div>
            </>
          )}
          <small>
            {best != null
              ? "Thành tích tốt nhất · " + best + " lần sai"
              : "Viết đúng từng nét theo thứ tự. Sai hai lần sẽ hiện gợi ý."}
          </small>
        </div>
      </div>
      <div className="strokeStrip" aria-label="Thứ tự nét viết">
        {data.strokes.map((_, i) => (
          <button
            key={i}
            aria-label={"Xem nét " + (i + 1)}
            aria-pressed={i === current && !done}
            disabled={!ready || demo !== null}
            onClick={() => writer.current?.highlightStroke(i)}
          >
            <span>{i < progress ? <Check size={13} /> : i + 1}</span>
            <svg viewBox="0 0 1024 1024" aria-hidden="true">
              <g transform="translate(0 900) scale(1 -1)">
                {data.strokes.slice(0, i + 1).map((path, k) => (
                  <path
                    key={k}
                    d={path}
                    fill={k === i ? "#bc402c" : "#364c46"}
                  />
                ))}
              </g>
            </svg>
          </button>
        ))}
      </div>
    </>
  );
}

// An independent overlay lets a learner watch all strokes without losing work.
function Example({
  char,
  data,
  onStep,
}: {
  char: string;
  data: CharacterJson;
  onStep: (i: number | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = ref.current!;
    let live = true;
    const sample = new Brush(host, {
      width: size,
      height: size,
      padding,
      strokeColor: "#bd4031",
      outlineColor: "#d9dfd6",
      showCharacter: false,
      strokeAnimationSpeed: 1.15,
      charDataLoader: () => data,
    });
    sample.target.node.setAttribute("viewBox", "0 0 360 360");
    async function run() {
      await sample.setCharacter(char);
      for (let i = 0; live && i < data.strokes.length; i++) {
        onStep(i);
        await sample.animateStroke(i);
        await new Promise((resolve) =>
          setTimeout(resolve, i === data.strokes.length - 1 ? 750 : 180),
        );
      }
      if (live) onStep(null);
    }
    run().catch(() => {
      if (live) onStep(null);
    });
    return () => {
      live = false;
      sample.dispose();
      host.replaceChildren();
    };
  }, [char, data, onStep]);
  return <div className="brushPad examplePad" ref={ref} />;
}
