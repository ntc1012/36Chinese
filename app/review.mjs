export function schedule(previous, known, now) {
  const days = known ? Math.min(60, (previous?.days || 0) * 2 || 1) : 0;
  return { days, due: now + (days ? days * 86400000 : 600000) };
}
export function dueWords(cards, now) {
  return Object.keys(cards)
    .filter((key) => cards[key].due <= now)
    .sort((a, b) => cards[a].due - cards[b].due);
}
