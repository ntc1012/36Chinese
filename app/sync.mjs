export const empty = { saved: [], cards: {}, days: {} };

export function apply(progress, change) {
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
  return {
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
