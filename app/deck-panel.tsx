import { ListenList } from "./listen";
import { useState } from "react";
import {
  ArrowLeft,
  Plus,
  Volume2,
  Star,
  Archive,
  ArchiveRestore,
  Pencil,
  Trash2,
  Layers,
  BookOpen,
  Search,
  ChevronRight,
} from "lucide-react";
import { topics, importRows } from "./decks.mjs";
import { apply, MAX_PROGRESS_BYTES, progressBytes } from "./sync.mjs";
import { useModal } from "./modal-dialog";
import { indexWords, normalize, keyOf, searchWords } from "./vocab.mjs";
import type { Progress, Deck, DeckChange, EntryInfo } from "./account";
import { parseText, readFile, download } from "./deck-files";
import "./decks.css";
type Props = {
  index: ReturnType<typeof indexWords>;
  p: Progress;
  change: (c: DeckChange) => void;
  start: (name: string, rows: string[][], mode?: "flashcard" | "active") => void;
  speak: (s: string, pin?: string) => void;
  notify: (s: string) => void;
};
const uid = () => crypto.randomUUID();
export default function DeckPanel(props: Props) {
  const { p, change, index } = props;
  const [selected, select] = useState(""),
    [name, setName] = useState(""),
    [q, search] = useState("");
  const decks = p.decks || {};
  const topic = selected.startsWith("topic-");
  const deck: Deck = topic
    ? topics[Number(selected.slice(6))]
    : decks[selected];
  function open(id: string) {
    select(id);
    window.scrollTo(0, 0);
  }
  function create(title: string, items: Deck["items"] = {}) {
    const id = uid();
    change({ type: "deck", id, create: true, name: title, items, add: true });
    setName("");
    open(id);
  }
  function tiles(list: [string, Deck][]) {
    const query = normalize(q);
    return (
      <div className="deckTiles">
        {list
          .filter(
            ([, d]) =>
              normalize(d.name).includes(query) ||
              (query &&
                searchWords(
                  index,
                  Object.keys(d.items)
                    .map((k) => index.byId.get(k))
                    .filter(Boolean),
                  q,
                ).length),
          )
          .map(([id, d]) => {
            const ids = Object.keys(d.items),
              done = ids.filter((k) => p.cards[k]).length;
            return (
              <button key={id} onClick={() => open(id)}>
                <span lang="zh">
                  {"symbol" in d ? String(d.symbol) : <Layers size={23} />}
                </span>
                <div>
                  <strong>{d.name}</strong>
                  <small>
                    {done}/{ids.length} từ đã học
                  </small>
                  <progress value={done} max={ids.length || 1} />
                </div>
                <ChevronRight size={16} />
              </button>
            );
          })}
      </div>
    );
  }
  return (
    <div className="decks">
      {deck ? (
        <Contents
          key={selected}
          {...props}
          deck={deck}
          id={selected}
          topic={topic}
          back={() => open("")}
          copy={() => create(deck.name, deck.items)}
        />
      ) : (
        <>
          <div className="deckIntro">
            <div>
              <h2>Bộ từ của tôi</h2>
              <p>Tạo bộ riêng hoặc sao chép một chủ đề bên dưới.</p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim()) create(name.trim());
              }}
            >
              <input
                maxLength={70}
                aria-label="Tên bộ mới"
                placeholder="Ví dụ: Tiếng Trung đi làm"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="primary" disabled={!name.trim()}>
                <Plus size={17} />
                Tạo bộ
              </button>
            </form>
          </div>
          <label>
            <Search size={18} />
            <input
              value={q}
              onChange={(e) => search(e.target.value)}
              placeholder="Tìm tên bộ, chữ Hán, Pinyin hoặc nghĩa Việt"
            />
          </label>
          {Object.keys(decks).length > 0 && tiles(Object.entries(decks))}
          <h2>Học theo chủ đề</h2>
          {tiles(topics.map((d, i) => ["topic-" + i, d]))}
        </>
      )}
    </div>
  );
}
function Contents({
  deck,
  id,
  topic,
  back,
  copy,
  index,
  p,
  change,
  start,
  speak,
  notify,
}: Props & {
  deck: Deck;
  id: string;
  topic: boolean;
  back: () => void;
  copy: () => void;
}) {
  const [panel, set] = useState(""),
    [q, search] = useState(""),
    [filter, choose] = useState("active"),
    [limit, more] = useState(30),
    [results, extend] = useState(40),
    [lookup, find] = useState(""),
    [text, fill] = useState(""),
    [editing, edit] = useState(""),
    [loading, busy] = useState(false);
  const { askConfirm, askPrompt } = useModal();
  const send = (c: Omit<DeckChange, "id" | "type">) => {
    const event: DeckChange = { ...c, type: "deck", id };
    if (!c.remove && progressBytes(apply(p, event)) > MAX_PROGRESS_BYTES) {
      notify(
        "Dữ liệu sắp chạm giới hạn 2 MB nên chưa thể thêm. Hãy bớt ghi chú hoặc xóa bớt bộ từ tự nhập.",
      );
      return false;
    }
    change(event);
    return true;
  };
  const patch = (k: string, value: EntryInfo | null) =>
    send({ items: { [k]: value } });
  const items = deck.items,
    ids = Object.keys(items);
  const rows: string[][] = ids.map((k) => index.byId.get(k)).filter(Boolean);
  function card(w: string[]) {
    const result = w.slice();
    result[8] = items[keyOf(w)].note || "";
    return result;
  }
  const matches = searchWords(index, rows, q).filter((w) => {
    const k = keyOf(w),
      item = items[k];
    if (filter === "archive") return item.archived;
    if (item.archived) return false;
    if (filter === "hard") return item.hard;
    if (filter === "new") return !p.cards[k];
    if (filter === "due") return p.cards[k]?.due <= Date.now();
    return true;
  });
  const modes = [
    ["find", "Kho HSK"],
    ["saved", "Sổ từ"],
    ["manual", "Tự nhập"],
    ["bulk", "Nhập danh sách"],
  ];
  function toggle(value: string) {
    edit("");
    set(panel === value ? "" : value);
    find("");
  }
  function add(data: unknown[][]) {
    if (data.length > 501) {
      notify("Vui lòng chia thành các tệp tối đa 500 từ.");
      return;
    }
    const result = importRows(data, index, items, uid);
    const count = Object.keys(result.additions).length;
    if (result.errors.length) {
      notify(
        "Chưa nhập. Kiểm tra dòng " +
          result.errors.slice(0, 6).join(", ") +
          ". Cần chữ Hán, Pinyin và nghĩa Việt.",
      );
      return;
    }
    if (count) {
      if (!send({ add: true, items: result.additions })) return;
      fill("");
      search("");
      choose("active");
      set("");
    }
    notify(
      "Đã thêm " + count + " từ · Bỏ qua " + result.duplicates + " từ trùng",
    );
  }
  async function save(xlsx: boolean) {
    try {
      await download(
        deck.name,
        rows.map((w) => {
          const item = items[keyOf(w)];
          return [
            ...w.slice(0, 3),
            item.note || "",
            item.hard ? "1" : "0",
            item.archived ? "1" : "0",
          ];
        }),
        xlsx,
      );
    } catch {
      notify("Không xuất được tệp. Hãy thử lại.");
    }
  }
  const candidates =
    panel === "find"
      ? index.all
      : panel === "saved"
        ? p.saved
            .map((k) => index.byId.get(k))
            .filter((w) => w && !keyOf(w).startsWith("own:"))
        : [];
  const choices = searchWords(index, candidates, lookup);
  const editingWord = items[editing];
  const showFields = !editingWord || editingWord.custom;
  return (
    <>
      <button onClick={back}>
        <ArrowLeft size={17} />
        Tất cả bộ từ
      </button>
      <div className="deckIntro">
        <div>
          <h2>{deck.name}</h2>
          <p>
            {ids.filter((k) => p.cards[k]).length}/{ids.length} từ đã học
          </p>
        </div>
        <div className="deckActions">
          {topic ? (
            <button className="primary" onClick={copy}>
              <Plus size={16} />
              Sao chép vào bộ của tôi
            </button>
          ) : (
            <>
              <button
                onClick={async () => {
                  const name = await askPrompt("Đổi tên bộ từ", deck.name, 70);
                  if (name) send({ name: name.slice(0, 70) });
                }}
              >
                <Pencil size={15} />
                Đổi tên
              </button>
              <button
                onClick={async () => {
                  if (
                    await askConfirm(
                      "Xóa bộ “" +
                        deck.name +
                        "” và các từ tự nhập trong bộ? Lịch ôn HSK vẫn được giữ.",
                      "Xóa bộ",
                    )
                  ) {
                    send({ remove: true });
                    back();
                  }
                }}
              >
                <Trash2 size={15} />
                Xóa bộ
              </button>
            </>
          )}
          {!!rows.length && (
            <>
              <button onClick={() => save(false)}>Xuất CSV</button>
              <button onClick={() => save(true)}>Excel</button>
            </>
          )}
        </div>
      </div>
      {!topic && (
        <>
          <div className="deckActions">
            <b>Thêm từ</b>
            {modes.map(([key, title]) => (
              <button
                key={key}
                aria-pressed={panel === key}
                onClick={() => toggle(key)}
              >
                {title}
              </button>
            ))}
          </div>
          {panel && (
            <div className="deckForm">
              {["find", "saved"].includes(panel) && (
                <>
                  <input
                    autoFocus
                    placeholder="Tìm Hán tự, Pinyin, nghĩa Việt"
                    value={lookup}
                    onChange={(e) => find(e.target.value)}
                  />
                  <div className="deckMatches">
                    {choices.slice(0, results).map((w) => {
                      const k = keyOf(w);
                      return (
                        <button
                          key={k}
                          disabled={!!items[k]}
                          onClick={() => {
                            send({ add: true, items: { [k]: {} } });
                            choose("active");
                            search("");
                          }}
                        >
                          <span>
                            {w[0]} · {w[1]} · {w[2]}
                          </span>
                          {items[k] ? "✓" : <Plus size={18} />}
                        </button>
                      );
                    })}
                    {choices.length > results && (
                      <button onClick={() => extend(results + 40)}>
                        Xem thêm kết quả
                      </button>
                    )}
                  </div>
                </>
              )}
              {panel === "bulk" && (
                <>
                  <p>
                    Dán từ Excel hoặc nhập CSV, XLSX (trang đầu, tối đa 2 MB).
                    Mỗi dòng gồm chữ Hán, Pinyin, nghĩa Việt và ghi chú tùy
                    chọn. Với từ đã có trong kho, có thể chỉ nhập chữ Hán.
                  </p>
                  <textarea
                    rows={5}
                    value={text}
                    onChange={(e) => fill(e.target.value)}
                    placeholder={"你好\n奶茶,nǎichá,Trà sữa"}
                  />
                  <div className="deckActions">
                    <button
                      className="primary"
                      disabled={loading || !text.trim()}
                      onClick={() => {
                        try {
                          add(parseText(text));
                        } catch {
                          notify("Kiểm tra dấu phân cách và dấu ngoặc kép.");
                        }
                      }}
                    >
                      Nhập danh sách
                    </button>
                    <input
                      aria-label="Nhập từ tệp"
                      type="file"
                      accept=".csv,.xlsx,.txt,.tsv"
                      disabled={loading}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        busy(true);
                        try {
                          add(await readFile(file));
                        } catch {
                          notify(
                            "Không đọc được tệp. Kiểm tra định dạng và kích thước.",
                          );
                        } finally {
                          busy(false);
                        }
                      }}
                    />
                  </div>
                </>
              )}
              {panel === "manual" && (
                <form
                  key={editing}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    const values = ["h", "p", "vi", "note"].map((k) =>
                      String(data.get(k) || "").trim(),
                    );
                    if (
                      showFields &&
                      (!values.slice(0, 3).every(Boolean) ||
                        !/\p{Script=Han}/u.test(values[0]))
                    ) {
                      notify("Hãy nhập chữ Hán, Pinyin và nghĩa Việt.");
                      return;
                    }
                    if (!editing) add([values]);
                    else if (
                      patch(editing, {
                        note: values[3],
                        ...(showFields ? { custom: values.slice(0, 3) } : {}),
                      })
                    ) {
                      set("");
                      edit("");
                    }
                  }}
                >
                  {showFields ? (
                    ["h", "p", "vi"].map((n, i) => (
                      <input
                        key={n}
                        name={n}
                        required
                        maxLength={[60, 160, 400][i]}
                        defaultValue={editingWord?.custom?.[i]}
                        placeholder={
                          ["Chữ Hán", "Pinyin", "Nghĩa tiếng Việt"][i]
                        }
                      />
                    ))
                  ) : (
                    <b>{index.byId.get(editing)?.[0]}</b>
                  )}
                  <input
                    name="note"
                    maxLength={500}
                    defaultValue={editingWord?.note}
                    placeholder="Ghi chú cá nhân"
                  />
                  <button className="primary">
                    {editing ? "Lưu" : "Thêm"}
                  </button>
                  <button type="button" onClick={() => toggle("manual")}>
                    Hủy
                  </button>
                </form>
              )}
            </div>
          )}
        </>
      )}
      <div className="deckFilters">
        <input
          placeholder="Tìm trong bộ"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Lọc từ"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="active">Đang học</option>
          <option value="new">Chưa học</option>
          <option value="due">Đến hạn</option>
          {!topic && (
            <>
              <option value="hard">Từ khó</option>
              <option value="archive">Lưu trữ</option>
            </>
          )}
        </select>
        {matches.length >= 2 && (
          <button
            onClick={() =>
              start(
                deck.name + " · Học 4 bước",
                matches.slice(0, 10).map(card),
                "active",
              )
            }
          >
            Học 4 bước
          </button>
        )}
        <button
          className="primary"
          disabled={!matches.length}
          onClick={() => start(deck.name, matches.map(card))}
        >
          <BookOpen size={17} />
          Học {matches.length} từ
        </button>
      </div>
      <ListenList rows={matches} title={deck.name} />
      {!matches.length && (
        <p>
          {ids.length
            ? "Không có từ phù hợp. Hãy thử đổi bộ lọc."
            : "Chọn một cách thêm từ ở trên để bắt đầu."}
        </p>
      )}
      {matches.slice(0, limit).map((w) => {
        const k = keyOf(w),
          item = items[k];
        return (
          <div className="deckWord" key={k}>
            <button lang="zh" onClick={() => start(deck.name, [card(w)])}>
              {w[0]}
            </button>
            <div>
              {w[1]} · {w[2]}
              {item.note && <small>{item.note}</small>}
            </div>
            <div className="deckActions">
              <button title="Nghe" onClick={() => speak(w[0], w[1])}>
                <Volume2 size={17} />
              </button>
              {!topic && (
                <>
                  <button
                    title="Từ khó"
                    aria-pressed={!!item.hard}
                    onClick={() => patch(k, { hard: !item.hard })}
                  >
                    <Star
                      size={17}
                      fill={item.hard ? "currentColor" : "none"}
                    />
                  </button>
                  <button
                    title="Sửa và ghi chú"
                    onClick={() => {
                      edit(k);
                      set("manual");
                      window.scrollTo(0, 0);
                    }}
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    title={item.archived ? "Khôi phục" : "Lưu trữ"}
                    onClick={() => patch(k, { archived: !item.archived })}
                  >
                    {item.archived ? (
                      <ArchiveRestore size={17} />
                    ) : (
                      <Archive size={17} />
                    )}
                  </button>
                  <button
                    title="Gỡ khỏi bộ"
                    onClick={async () => {
                      if (
                        await askConfirm(
                          "Gỡ " + w[0] + " khỏi bộ này?",
                          "Gỡ",
                        )
                      ) {
                        patch(k, null);
                        if (editing === k) toggle("");
                      }
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
      {matches.length > limit && (
        <button onClick={() => more(limit + 30)}>Xem thêm</button>
      )}
    </>
  );
}
