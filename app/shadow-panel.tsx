import { useState, useRef, useEffect } from "react";
import {
  Mic,
  Volume2,
  Headphones,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Square,
  AudioLines,
} from "lucide-react";
import topics from "./translation.json";
import { pairs, syllables, markTone, audioName } from "./pinyin.mjs";
import { pitch } from "./pitch.mjs";
import "./shadow.css";

type Sample = {
  id: string;
  zh: string;
  pinyin: string;
  vi: string;
  url?: string;
  tone?: number;
};
type Trace = ReturnType<typeof pitch>;
type Props = { progress: Record<string, string>; pass: (id: string) => void };
const tips = [
  "Giữ đều ở quãng cao, tránh hạ giọng cuối âm.",
  "Bắt đầu ở quãng giữa rồi nâng giọng rõ ở cuối.",
  "Khi đọc riêng, hạ xuống thấp rồi nhấc giọng lên.",
  "Bắt đầu cao rồi hạ nhanh và dứt khoát.",
];
const phrases: Sample[] = pairs.map(([zh, pinyin, , vi]) => ({
  id: "pair-" + zh,
  zh: String(zh),
  pinyin: String(pinyin),
  vi: String(vi),
  url: "/pinyin/" + encodeURIComponent(zh) + ".mp3",
}));
export default function Shadowing({ progress, pass }: Props) {
  const [mode, choose] = useState(0),
    [index, select] = useState(0),
    [base, setBase] = useState("ma"),
    [topic, setTopic] = useState(0);
  const [slow, speed] = useState(false),
    [hint, toggle] = useState(true);
  const list: Sample[] =
    mode === 0
      ? [1, 2, 3, 4].map((tone) => ({
          tone,
          id: base + tone,
          zh: markTone(base, tone),
          pinyin: "Thanh " + tone,
          vi: tips[tone - 1],
          url: "/pinyin/" + audioName(base, tone) + ".mp3",
        }))
      : mode === 1
        ? phrases
        : topics[topic].items.map((item) => ({
            ...item,
            id: "say-" + item.zh,
          }));
  const sample = list[index];
  return (
    <section className="shadowLab">
      <div className="shRow">
        <h2>Shadowing · Luyện nói</h2>
        <span>
          {list.filter((s) => progress[s.id]).length}/{list.length} mẫu đã luyện
        </span>
      </div>
      <div className="shRow">
        <div className="shGroup">
          {["Âm tiết", "Cụm từ", "Hội thoại"].map((name, i) => (
            <button
              key={name}
              aria-pressed={mode === i}
              onClick={() => {
                if (i !== mode) {
                  choose(i);
                  select(0);
                }
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {mode === 0 ? (
          <select
            aria-label="Âm tiết"
            value={base}
            onChange={(e) => setBase(e.target.value)}
          >
            {syllables.map(({ base }) => (
              <option key={base}>{base}</option>
            ))}
          </select>
        ) : mode === 2 ? (
          <select
            aria-label="Chủ đề"
            value={topic}
            onChange={(e) => {
              setTopic(+e.target.value);
              select(0);
            }}
          >
            {topics.map((t, i) => (
              <option value={i} key={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        ) : null}
        <select
          aria-label="Chọn mẫu"
          value={index}
          onChange={(e) => select(+e.target.value)}
        >
          {list.map((s, i) => (
            <option value={i} key={s.id}>
              {progress[s.id] ? "✓ " : ""}
              {i + 1}. {s.zh}
            </option>
          ))}
        </select>
      </div>
      <div className="shCard">
        <div className="shRow">
          <button
            aria-label="Mẫu trước"
            onClick={() => select((index + list.length - 1) % list.length)}
          >
            <ChevronLeft />
          </button>
          <strong>
            {progress[sample.id] ? "✓ Đã luyện · " : ""}
            {index + 1} / {list.length}
          </strong>
          <button
            aria-label="Mẫu sau"
            onClick={() => select((index + 1) % list.length)}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="shText" lang={mode ? "zh" : "zh-Latn"}>
          {sample.zh}
        </div>
        {(hint || !mode) && (
          <>
            <b>{sample.pinyin}</b>
            <p>{sample.vi}</p>
          </>
        )}
        <div className="shGroup">
          {!!mode && (
            <button aria-pressed={hint} onClick={() => toggle(!hint)}>
              {hint ? "Ẩn" : "Hiện"} gợi ý
            </button>
          )}
          <button aria-pressed={slow} onClick={() => speed(!slow)}>
            Tốc độ mẫu ×{slow ? "0.75" : "1"}
          </button>
        </div>
        <Studio
          key={sample.id}
          sample={sample}
          slow={slow}
          pass={pass}
          done={!!progress[sample.id]}
        />
      </div>
      <p>
        Bản ghi chỉ nằm trong bộ nhớ của trang và mất khi chuyển mẫu hoặc rời
        bài. Chỉ tiến độ được lưu. Mỗi mẫu có cao độ đo được lần đầu nhận 5 XP.
      </p>
    </section>
  );
}

async function analyze(data: Blob) {
  const context = new OfflineAudioContext(1, 1, 16000);
  const decoded = await context.decodeAudioData(await data.arrayBuffer());
  return pitch(decoded.getChannelData(0), decoded.sampleRate);
}

function Studio({
  sample,
  slow,
  pass,
  done,
}: {
  sample: Sample;
  slow: boolean;
  pass: Props["pass"];
  done: boolean;
}) {
  const [status, set] = useState(""),
    [error, warn] = useState(""),
    [left, count] = useState(15);
  const [model, reference] = useState<Trace | undefined>(undefined),
    [mine, result] = useState<Trace>(null);
  const [clip, save] = useState("");
  const active = useRef<AbortController>(null),
    rec = useRef<MediaRecorder>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    if (sample.url)
      fetch(sample.url, { signal })
        .then((r) => r.blob())
        .then(analyze)
        .then((trace) => {
          if (!signal.aborted) reference(trace);
        })
        .catch(() => {
          if (!signal.aborted) reference(null);
        });
    function leave() {
      active.current?.abort();
      set("");
    }
    function hide() {
      if (document.hidden) leave();
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      controller.abort();
      active.current?.abort();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
    };
  }, [sample.url]);
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );

  async function run(action: "model" | "listen" | "both" | "record" | "echo") {
    const controller = new AbortController();
    active.current = controller;
    const { signal } = controller;
    const cleanup = (fn: () => void) =>
      signal.addEventListener("abort", fn, { once: true });
    warn("");
    const audio = new Audio();
    async function play(self = false) {
      set(self ? "Đang phát bản ghi" : "Đang phát mẫu");
      await new Promise<void>((resolve, reject) => {
        cleanup(reject);
        const timeout = window.setTimeout(reject, 30000);
        cleanup(() => clearTimeout(timeout));
        const end = () => {
          clearTimeout(timeout);
          resolve();
        };
        if (self || sample.url) {
          audio.src = self ? clip : sample.url;
          audio.playbackRate = !self && slow ? 0.75 : 1;
          audio.onended = end;
          audio.onerror = reject;
          cleanup(() => audio.pause());
          audio.play().catch(reject);
        } else {
          const voice = new SpeechSynthesisUtterance(sample.zh);
          voice.lang = "zh-CN";
          voice.rate = slow ? 0.75 : 1;
          voice.onend = end;
          voice.onerror = reject;
          cleanup(() => speechSynthesis.cancel());
          speechSynthesis.speak(voice);
        }
      });
      signal.throwIfAborted();
    }
    let message =
      "Không phát được âm thanh. Kiểm tra loa và giọng tiếng Trung trên thiết bị.";
    try {
      if (action === "model" || action === "both") await play();
      if (action === "listen" || action === "both") await play(true);
      if (action !== "record" && action !== "echo") return;
      set("Đang xin quyền micro");
      message =
        "Cần trình duyệt hỗ trợ ghi âm, kết nối HTTPS và quyền dùng micro.";
      if (!window.MediaRecorder) throw Error();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream.getTracks().forEach((track) => track.stop());
      if (signal.aborted) {
        release();
        return;
      }
      cleanup(release);
      if (action === "echo") {
        stream.getAudioTracks().forEach((track) => (track.enabled = false));
        message = "Không phát được mẫu. Bạn có thể chọn Ghi âm trực tiếp.";
        await play();
        signal.throwIfAborted();
        stream.getAudioTracks().forEach((track) => (track.enabled = true));
      }
      message = "Ghi âm thất bại. Kiểm tra micro và thử lại.";
      const recorder = new MediaRecorder(stream);
      rec.current = recorder;
      const data = await new Promise<Blob>((resolve, reject) => {
        const parts: Blob[] = [];
        recorder.ondataavailable = (e) => parts.push(e.data);
        recorder.onerror = reject;
        recorder.onstop = () =>
          resolve(new Blob(parts, { type: recorder.mimeType }));
        recorder.start();
        set("Đang ghi");
        count(15);
        const timer = setInterval(() => count((t) => Math.max(0, t - 1)), 1000);
        const limit = setTimeout(() => {
          if (recorder.state === "recording") recorder.stop();
        }, 15000);
        cleanup(() => {
          clearInterval(timer);
          clearTimeout(limit);
          if (recorder.state === "recording") recorder.stop();
          reject();
        });
      });
      release();
      signal.throwIfAborted();
      if (!data.size) throw Error();
      save(URL.createObjectURL(data));
      result(null);
      set("Đang phân tích");
      message =
        "Không đọc được cao độ trên thiết bị này. Bạn vẫn có thể nghe bản ghi.";
      const trace = await analyze(data);
      signal.throwIfAborted();
      result(trace);
      if (!trace)
        warn(
          "Chưa đo được cao độ ổn định. Hãy nói rõ hơn ở nơi yên tĩnh rồi ghi lại.",
        );
      else if (!done) pass(sample.id);
    } catch {
      if (!signal.aborted) warn(message);
    } finally {
      if (active.current === controller) {
        controller.abort();
        active.current = null;
        set("");
      }
    }
  }
  return (
    <>
      <div className="shGroup shActions">
        {status ? (
          <button
            className="shMain"
            onClick={() => {
              if (status === "Đang ghi" && rec.current?.state === "recording")
                rec.current.stop();
              else {
                active.current?.abort();
                set("");
              }
            }}
          >
            <Square size={16} />
            {status === "Đang ghi" ? "Dừng ghi · " + left + "s" : "Dừng"}
          </button>
        ) : (
          <>
            <button onClick={() => run("model")}>
              <Volume2 />
              Nghe mẫu
            </button>
            <button className="shMain" onClick={() => run("echo")}>
              <AudioLines />
              Nghe rồi nhại
            </button>
            <button onClick={() => run("record")}>
              <Mic />
              {clip ? "Ghi lại" : "Ghi âm"}
            </button>
          </>
        )}
      </div>
      <div role="status">
        {error ||
          status ||
          "Chọn Nghe rồi nhại. Khi mẫu kết thúc, micro tự ghi tối đa 15 giây."}
      </div>
      {clip && (
        <div className="shGroup">
          <button disabled={!!status} onClick={() => run("listen")}>
            <Headphones />
            Nghe mình
          </button>
          <button disabled={!!status} onClick={() => run("both")}>
            Mẫu → Tôi
          </button>
          <button
            disabled={!!status}
            onClick={() => {
              save("");
              result(null);
              warn("");
            }}
          >
            <Trash2 size={17} />
            Xóa
          </button>
        </div>
      )}
      <Chart model={model} mine={mine} sample={sample} />
    </>
  );
}

function Chart({
  model,
  mine,
  sample,
}: {
  model: Trace;
  mine: Trace;
  sample: Sample;
}) {
  function line(trace: Trace) {
    return trace.curve
      .map((v, i) =>
        v === null
          ? ""
          : (trace.curve[i - 1] == null ? "M" : "L") +
            (10 + (480 * i) / (trace.curve.length - 1)).toFixed(1) +
            " " +
            (80 - 6 * Math.max(-12, Math.min(12, v))).toFixed(1),
      )
      .join(" ");
  }
  return (
    <div className="shChart">
      <div className="shRow">
        <strong>Cao độ thanh điệu</strong>
        <small>
          {sample.url ? (
            <a href="/pinyin/NOTICE.txt" target="_blank" rel="noreferrer">
              Audio-CMN
            </a>
          ) : (
            "Giọng đọc thiết bị"
          )}
        </small>
      </div>
      <div className="shGroup">
        {model && (
          <b style={{ color: "var(--green)" }}>━ Mẫu · {model.center} Hz</b>
        )}
        <b style={{ color: "var(--red)" }}>
          ━ Tôi {mine && "· " + mine.center + " Hz"}
        </b>
      </div>
      {sample.url && model === null && (
        <p>Không đo được cao độ mẫu này. Bạn vẫn có thể nghe so sánh.</p>
      )}
      {model || mine ? (
        <svg
          viewBox="0 0 500 160"
          role="img"
          aria-label="Đường cao độ tương đối từ đầu đến cuối bản ghi"
        >
          {[20, 50, 80, 110, 140].map((y) => (
            <path
              key={y}
              stroke="var(--muted)"
              opacity=".35"
              strokeDasharray={y === 80 ? "" : "4 5"}
              d={"M10 " + y + "H490"}
            />
          ))}
          {model && <path stroke="var(--green)" d={line(model)} />}
          {mine && <path stroke="var(--red)" d={line(mine)} />}
        </svg>
      ) : (
        <p>Ghi âm để xem cao độ của bạn.</p>
      )}
      {sample.tone && mine && (
        <p>
          <strong>Giọng bạn {mine.trend}.</strong>{" "}
          {model && "Mẫu " + model.trend + ". "}
          {sample.vi}
        </p>
      )}
      {!sample.url && (
        <p>
          Giọng đọc thiết bị chỉ hỗ trợ nghe so sánh. Biểu đồ hiển thị giọng của
          bạn.
        </p>
      )}
      <small>
        Đường giữa là cao độ trung vị của từng giọng (Hz). Thời lượng được co
        giãn cho vừa khung. Khoảng trống là đoạn chưa đo được. Biểu đồ chỉ để
        tham khảo, không chấm đúng sai.
      </small>
    </div>
  );
}
