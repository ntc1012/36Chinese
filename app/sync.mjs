import { replay } from "./legends-sync.mjs";
import { decksAfter } from "./decks.mjs";
export const empty = { saved: [], cards: {}, days: {} };
export const MAX_PROGRESS_BYTES = 1_850_000;
const encoder = new TextEncoder();
export function progressBytes(progress) {
  return encoder.encode(JSON.stringify(progress)).length;
}

export function apply(progress, change) {
  if (change.type === "plan") return { ...progress, plan: change.plan };
  if (change.type === "legends")
    return { ...progress, legends: replay(progress.legends, change) };
  const stamp = (d) => d.split("-").reduce((n, v) => n * 100 + Number(v), 0);
  const practice = {};
  for (const key of ["translation", "shadow", "reading"]) {
    const dates = { ...progress[key] };
    const incoming =
      change.type === key
        ? { [change.id]: change.date }
        : change.type === "import"
          ? change.progress[key]
          : null;
    for (const [id, date] of Object.entries(incoming || {}))
      if (!dates[id] || stamp(date) < stamp(dates[id])) dates[id] = date;
    if (Object.keys(dates).length) practice[key] = dates;
  }
  const grammar = { ...progress.grammar };
  function recordGrammar(id, { score, date }) {
    const old = grammar[id];

    if (
      !old ||
      score > old.score ||
      (score === old.score && stamp(date) < stamp(old.date))
    )
      grammar[id] = { score, date };
  }
  if (change.type === "grammar") recordGrammar(change.id, change);
  if (change.type === "import")
    for (const [id, row] of Object.entries(change.progress.grammar || {}))
      recordGrammar(id, row);
  const activity = { ...progress.activity };
  function merge(date, part) {
    const old = activity[date];
    const ink = { ...old?.ink },
      tones = { ...old?.tones };
    for (const [c, e] of Object.entries(part.ink || {}))
      ink[c] = Math.min(e, ink[c] ?? Infinity);
    for (const [m, s] of Object.entries(part.tones || {}))
      tones[m] = Math.max(s, tones[m] ?? 0);
    const dictation = { ...old?.dictation };
    for (const [mode, score] of Object.entries(part.dictation || {}))
      dictation[mode] = Math.max(dictation[mode] ?? 0, score);
    activity[date] = {
      ...(Object.keys(dictation).length ? { dictation } : {}),
      ink,
      tones,
      minutes: [...new Set([...(old?.minutes || []), ...(part.minutes || [])])],
    };
  }
  if (change.type === "dictation")
    merge(change.date, { dictation: { [change.mode]: change.score } });
  if (change.type === "minute") merge(change.date, { minutes: [change.slot] });
  if (change.date && change.type === "writing")
    merge(change.date, { ink: { [change.char]: change.errors } });
  if (change.date && change.type === "tone")
    merge(change.date, { tones: { [change.mode]: change.score } });
  const saved = new Set(progress.saved);
  const cards = { ...progress.cards };
  const days = { ...progress.days };
  const best = { ...progress.toneBest };
  const writing = { ...progress.writing };
  const record = (char, errors) => {
    writing[char] = Math.min(writing[char] ?? Infinity, errors);
  };
  if (change.type === "writing") {
    record(change.char, change.errors);
  } else if (change.type === "tone") {
    best[change.mode] = Math.max(best[change.mode] ?? 0, change.score);
  } else if (change.type === "bookmark") {
    if (change.save) saved.add(change.word);
    else saved.delete(change.word);
  } else if (change.type === "review") {
    cards[change.word] = change.card;
    days[change.date] = [
      ...new Set([...(days[change.date] || []), change.word]),
    ];
  } else if (change.type === "import") {
    const guest = change.progress;
    for (const [date, part] of Object.entries(guest.activity || {}))
      merge(date, part);
    for (const [char, errors] of Object.entries(guest.writing || {}))
      record(char, errors);
    for (const [mode, score] of Object.entries(guest.toneBest || {}))
      best[mode] = Math.max(best[mode] ?? 0, score);
    for (const word of guest.saved) saved.add(word);
    for (const [word, card] of Object.entries(guest.cards))
      if (!cards[word]) cards[word] = card;
    for (const [date, words] of Object.entries(guest.days))
      days[date] = [...new Set([...(days[date] || []), ...words])];
  }
  const plan =
    progress.plan ??
    (change.type === "import"
      ? (change.progress.plan ?? progress.plan)
      : progress.plan);
  const decks = decksAfter(progress.decks, change);
  if (change.type === "deck" && progress.decks?.[change.id]) {
    for (const id of Object.keys(progress.decks[change.id].items)) {
      if (id.startsWith("own:") && !decks[change.id]?.items[id]) {
        saved.delete(id);
        delete cards[id];
      }
    }
  }
  return {
    ...(plan === undefined ? {} : { plan }),
    ...(progress.legends ? { legends: progress.legends } : {}),
    ...practice,
    ...(Object.keys(grammar).length ? { grammar } : {}),
    ...(decks && Object.keys(decks).length ? { decks } : {}),
    ...(Object.keys(activity).length ? { activity } : {}),
    saved: [...saved],
    cards,
    days,
    ...(Object.keys(writing).length ? { writing } : {}),
    ...(Object.keys(best).length ? { toneBest: best } : {}),
  };
}

// Re-read on a conflicting revision, replaying only this device's changes.
export async function synchronize(client, id, changes) {
  const table = () => client.from("learner_progress");
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await table()
      .select("progress, revision")
      .eq("user_id", id)
      .maybeSingle();
    if (error) throw error;
    const progress = changes.reduce(apply, row?.progress ?? empty);
    if (!changes.length) return progress;
    const write = row
      ? table()
          .update({ progress, revision: row.revision + 1 })
          .eq("user_id", id)
          .eq("revision", row.revision)
      : table().insert({ user_id: id, progress });
    const result = await write.select("revision").maybeSingle();
    if (result.error && result.error.code !== "23505") throw result.error;
    if (result.data) return progress;
  }
  throw new Error("Concurrent progress updates");
}
