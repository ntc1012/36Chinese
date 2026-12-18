import { useEffect, useState, useMemo } from "react";
import {
  ArrowLeft,
  Search,
  PenLine,
  Volume2,
  Check,
  ChevronRight,
} from "lucide-react";
import { normalize, keyOf } from "./vocab.mjs";
import "./hanzi.css";

type Radical = {
  id: number;
  char: string;
  name: string;
  meaning: string;
  count: number;
  forms: string;
};
type Info = {
  rad: number;
  hv: string;
  reference?: boolean;
  py: string;
  strokes: number;
  write: boolean;
  trad: string;
};
type Parts = { ids: string; semantic?: string; phonetic?: string };
type Data = {
  radicals: Radical[];
  chars: Record<string, Info>;
  parts: Record<string, Parts>;
};
type Go = (n: number, c?: string) => void;
let request: Promise<Data> | undefined;
function getData() {
  return (request ??= Promise.all(
    ["radicals", "characters", "components"].map(async (name) => {
      const res = await fetch("/" + name + ".json");
      if (!res.ok) throw Error();
      return res.json();
    }),
  )
    .then(([radicals, chars, parts]) => ({ radicals, chars, parts }))
    .catch((e) => {
      request = undefined;
      throw e;
    }));
}
function DataView({ children }: { children: (data: Data) => React.ReactNode }) {
  const [data, load] = useState<Data>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true;
    getData()
      .then((d) => {
        if (live) load(d);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  return data ? (
    children(data)
  ) : failed ? (
    <button
      onClick={() => {
        fail(false);
        retry(attempt + 1);
      }}
    >
      Tải lại dữ liệu chữ Hán
    </button>
  ) : (
    <p>Đang tra chữ…</p>
  );
}
const layouts: Record<string, string> = {
  "⿰": "Trái – phải",
  "⿱": "Trên – dưới",
  "⿲": "Trái – giữa – phải",
  "⿳": "Trên – giữa – dưới",
  "⿴": "Bao quanh",
  "⿵": "Bao từ trên",
  "⿶": "Bao từ dưới",
  "⿷": "Bao từ trái",
  "⿸": "Bao từ trên trái",
  "⿹": "Bao từ trên phải",
  "⿺": "Bao từ dưới trái",
  "⿻": "Đan xen",
};
function breakdown(data: Data, char: string, pick: (c: string) => void) {
  const part = data.parts[char];
  if (!part) return <small>Chưa có phân tách chi tiết cho chữ này.</small>;
  const tokens = Array.from(part.ids);
  let pos = 0;
  function branch(): React.ReactNode {
    const i = pos,
      c = tokens[pos++];
    if (!c) return null;
    if (layouts[c])
      return (
        <div className="hanBranch" key={i}>
          <small>{layouts[c]}</small>
          <div>
            {Array.from({ length: "⿲⿳".includes(c) ? 3 : 2 }, () => branch())}
          </div>
        </div>
      );
    const r =
      (c === "阝"
        ? data.radicals[part.ids.endsWith("阝") ? 162 : 169]
        : c === "月" && data.chars[char].rad === 130
          ? data.radicals[129]
          : null) ||
      data.radicals.find((r) => r.char === c) ||
      data.radicals.find((r) => r.forms.includes(c));
    const role =
      c === part.semantic ? "Gợi nghĩa" : c === part.phonetic ? "Gợi âm" : "";
    return (
      <button
        key={i}
        disabled={!data.chars[c] || c === char}
        onClick={() =>
          pick(c === "阝" || (c === "月" && r?.id === 130) ? r.char : c)
        }
      >
        <span>{c}</span>
        {r?.name || data.chars[c]?.hv?.split(",")[0]}
        {role && <b>{role}</b>}
      </button>
    );
  }
  return branch();
}
function Summary({
  data,
  char,
  pick,
}: {
  data: Data;
  char: string;
  pick: (c: string) => void;
}) {
  const info = data.chars[char],
    r = data.radicals[info.rad - 1];
  return (
    <div className="hanSummary">
      <div>
        <strong>{info.reference ? "Âm Việt tham khảo" : "Hán Việt"}</strong>{" "}
        {info.hv || "Chưa có âm"} · {info.strokes} nét
        {info.trad && " · Phồn thể " + info.trad}
      </div>
      <div>
        <strong>Bộ thủ</strong> {r.char} {r.name} (#{r.id}) · {r.meaning}
      </div>
      {char === r.char && info.strokes !== r.count && (
        <small>
          Bộ gốc có {r.count} nét theo Khang Hy. Mẫu luyện viết dùng{" "}
          {info.strokes} nét.
        </small>
      )}
      {breakdown(data, char, pick)}
    </div>
  );
}
export function WritingAnalysis({ char, go }: { char: string; go: Go }) {
  return (
    <details className="hanInline">
      <summary>Cấu tạo chữ {char} và âm Hán Việt</summary>
      <DataView>
        {(data) =>
          data.chars[char] ? (
            <>
              <Summary data={data} char={char} pick={(c) => go(9, c)} />
              <button onClick={() => go(9, char)}>
                Xem bộ thủ và chữ liên quan <ChevronRight size={16} />
              </button>
            </>
          ) : (
            <p>Chưa có dữ liệu</p>
          )
        }
      </DataView>
    </details>
  );
}
type Props = {
  seed: string;
  go: Go;
  best: Record<string, number>;
  words: string[][];
  speak: (s: string) => void;
  start: (title: string, w: string[][]) => void;
};
export default function Hanzi(props: Props) {
  return <DataView>{(data) => <Explore data={data} {...props} />}</DataView>;
}
function Explore({
  data,
  seed,
  go,
  best,
  words,
  speak,
  start,
}: Props & { data: Data }) {
  const { chars, radicals } = data;
  const [history, set] = useState<string[]>(seed && chars[seed] ? [seed] : []),
    [q, search] = useState(""),
    [count, filter] = useState(0),
    [limit, more] = useState(36);
  const char = history.at(-1),
    info = chars[char],
    r = radicals[info?.rad - 1];
  const indexed = useMemo(() => {
    const hsk = new Set(words.flatMap((w) => Array.from(w[0])));
    return Object.keys(chars).sort(
      (a, b) =>
        Number(hsk.has(b)) - Number(hsk.has(a)) ||
        chars[a].strokes - chars[b].strokes,
    );
  }, [data, words]);
  const input = q.trim(),
    needle = normalize(input);
  const directRad = chars[input]?.rad;
  const matches = radicals.filter(
    (a) =>
      (!count || a.count === count) &&
      (!input ||
        String(a.id) === input ||
        directRad === a.id ||
        (a.char + a.forms).includes(input) ||
        [a.name, a.meaning, chars[a.char].py].some((s) =>
          normalize(s).includes(needle),
        )),
  );
  const direct = Array.from(new Set(Array.from(input).filter((c) => chars[c])));
  const found = direct.length
    ? direct
    : needle && !/^\d+$/.test(input)
      ? indexed.filter(
          (c) =>
            chars[c].hv.split(",").some((v) => normalize(v) === needle) ||
            normalize(chars[c].py) === needle,
        )
      : [];
  function pick(c: string) {
    set([...history, c]);
    more(36);
    window.scrollTo(0, 0);
  }
  function grid(list: string[]) {
    return (
      <>
        <div className="hanGrid">
          {list.slice(0, limit).map((c) => (
            <button key={c} onClick={() => pick(c)}>
              <span>{c}</span>
              {chars[c].py || "Biến thể"}
              {best[c] != null && <Check size={14} />}
            </button>
          ))}
        </div>
        {list.length > limit && (
          <button onClick={() => more(limit + 60)}>
            Xem thêm · còn {list.length - limit} chữ
          </button>
        )}
      </>
    );
  }
  const related = info
    ? indexed.filter((c) => c !== char && chars[c].rad === info.rad)
    : [];
  const examples = char
    ? words.filter((w) => w[0].includes(char)).slice(0, 6)
    : [];
  return (
    <div className="han">
      {info ? (
        <>
          <div className="hanNav">
            <button
              onClick={() => {
                set(history.slice(0, -1));
                more(36);
                window.scrollTo(0, 0);
              }}
            >
              <ArrowLeft size={16} />
              {history.length > 1 ? "Quay lại" : "214 bộ thủ"}
            </button>
            {history.length > 1 && (
              <button
                onClick={() => {
                  set([]);
                  more(36);
                  window.scrollTo(0, 0);
                }}
              >
                Tất cả bộ thủ
              </button>
            )}
          </div>
          <div className="hanCard">
            <div className="hanMain">
              <span>{char}</span>
              <div>
                <h2>{info.py || "Biến thể"}</h2>
                {info.py && (
                  <button aria-label="Nghe phát âm" onClick={() => speak(char)}>
                    <Volume2 size={19} />
                  </button>
                )}
                <small>
                  {best[char] != null
                    ? "Đã viết · " + best[char] + " lần sai"
                    : info.write
                      ? "Chưa luyện viết"
                      : "Chưa có mẫu nét"}
                </small>
              </div>
              {info.write && (
                <button className="primary" onClick={() => go(6, char)}>
                  <PenLine size={17} />
                  Luyện viết
                </button>
              )}
            </div>
            <Summary data={data} char={char} pick={pick} />
            <div className="hanForms">
              Dạng bộ {r.name}{" "}
              {Array.from(r.char + r.forms).map((c) => (
                <button
                  key={c}
                  disabled={!chars[c] || char === c}
                  onClick={() => pick(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            {(r.id === 163 || char === "阝") && (
              <small>阝 ở bên phải là bộ ấp, như trong 都.</small>
            )}
            {r.id === 170 && (
              <small>阝 ở bên trái là bộ phụ, như trong 院.</small>
            )}
          </div>
          {!!examples.length && (
            <>
              <h2>Từ trong kho HSK</h2>
              <div className="hanExamples">
                {examples.map((w) => (
                  <button
                    key={keyOf(w)}
                    onClick={() => start("Từ chứa " + char, [w])}
                  >
                    <b>{w[0]}</b> {w[1]}
                    <small>{w[2]}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          {!!related.length && (
            <>
              <h2>
                Cùng bộ {r.char} · {related.length} chữ
              </h2>
              {grid(related)}
            </>
          )}
        </>
      ) : (
        <>
          <div className="hanIntro">
            <div>
              <h2>214 bộ thủ Khang Hy</h2>
              <p>Chọn một bộ hoặc nhập chữ để xem cấu tạo và luyện viết.</p>
            </div>
            <span lang="zh">部首</span>
          </div>
          <div className="hanFilters">
            <label>
              <Search size={17} />
              <input
                type="search"
                value={q}
                placeholder="Hán tự, số bộ, tên bộ, âm Hán Việt hoặc Pinyin"
                aria-label="Tra bộ thủ và chữ Hán"
                onChange={(e) => {
                  search(e.target.value);
                  more(36);
                }}
              />
            </label>
            <select
              value={count}
              aria-label="Số nét bộ gốc"
              onChange={(e) => filter(Number(e.target.value))}
            >
              <option value={0}>Tất cả số nét</option>
              {Array.from({ length: 17 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} nét
                </option>
              ))}
            </select>
          </div>
          {!!found.length && (
            <>
              <h2>Tra chữ · {found.length}</h2>
              {grid(found)}
            </>
          )}
          <h2>Bộ thủ · {matches.length}/214</h2>
          <div className="hanRadicals">
            {matches.map((a) => (
              <button key={a.id} onClick={() => pick(a.char)}>
                <span>{a.char}</span>
                <div>
                  <small>
                    #{a.id} · {a.count} nét
                  </small>
                  <strong>
                    {a.name} {a.forms}
                  </strong>
                  <small>{a.meaning}</small>
                </div>
                {best[a.char] != null && <Check size={15} />}
              </button>
            ))}
          </div>
          {!matches.length && !found.length && (
            <p>Không có kết quả. Thử nhập một chữ Hán hoặc bỏ lọc số nét.</p>
          )}
        </>
      )}
      <small className="hanSource">
        Âm Hán Việt mang tính tham khảo, có thể thay đổi theo ngữ cảnh. Sơ đồ mô
        tả hình thể chữ hiện tại.{" "}
        <a href="/hanzi-sources.txt" target="_blank" rel="noreferrer">
          Nguồn dữ liệu và giấy phép
        </a>
      </small>
    </div>
  );
}
