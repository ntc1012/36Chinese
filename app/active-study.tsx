"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Lightbulb, RotateCcw, Volume2 } from "lucide-react";
import type { User } from "@supabase/supabase-js";
import { buildMask, nextHintCount } from "./hint-mask.mjs";
import { PinyinBar } from "./pinyin-bar";
import { convertPinyinLive } from "./pinyin.mjs";
import {
  checkRecall,
  matchGroups,
  nextRecallQueue,
  quizChoices,
  summarizeMastery,
} from "./study-session.mjs";
import { NextSteps, type Stage } from "./navigation";
import { keyOf } from "./vocab.mjs";
import "./study-session.css";

type Props = {
  initial?: Stage;
  saveStage: (stage: Stage) => void;
  rows: string[][];
  pool: string[][];
  speak: (h: string, pin?: string) => void;
  sound: (h: string, pin?: string) => React.ReactNode;
  mark: (h: string, display?: string) => React.ReactNode;
  onCommit: (results: { word: string[]; known: boolean }[]) => void;
  onClose: () => void;
  user: User | null;
};

const STEP_LABELS = ["1. Làm quen", "2. Ghép thẻ", "3. Quiz", "4. Gợi nhớ"];

export function ActiveStudy({
  initial,
  saveStage,
  rows,
  pool,
  speak,
  sound,
  mark,
  onCommit,
  onClose,
  user,
}: Props) {
  const [step, setStep] = useState(initial?.step ?? 0);
  const [mistakes, setMistakes] = useState<Record<string, number>>(
    initial?.mistakes ?? {},
  );
  const committedRef = useRef(false);

  const byId = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const w of rows) m.set(keyOf(w), w);
    return m;
  }, [rows]);

  const recordMistake = (id: string) => {
    setMistakes((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  // Step 1: Intro
  const [introIdx, setIntroIdx] = useState(initial?.introIdx ?? 0);
  const introWord = rows[introIdx];

  // Step 2: Matching
  const groups = useMemo(() => matchGroups(rows, 4), [rows]);
  const [groupIdx, setGroupIdx] = useState(initial?.groupIdx ?? 0);
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [pickedRight, setPickedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>(initial?.matched ?? []);
  const [wrongPair, setWrongPair] = useState<[string, string] | null>(null);
  const currentGroup = groups[groupIdx];

  // Step 3: Quiz
  const quizOrder = useMemo(
    () =>
      initial?.order.map((id) => byId.get(id)) ??
      rows.slice().sort(() => Math.random() - 0.5),
    [rows],
  );
  const [quizIdx, setQuizIdx] = useState(initial?.quizIdx ?? 0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const quizWord = quizOrder[quizIdx];
  const quizOptions = useMemo(
    () => (quizWord ? quizChoices(quizWord, rows, pool) : []),
    [quizWord, rows, pool],
  );

  // Step 4: Active Recall
  const [recallQueue, setRecallQueue] = useState<string[]>(
    () => initial?.recallQueue ?? rows.map((w) => keyOf(w)),
  );
  const [recallInput, setRecallInput] = useState("");
  const [revealed, setRevealed] = useState(0);
  const [recallState, setRecallState] = useState<{
    done: boolean;
    ok: boolean;
    kind: string;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const ctrlSoloRef = useRef(false);
  const recallWord = recallQueue.length ? byId.get(recallQueue[0]) : undefined;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    // Avoid saving a completed matching group during the transition timer.
    if (step === 1 && matched.length === currentGroup?.left.length) return;
    saveStage({
      step,
      introIdx,
      groupIdx,
      matched,
      quizIdx,
      order: quizOrder.map(keyOf),
      recallQueue,
      mistakes,
    });
  }, [
    step,
    introIdx,
    groupIdx,
    matched,
    quizIdx,
    quizOrder,
    recallQueue,
    mistakes,
    saveStage,
    currentGroup,
  ]);
  // Commit mastery once on completion
  const summary = useMemo(
    () => summarizeMastery(rows, mistakes),
    [rows, mistakes],
  );
  useEffect(() => {
    if (step === 4 && !committedRef.current) {
      committedRef.current = true;
      onCommit(summary.map(({ word, known }) => ({ word, known })));
    }
  }, [step, onCommit, summary]);

  // Auto-play audio on intro card change
  useEffect(() => {
    if (step === 0 && introWord) {
      speak(introWord[0], introWord[1]);
    }
  }, [step, introWord, speak]);

  // Step 3 keyboard shortcuts 1-4 and Enter
  useEffect(() => {
    if (step !== 2 || !quizWord) return;
    function onKey(e: KeyboardEvent) {
      if (e.isComposing) return;
      if (quizPicked) {
        if (e.key === "Enter") {
          e.preventDefault();
          advanceQuiz();
        }
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= quizOptions.length) {
        e.preventDefault();
        pickQuizOption(quizOptions[num - 1].id, quizOptions[num - 1].correct);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Step 4 solo Ctrl hint & Esc skip & Enter next
  useEffect(() => {
    if (step !== 3 || !recallWord) return;
    function onDown(e: KeyboardEvent) {
      if (e.key === "Control" && !e.altKey && !e.shiftKey && !e.metaKey) {
        ctrlSoloRef.current = true;
        return;
      }
      ctrlSoloRef.current = false;
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Escape" && !recallState) {
        e.preventDefault();
        skipRecall();
      } else if (e.key === "Enter" && recallState) {
        e.preventDefault();
        advanceRecall();
      } else if ((e.altKey && e.key.toLowerCase() === "r") || e.key === "F2") {
        e.preventDefault();
        speak(recallWord[0], recallWord[1]);
      }
    }
    function onUp(e: KeyboardEvent) {
      if (e.key === "Control" && ctrlSoloRef.current && !recallState) {
        ctrlSoloRef.current = false;
        setRevealed((r) => nextHintCount(recallWord[0], recallInput, r, "han"));
      }
    }
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  });

  function resolvePair(leftId: string, rightId: string) {
    if (leftId === rightId) {
      const word = byId.get(leftId);
      if (word) speak(word[0], word[1]);
      const nextMatched = [...matched, leftId];
      setMatched(nextMatched);
      setPickedLeft(null);
      setPickedRight(null);
      setWrongPair(null);
      if (currentGroup && nextMatched.length === currentGroup.left.length) {
        timerRef.current = setTimeout(() => {
          if (groupIdx + 1 < groups.length) {
            setGroupIdx((g) => g + 1);
            setMatched([]);
          } else {
            setStep(2);
          }
        }, 380);
      }
    } else {
      recordMistake(leftId);
      recordMistake(rightId);
      setWrongPair([leftId, rightId]);
      timerRef.current = setTimeout(() => {
        setWrongPair(null);
        setPickedLeft(null);
        setPickedRight(null);
      }, 450);
    }
  }

  function handleLeft(id: string) {
    if (matched.includes(id) || wrongPair) return;
    setPickedLeft(id);
    const word = byId.get(id);
    if (word) speak(word[0], word[1]);
    if (pickedRight) resolvePair(id, pickedRight);
  }

  function handleRight(id: string) {
    if (matched.includes(id) || wrongPair) return;
    setPickedRight(id);
    if (pickedLeft) resolvePair(pickedLeft, id);
  }

  function advanceQuiz() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setQuizPicked(null);
    if (quizIdx + 1 < quizOrder.length) {
      setQuizIdx((i) => i + 1);
    } else {
      setStep(3);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  function pickQuizOption(optionId: string, isCorrect: boolean) {
    if (quizPicked || !quizWord) return;
    setQuizPicked(optionId);
    speak(quizWord[0], quizWord[1]);
    if (isCorrect) {
      timerRef.current = setTimeout(() => advanceQuiz(), 420);
    } else {
      recordMistake(keyOf(quizWord));
    }
  }

  function submitRecall(value: string) {
    if (!recallWord || recallState) return;
    const res = checkRecall(recallWord, value);
    if (!res.ok) recordMistake(keyOf(recallWord));
    speak(recallWord[0], recallWord[1]);
    setRecallState({ done: true, ok: res.ok, kind: res.kind });
  }

  function skipRecall() {
    if (!recallWord || recallState) return;
    recordMistake(keyOf(recallWord));
    speak(recallWord[0], recallWord[1]);
    setRecallState({ done: true, ok: false, kind: "skip" });
  }

  function advanceRecall() {
    if (!recallState) return;
    const nextQ = nextRecallQueue(recallQueue, recallState.ok);
    setRecallQueue(nextQ);
    setRecallInput("");
    setRevealed(0);
    setRecallState(null);
    if (!nextQ.length) {
      setStep(4);
    } else {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  const masteredCount = summary.filter((s) => s.known).length;

  return (
    <div className="asWrap">
      <div className="asSteps" aria-label="Tiến độ các bước học">
        {STEP_LABELS.map((lbl, i) => (
          <span
            key={lbl}
            data-active={step === i || undefined}
            data-done={step > i || undefined}
          >
            {lbl}
          </span>
        ))}
      </div>

      <div key={step} className="asStepStage">
      {step === 0 && introWord && (
        <div className="asCard">
          <small>
            {introWord[5] && "HSK " + introWord[5] + " · "}Làm quen{" "}
            {introIdx + 1} / {rows.length}
          </small>
          <div
            lang="zh"
            className={"asHanzi" + (introWord[0].length > 3 ? " wide" : "")}
          >
            {introWord[0]}
          </div>
          <div className="asPin">{introWord[1]}</div>
          <p className="asVi">{introWord[2]}</p>
          {introWord[3] && (
            <>
              <div className="example">
                <span lang="zh">{introWord[3]}</span>
                {sound(introWord[3])}
              </div>
              <p>{introWord[4]}</p>
            </>
          )}
          <div className="controls">
            {sound(introWord[0], introWord[1])}
            {mark(keyOf(introWord), introWord[0])}
          </div>
          <div className="asActions">
            {introIdx > 0 && (
              <button onClick={() => setIntroIdx((i) => i - 1)}>Quay lại</button>
            )}
            <button
              className="primary"
              onClick={() => {
                if (introIdx + 1 < rows.length) setIntroIdx((i) => i + 1);
                else setStep(1);
              }}
            >
              {introIdx + 1 < rows.length ? "Từ tiếp" : "Bắt đầu ghép thẻ"}
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      )}

      {step === 1 && currentGroup && (
        <>
          <small>
            Ghép cặp chữ Hán với nghĩa Việt · Nhóm {groupIdx + 1} /{" "}
            {groups.length}
          </small>
          <div className="asMatch">
            <div className="asCol">
              {currentGroup.left.map((item) => {
                const isMatched = matched.includes(item.id);
                const isWrong = wrongPair?.[0] === item.id;
                return (
                  <button
                    key={item.id}
                    lang="zh"
                    className="asTile"
                    disabled={isMatched}
                    data-selected={pickedLeft === item.id || undefined}
                    data-matched={isMatched || undefined}
                    data-wrong={isWrong || undefined}
                    onClick={() => handleLeft(item.id)}
                  >
                    {item.han}
                  </button>
                );
              })}
            </div>
            <div className="asCol">
              {currentGroup.right.map((item) => {
                const isMatched = matched.includes(item.id);
                const isWrong = wrongPair?.[1] === item.id;
                return (
                  <button
                    key={item.id}
                    className="asTile"
                    disabled={isMatched}
                    data-selected={pickedRight === item.id || undefined}
                    data-matched={isMatched || undefined}
                    data-wrong={isWrong || undefined}
                    onClick={() => handleRight(item.id)}
                  >
                    {item.vi}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {step === 2 && quizWord && (
        <div className="asCard">
          <small>
            Chọn nghĩa đúng · {quizIdx + 1} / {quizOrder.length}
          </small>
          <div
            lang="zh"
            className={"asHanzi" + (quizWord[0].length > 3 ? " wide" : "")}
          >
            {quizWord[0]}
          </div>
          <div className="controls">{sound(quizWord[0], quizWord[1])}</div>
          <div className="asOptions">
            {quizOptions.map((opt, idx) => {
              let state: string | undefined;
              if (quizPicked) {
                if (opt.correct) state = "right";
                else if (opt.id === quizPicked) state = "wrong";
              }
              return (
                <button
                  key={opt.id}
                  className="asOpt"
                  data-state={state}
                  onClick={() => pickQuizOption(opt.id, opt.correct)}
                >
                  <b>{idx + 1}</b>
                  <span>{opt.vi}</span>
                </button>
              );
            })}
          </div>
          {quizPicked && !quizOptions.find((o) => o.id === quizPicked)?.correct && (
            <button className="primary" onClick={advanceQuiz}>
              Tiếp theo <ArrowRight size={17} />
            </button>
          )}
        </div>
      )}

      {step === 3 && recallWord && (
        <div className="asCard">
          <small>Gợi nhớ chủ động · Còn {recallQueue.length} từ</small>
          <p className="asVi">{recallWord[2]}</p>
          {!recallState && (
            <div className="maskRow" aria-label="Gợi ý số chữ">
              {buildMask(recallWord[0], recallInput, revealed, "han").map(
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
                      lang="zh"
                    >
                      {slot.state === "hidden" ? "□" : slot.text}
                    </span>
                  ),
              )}
            </div>
          )}
          <div className="controls">
            <button
              type="button"
              onClick={() => {
                speak(recallWord[0], recallWord[1]);
                inputRef.current?.focus();
              }}
            >
              <Volume2 size={17} />
              Nghe gợi ý
            </button>
            {!recallState && (
              <button
                type="button"
                onClick={() => {
                  setRevealed((r) =>
                    nextHintCount(recallWord[0], recallInput, r, "han"),
                  );
                  inputRef.current?.focus();
                }}
              >
                <Lightbulb size={17} />
                Hé lộ 1 chữ
              </button>
            )}
          </div>

          {!recallState ? (
            <form
              className="asForm"
              onSubmit={(e) => {
                e.preventDefault();
                if (recallInput.trim()) submitRecall(recallInput);
              }}
            >
              <input
                ref={inputRef}
                autoFocus
                placeholder="Gõ chữ Hán hoặc Pinyin (có dấu/số)"
                value={recallInput}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => {
                  const raw = e.target.value;
                  const composing =
                    (e.nativeEvent as InputEvent).isComposing || false;
                  setRecallInput(composing ? raw : convertPinyinLive(raw));
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    (e.nativeEvent.isComposing || e.keyCode === 229)
                  ) {
                    e.preventDefault();
                  }
                }}
              />
              <PinyinBar
                value={recallInput}
                onChange={setRecallInput}
                inputRef={inputRef}
              />
              <div className="asActions">
                <button type="button" onClick={skipRecall}>
                  <RotateCcw size={16} />
                  Quên từ này
                </button>
                <button
                  type="submit"
                  className="primary"
                  disabled={!recallInput.trim()}
                >
                  Kiểm tra <Check size={16} />
                </button>
              </div>
              <div className="kbdBar">
                <span>
                  <kbd>Ctrl</kbd>Gợi ý chữ
                </span>
                <span>
                  <kbd>Alt+R</kbd>Nghe lại
                </span>
                <span>
                  <kbd>Enter</kbd>Kiểm tra
                </span>
                <span>
                  <kbd>Esc</kbd>Quên / Bỏ qua
                </span>
              </div>
            </form>
          ) : (
            <div className="asForm">
              <div className={"asFeedback " + (recallState.ok ? "ok" : "warn")}>
                {recallState.ok
                  ? "Chính xác!"
                  : recallState.kind === "tone"
                    ? "Đúng âm nhưng chưa đúng thanh điệu. Từ sẽ lặp lại sau 2 lượt."
                    : "Chưa đúng. Từ sẽ lặp lại sau ít phút để bạn nhớ chắc hơn."}
                <div>
                  <strong lang="zh">{recallWord[0]}</strong> · {recallWord[1]}
                </div>
              </div>
              <div className="asActions">
                <button className="primary" autoFocus onClick={advanceRecall}>
                  {recallQueue.length === 1 ? "Xem tổng kết" : "Từ tiếp theo"}
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="asCard">
          <h2>
            Đã vững {masteredCount} / {rows.length} từ!
          </h2>
          <p>
            {user
              ? "Lịch ôn tập SRS đã được cập nhật và xếp hàng đồng bộ."
              : "Lịch ôn tập SRS đã được lưu trên thiết bị này."}
          </p>
          <div className="asSummary">
            {summary.map(({ word, id, known }) => (
              <div className="asSummaryRow" key={id}>
                <span>
                  <span lang="zh">{word[0]}</span> · {word[1]}
                </span>
                <strong className={known ? "" : "miss"}>
                  {known ? "Ôn sau 1+ ngày" : "Ôn lại sau 10 phút"}
                </strong>
              </div>
            ))}
          </div>
          <NextSteps rows={rows} close={onClose} />
          <button className="primary" onClick={onClose}>
            Hoàn tất
          </button>
        </div>
      )}
      </div>
    </div>
  );
}
