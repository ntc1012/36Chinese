import { useEffect, useMemo, useState } from "react";
import type { CharacterJson } from "hanzi-writer";
import {
  Check,
  Search,
  Volume2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { WritingAnalysis } from "./hanzi";
import Practice from "./brush";
import { bucket, hanzi, starters, writingIndex } from "./writing.mjs";
import { bands, searchWords, indexWords } from "./vocab.mjs";
import "./writing.css";
type Props = {
  go: (n: number, c?: string) => void;
  catalog: ReturnType<typeof indexWords>;
  saved: string[];
  best: Record<string, number>;
  seed: string;
  finish: (c: string, errors: number) => void;
  speak: (text: string) => void;
};
export default function Writing({
  go,
  catalog,
  saved,
  best,
  seed,
  finish,
  speak,
}: Props) {
  const [index, setIndex] = useState<Record<string, number> | null>(null);
  const [issue, report] = useState(false),
    [retry, attempt] = useState(0);
  const [group, filter] = useState(seed ? "word" : "basic");
  const [query, search] = useState("");
  const [selected, select] = useState(hanzi(seed)[0] || "人");
  const [page, turn] = useState(0);
  const info = useMemo(() => writingIndex(catalog.all), [catalog]);
  useEffect(() => {
    const controller = new AbortController();
    report(false);
    fetch("/strokes/index.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((r) => setIndex(r.characters))
      .catch(() => {
        if (!controller.signal.aborted) report(true);
      });
    return () => controller.abort();
  }, [retry]);
  const items = useMemo(() => {
    if (!index) return [];
    let list: string[];
    const raw = query.trim();
    if (raw) {
      const chars = hanzi(raw);
      list = chars.length
        ? chars
        : hanzi(
            searchWords(catalog, catalog.all, raw)
              .map((w: string[]) => w[0])
              .join(""),
          );
    } else if (group === "word") list = hanzi(seed);
    else if (group === "basic") list = starters;
    else if (group === "saved")
      list = hanzi(saved.map((k) => catalog.byId.get(k)?.[0] || "").join(""));
    else if (group === "done") list = Object.keys(best);
    else if (group === "all")
      list = Object.keys(index).sort((a, b) => index[a] - index[b]);
    else
      list = Array.from(info.keys()).filter((c) => info.get(c).band === group);
    return list.filter((c) => index[c]);
  }, [query, group, index, catalog, saved, best, info, seed]);
  if (issue)
    return (
      <div className="empty">
        Không tải được danh sách chữ.
        <button onClick={() => attempt((n) => n + 1)}>Thử lại</button>
      </div>
    );
  if (!index) return <p>Đang mở vở luyện viết…</p>;
  const active = items.includes(selected) ? selected : items[0];
  const pos = items.indexOf(active);
  const next = items[pos + 1];
  const row = info.get(active)?.word;
  const completed = items.filter((c) => best[c] != null).length;
  const visible = items.slice(page * 20, page * 20 + 20);
  function pick(c: string) {
    select(c);
    turn(Math.floor(items.indexOf(c) / 20));
  }
  function reset() {
    turn(0);
    select("");
  }
  return (
    <div className="writing">
      <div className="writeSearch">
        <label>
          <Search size={18} />
          <input
            type="search"
            aria-label="Tìm chữ để viết"
            placeholder="Chữ Hán, Pinyin, nghĩa Việt"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              reset();
            }}
          />
        </label>
        <select
          aria-label="Bộ chữ"
          value={query ? "search" : group}
          onChange={(e) => {
            filter(e.target.value);
            search("");
            reset();
          }}
        >
          {query && (
            <option value="search" disabled>
              Kết quả tìm
            </option>
          )}
          {seed && <option value="word">{seed}</option>}
          <option value="basic">Chữ cơ bản</option>
          {bands.map((n) => (
            <option key={n} value={n}>
              HSK {n}
            </option>
          ))}
          <option value="saved">Sổ từ</option>
          <option value="done">Đã viết</option>
          <option value="all">Tất cả chữ</option>
        </select>
      </div>
      {!active ? (
        <div className="table empty">
          {query
            ? "Không tìm thấy mẫu nét phù hợp."
            : group === "saved"
              ? "Hãy lưu từ vào sổ để luyện viết từng chữ."
              : group === "done"
                ? "Hoàn thành một chữ để xem lại ở đây."
                : "Chưa có chữ trong nhóm này."}
          <button
            onClick={() => {
              search("");
              filter("basic");
              reset();
            }}
          >
            Mở chữ cơ bản
          </button>
        </div>
      ) : (
        <>
          <div className="writeCard">
            <div className="characterHead">
              <strong lang="zh">{active}</strong>
              <div>
                <h2>
                  {row
                    ? row[0] === active
                      ? row[1]
                      : row[0] + " · " + row[1]
                    : active + " · " + index[active] + " nét"}
                </h2>
                <small>{row ? row[2] : "Luyện viết theo thứ tự nét"}</small>
              </div>
              <button
                aria-label="Nghe phát âm"
                onClick={() => speak(row?.[0] || active)}
              >
                <Volume2 size={20} />
              </button>
              <div className="neighbors">
                <button
                  disabled={pos <= 0}
                  onClick={() => pick(items[pos - 1])}
                  aria-label="Chữ trước"
                >
                  <ChevronLeft size={18} />
                </button>
                {pos + 1} / {items.length}
                <button
                  disabled={!next}
                  onClick={() => pick(next)}
                  aria-label="Chữ sau"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <WritingAnalysis char={active} go={go} />
            <Board
              key={active}
              char={active}
              next={next}
              advance={() => pick(next)}
              best={best[active]}
              finish={(n) => finish(active, n)}
            />
          </div>
          <div className="row charCounter">
            <strong>
              Đã viết {completed} / {items.length} chữ
            </strong>
            {items.length > 20 && (
              <div className="neighbors">
                <button
                  aria-label="Nhóm trước"
                  disabled={!page}
                  onClick={() => turn(page - 1)}
                >
                  <ChevronLeft size={17} />
                </button>
                {page + 1} / {Math.ceil(items.length / 20)}
                <button
                  aria-label="Nhóm sau"
                  disabled={(page + 1) * 20 >= items.length}
                  onClick={() => turn(page + 1)}
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            )}
          </div>
          <div className="characters">
            {visible.map((c) => (
              <button
                key={c}
                lang="zh"
                aria-pressed={active === c}
                onClick={() => pick(c)}
              >
                {c}
                {best[c] != null && <Check size={13} />}
              </button>
            ))}
          </div>
        </>
      )}
      <small className="credit">
        Nhóm HSK tính theo lần đầu chữ xuất hiện trong kho từ. Kiểm tra nét mang
        tính tham khảo. <a href="https://hanziwriter.org/">Hanzi Writer</a> ·{" "}
        <a href="https://github.com/chanind/hanzi-writer-data">Dữ liệu nét</a> ©
        Arphic Technology 1999 ·{" "}
        <a href="/strokes/ARPHICPL.TXT">Arphic Public License</a>.
      </small>
    </div>
  );
}
function Board(props: Omit<React.ComponentProps<typeof Practice>, "data">) {
  const { char } = props;
  const [data, load] = useState<CharacterJson | null>(null);
  const [error, fail] = useState(false),
    [retry, bump] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetch("/strokes/" + bucket(char) + ".json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((bundle) => {
        if (!bundle[char]) throw Error();
        load(bundle[char]);
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [char, retry]);
  if (error)
    return (
      <div className="empty">
        Không tải được mẫu nét.
        <button onClick={() => bump((n) => n + 1)}>Thử lại</button>
      </div>
    );
  return data ? (
    <Practice {...props} data={data} />
  ) : (
    <div className="waitingInk">Đang tải mẫu nét…</div>
  );
}
