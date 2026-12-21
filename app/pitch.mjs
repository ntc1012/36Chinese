// YIN on 16 kHz mono PCM. A null frame breaks the curve during pauses.
function fundamental(x, start, rate) {
  const max = Math.floor(rate / 70),
    size = max + 30;
  let power = 0;
  for (let i = 0; i < size; i++) power += x[start + i] ** 2;
  if (power / size < 0.00004) return null;
  const d = new Float64Array(max + 2);
  let sum = 0;
  for (let lag = 1; lag <= max + 1; lag++) {
    let diff = 0;
    for (let i = start; i < start + size; i++) diff += (x[i] - x[i + lag]) ** 2;
    sum += diff;
    d[lag] = sum ? (diff * lag) / sum : 1;
    const k = lag - 1;
    if (k >= rate / 500 && d[k] < 0.18 && d[k] < d[k - 1] && d[k] <= d[lag]) {
      const delta =
        (0.5 * (d[k - 1] - d[lag])) / (d[k - 1] + d[lag] - 2 * d[k]);
      return rate / (k + delta);
    }
  }
  return null;
}
function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
export function pitch(samples, rate = 16000) {
  const frames = [];
  for (
    let i = 0;
    i + 2 * Math.floor(rate / 70) + 31 <= samples.length;
    i += Math.round(rate * 0.015)
  )
    frames.push(fundamental(samples, i, rate));
  const hz = frames.map((f, i) =>
    f && frames[i - 1] && frames[i + 1]
      ? median(frames.slice(i - 1, i + 2))
      : f,
  );
  const voiced = hz.filter(Boolean);
  if (voiced.length < 7) return null;
  const center = median(voiced);
  const curve = hz
    .slice(hz.findIndex(Boolean), hz.lastIndexOf(voiced.at(-1)) + 1)
    .map((f) => (f ? 12 * Math.log2(f / center) : null));
  const notes = curve.filter((v) => v !== null);
  const q = Math.ceil(notes.length / 4);
  const first = median(notes.slice(0, q)),
    last = median(notes.slice(-q)),
    mid = median(notes.slice(q, -q));
  const trend =
    Math.min(first, last) - mid > 1.5
      ? "hạ rồi lên"
      : last - first > 1.5
        ? "đi lên"
        : first - last > 1.5
          ? "đi xuống"
          : "khá ngang";
  return { curve, center: Math.round(center), trend };
}
