import { useState, useMemo } from "react";
import {
  BookOpenText,
  Volume2,
  Headphones,
  Plus,
  Check,
  ArrowRight,
  X,
} from "lucide-react";
import type { Deck, DeckChange } from "./account";
import { bands } from "./vocab.mjs";
import { readings, passage, entryId, addWord } from "./reading.mjs";
import { Options, usePlayer } from "./listen";
import "./reading.css";

type Article = (typeof readings)[number];
type Props = {
  band?: string;
  byId: Map<string, string[]>;
  decks: Record<string, Deck>;
  progress: Record<string, string>;
  change: (event: DeckChange) => void;
  pass: (id: string) => void;
};
export default function Reading({
  band,
  byId,
  decks,
  progress,
  change,
  pass,
}: Props) {
  const [article, open] = useState<Article>(
    () => readings.find((a) => a.level === band) ?? readings[0],
  );
  const [pin, pinyin] = useState(true),
    [translation, translate] = useState(false);
  const [focus, lookup] = useState<[number, number]>(null);
  const [deck, choose] = useState(Object.keys(decks)[0] || ""),
    [name, rename] = useState("Từ mới khi đọc");
  const [answers, answer] = useState<Record<number, number>>({});
  const { player, state } = usePlayer();
  const lines = useMemo(() => passage(article, byId), [article, byId]);
  const word = focus && lines[focus[0]].words[focus[1]];
  const saved = word && decks[deck]?.items[entryId(word, deck)];
  const completed = (a: Article) =>
    a.quiz.filter((_, i) => progress[a.id + "-" + i]).length;
  const choices = readings.filter((a) => a.level === article.level);
  function pick(a: Article) {
    player.stop();
    open(a);
    lookup(null);
    answer({});
  }
  function save() {
    const existing = decks[deck];
    const id = existing ? deck : crypto.randomUUID();
    const event = addWord(word, id, existing ? undefined : name.trim());
    change({ ...event, type: "deck" });
    choose(id);
  }
  const next = readings[readings.indexOf(article) + 1];
  const score = article.quiz.filter((q, i) => answers[i] === q.key).length;
  return (
    <section className="reader">
      <div className="rdRow">
        <h2>Thư viện đọc hiểu</h2>
        <small>
          {readings.filter((a) => completed(a) === a.quiz.length).length} /{" "}
          {readings.length} bài đã hoàn thành
        </small>
      </div>
      <div className="rdFlex">
        {bands.map((level) => (
          <button
            key={level}
            aria-pressed={article.level === level}
            onClick={() => {
              if (level !== article.level)
                pick(readings.find((a) => a.level === level));
            }}
          >
            HSK {level}
          </button>
        ))}
      </div>
      <div className="rdBooks">
        {choices.map((a) => (
          <button
            key={a.id}
            aria-pressed={article === a}
            onClick={() => {
              if (a !== article) pick(a);
            }}
          >
            <BookOpenText size={20} />
            <span>
              {a.vi}
              <small>{a.title}</small>
            </span>
            <b>
              {completed(a)}/{a.quiz.length}
            </b>
          </button>
        ))}
      </div>
      <article>
        <div className="rdRow">
          <h2 lang="zh">{article.title}</h2>
          <small>
            {lines.reduce(
              (n, l) => n + l.zh.replace(/[^\p{Script=Han}]/gu, "").length,
              0,
            )}{" "}
            chữ · {article.quiz.length} câu hỏi
          </small>
        </div>
        <div className="rdFlex">
          <button
            className="rdListen"
            onClick={() =>
              player.play(
                lines.map((l) => [l.zh, ""]),
                article.title,
              )
            }
          >
            <Headphones size={18} />
            Nghe toàn bài
          </button>
          <Options />
          <button aria-pressed={pin} onClick={() => pinyin(!pin)}>
            {pin && <Check size={14} />}Pinyin
          </button>
          <button
            aria-pressed={translation}
            onClick={() => translate(!translation)}
          >
            {translation && <Check size={14} />}Bản dịch
          </button>
        </div>
        <p className="rdTip">
          Chạm vào từ để tra nghĩa và lưu vào bộ từ. Chọn loa để nghe riêng từng
          câu. Khi nghe toàn bài, số lần lặp áp dụng cho từng câu.
        </p>
        {lines.map((line, i) => (
          <div
            className="rdLine"
            key={i}
            data-playing={state.rows[state.index]?.[0] === line.zh}
          >
            <button
              aria-label={"Nghe câu " + (i + 1)}
              onClick={() => player.speak(line.zh)}
            >
              <Volume2 size={18} />
            </button>
            <div>
              <div className="rdText">
                {line.words.map((w, j) =>
                  w.key ? (
                    <button
                      key={j}
                      aria-pressed={focus?.[0] === i && focus[1] === j}
                      onClick={() => lookup([i, j])}
                    >
                      <ruby lang="zh-CN">
                        {w.text}
                        {pin && <rt>{w.pinyin}</rt>}
                      </ruby>
                    </button>
                  ) : (
                    <span key={j}>{w.text}</span>
                  ),
                )}
              </div>
              {translation && <p>{line.vi}</p>}
            </div>
            {focus?.[0] === i && word && (
              <div className="rdLookup">
                <div className="rdRow">
                  <div className="rdFlex">
                    <strong>{word.text}</strong>
                    <b>{word.pinyin}</b>
                    <button
                      aria-label="Nghe từ"
                      onClick={() => player.speak(word.text, word.pinyin)}
                    >
                      <Volume2 size={18} />
                    </button>
                    <small>
                      {word.level ? "HSK " + word.level : "Từ mở rộng"}
                    </small>
                  </div>
                  <button aria-label="Đóng tra từ" onClick={() => lookup(null)}>
                    <X size={18} />
                  </button>
                </div>
                <p>{word.meaning}</p>
                <form
                  className="rdFlex"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!saved && (decks[deck] || name.trim())) save();
                  }}
                >
                  <select
                    aria-label="Bộ từ cá nhân"
                    value={decks[deck] ? deck : ""}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {Object.entries(decks).map(([id, d]) => (
                      <option key={id} value={id}>
                        {d.name}
                      </option>
                    ))}
                    <option value="">+ Tạo bộ mới</option>
                  </select>
                  {!decks[deck] && (
                    <input
                      aria-label="Tên bộ mới"
                      placeholder="Tên bộ mới"
                      value={name}
                      maxLength={70}
                      onChange={(e) => rename(e.target.value)}
                    />
                  )}
                  <button disabled={!!saved || (!decks[deck] && !name.trim())}>
                    {saved ? (
                      <>
                        <Check size={17} />
                        {saved.archived ? "Đã lưu trữ" : "Đã có trong bộ"}
                      </>
                    ) : (
                      <>
                        <Plus size={17} />
                        {decks[deck] ? "Lưu từ" : "Tạo bộ và lưu"}
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        ))}
      </article>
      <article>
        <div className="rdRow">
          <h3>Kiểm tra đọc hiểu</h3>
          <b>
            {score}/{article.quiz.length} đúng lượt này
          </b>
        </div>
        {article.quiz.map((q, i) => {
          const chosen = answers[i],
            answered = chosen !== undefined;
          const evidence = lines[q.evidence];
          return (
            <div className="rdQuestion" key={i}>
              <strong>
                {i + 1}. {q.ask}
              </strong>
              <div className="rdFlex">
                {q.options.map((option, j) => (
                  <button
                    disabled={answered}
                    data-wrong={chosen === j && j !== q.key}
                    aria-pressed={chosen === j}
                    key={j}
                    onClick={() => {
                      answer({ ...answers, [i]: j });
                      const id = article.id + "-" + i;
                      if (j === q.key && !progress[id]) pass(id);
                    }}
                  >
                    {String.fromCharCode(65 + j)} · {option}
                  </button>
                ))}
              </div>
              {answered && (
                <div className="rdEvidence" role="status">
                  <b>
                    {chosen === q.key
                      ? "Chính xác"
                      : "Đáp án đúng là " + q.options[q.key]}
                  </b>
                  <p>
                    Câu {q.evidence + 1} · {evidence.zh}
                  </p>
                  {evidence.vi}
                </div>
              )}
            </div>
          );
        })}
        <div className="rdRow">
          <button
            disabled={!Object.keys(answers).length}
            onClick={() => answer({})}
          >
            Làm lại
          </button>
          {next && (
            <button
              onClick={() => {
                pick(next);
                window.scrollTo(0, 0);
              }}
            >
              Bài tiếp theo · {next.vi}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
        <small>
          Mỗi câu đúng lần đầu được 5 XP. Tiến độ trên thẻ bài tính cả các lượt
          trước.
        </small>
      </article>
    </section>
  );
}
