export const bucket = (char) => char.codePointAt(0) % 512;
export const starters = Array.from(
  "人大天口日月水火木山中小一二三十上下左右你我好学汉字永",
);
export function hanzi(text) {
  return Array.from(
    new Set(text.match(/[\p{Script=Han}\u2E80-\u2EFF]/gu) || []),
  );
}
export function writingIndex(rows) {
  const byChar = new Map();
  for (const row of rows) {
    for (const c of hanzi(row[0])) {
      const prev = byChar.get(c);
      if (!prev) byChar.set(c, { band: row[5], word: row });
      else if (row[0] === c && prev.word[0] !== c) prev.word = row;
    }
  }
  return byChar;
}
export function direction(points) {
  const [x, y] = points[0];
  // Use the overall direction for smooth strokes, the initial direction for bends.
  const last = points.at(-1);
  const length = points
    .slice(1)
    .reduce(
      (n, [a, b], i) => n + Math.hypot(a - points[i][0], b - points[i][1]),
      0,
    );
  const [u, v] =
    Math.hypot(last[0] - x, last[1] - y) >= length * 0.9
      ? last
      : (points.find((p) => Math.hypot(p[0] - x, p[1] - y) >= 82) ??
        points.at(-1));
  return [
    "sang phải",
    "xuống phải",
    "đi xuống",
    "xuống trái",
    "sang trái",
    "lên trái",
    "đi lên",
    "lên phải",
  ][(Math.round((Math.atan2(y - v, u - x) * 4) / Math.PI) + 8) % 8];
}
