export function dateKey(d) {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
}
export const targets = [6, 2, 1];
export function stats(p, now) {
  const today = dateKey(new Date(now));
  const ordinal = (d) => {
    const [y, m, day] = d.split("-").map(Number);
    return Date.UTC(y, m - 1, day);
  };
  const bonus = {};
  for (const date of [
    ...Object.values(p.translation || {}),
    ...Object.values(p.shadow || {}),
    ...Object.values(p.reading || {}),
  ])
    bonus[date] = (bonus[date] || 0) + 5;
  for (const { date, score } of Object.values(p.grammar || {}))
    if (score === 2) bonus[date] = (bonus[date] || 0) + 25;
  const dates = [
    ...new Set([
      ...Object.keys(p.days),
      ...Object.keys(bonus),
      ...Object.keys(p.activity || {}),
      today,
    ]),
  ].sort((a, b) => ordinal(a) - ordinal(b));
  const dictationBest = {};
  const seen = new Set(),
    history = new Map();
  let xp = 0,
    minutes = 0,
    active = 0;
  for (const date of dates) {
    const a = p.activity?.[date],
      cards = p.days[date] || [],
      ink = Object.values(a?.ink || {}),
      tones = Object.values(a?.tones || {});
    const rounds = Object.entries(a?.dictation || {});
    for (const [mode, score] of rounds)
      dictationBest[mode] = Math.max(dictationBest[mode] ?? 0, score);
    const counts = [cards.length, ink.length, tones.length + rounds.length];
    const completed = targets.filter((goal, i) => counts[i] >= goal).length;
    let points = completed === targets.length ? 50 : 0;
    for (const id of cards) {
      points += seen.has(id) ? 2 : 5;
      seen.add(id);
    }
    for (const errors of ink) points += errors === 0 ? 10 : 5;
    points += (tones.length + rounds.length) * 20 + (bonus[date] || 0);
    const duration = a?.minutes?.length || 0;
    minutes += duration;
    xp += points;
    if (points) active++;
    history.set(date, { counts, completed, points, duration });
  }
  const day = new Date(now),
    week = [];
  let streak = 0;
  for (let i = 0; i < 7 || history.get(dateKey(day))?.points; i++) {
    const date = dateKey(day),
      entry = history.get(date);
    if (i < 7)
      week.unshift({
        date,
        label: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][day.getDay()],
        points: entry?.points || 0,
        duration: entry?.duration || 0,
      });
    if (entry?.points && i === streak + Number(!history.get(today).points))
      streak++;
    day.setDate(day.getDate() - 1);
  }
  return {
    today: history.get(today),
    xp,
    minutes,
    week,
    active,
    dictationBest,
    streak,
    level: 1 + Math.floor(xp / 500),
  };
}

export const dictationModes = {
  pin: "Nhập Pinyin",
  han: "Viết chữ Hán",
  gap: "Điền từ",
  full: "Chép cả câu",
};
