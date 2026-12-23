// Currency and uncapped stats use integers. JSON checkpoints encode these as decimal strings.
export const unit = 12000,
  capacity = 100 * unit;
export const typingGold = [5, 10, 15, 20, 30, 25, 10];
export const stats = {
  power: { name: "Công kích", base: 40, step: 20 },
  vitality: { name: "Sinh lực", base: 35, step: 9 },
  armor: { name: "Phòng thủ", base: 50, step: 15 },
  speed: { name: "Tốc đánh", base: 150, step: 85, cap: 40 },
  crit: { name: "Tỉ lệ chí mạng", base: 120, step: 25, cap: 100 },
  force: { name: "Sát thương chí mạng", base: 75, step: 18 },
  drain: { name: "Hút máu", base: 240, step: 140, cap: 20 },
  fortune: { name: "Thu nhập vàng", base: 100, step: 60 },
  jade: { name: "Ngọc công kích", base: 2, step: 1, gems: true },
};
export const encode = (obj) =>
  JSON.stringify(obj, (_, v) => (typeof v === "bigint" ? String(v) : v));
export const snapshot = (obj) => JSON.parse(encode(obj));
const big = (v, d = 0n) => (/^\d+$/.test(String(v)) ? BigInt(v) : d);
export const stage = (w) => 1 + Math.floor(w.kills / 10);
export const health = (w) => 32n + 4n * BigInt(stage(w));
export const maxHp = (w) => 100n + 20n * w.vitality;
export const damage = (w) =>
  (((8n + 4n * w.power) * (10n + w.jade)) / 10n) * (w.bonus ? 2n : 1n);
export const critical = (w) => (damage(w) * (150n + 10n * w.force)) / 100n;
export const payout = (w) =>
  ((5n + BigInt(Math.ceil(Math.sqrt(stage(w))))) * (20n + w.fortune)) / 20n;
export const dayKey = (now = Date.now()) =>
  new Date(now + 7 * 3600000).toISOString().slice(0, 10);
export function wallet(saved = {}) {
  const num = (key, initial = 0) =>
    Number.isSafeInteger(saved?.[key]) && saved[key] >= 0
      ? saved[key]
      : initial;
  const w = {
    gold: big(saved?.gold),
    gems: big(saved?.gems),
    energy: Math.min(capacity, num("energy", capacity)),
    kills: num("kills"),
    version: 3,
    beat:
      saved?.version === 3 ? num("beat") % 20000 : (num("beat") % 1000) * 20,
    bonus: Math.min(30000, num("bonus")),
    typed: num("typed"),
    best: num("best"),
    day: saved?.day || "",
    words: Object.fromEntries(Object.entries(saved?.words ?? {}).sort()),
    fraction: num("fraction") % 20,
    lifeFraction: num("lifeFraction") % 100,
    revive: Math.min(5000, num("revive")),
    counter: num("counter") % 3000,
    luck: num("luck") % 100,
    strikes: num("strikes"),
    lastHit: big(saved?.lastHit),
    wasCrit: !!saved?.wasCrit,
  };
  for (const [key, spec] of Object.entries(stats)) {
    let n = big(saved?.[key]);
    if (spec.cap && n > BigInt(spec.cap)) n = BigInt(spec.cap);
    w[key] = n;
  }
  if (!w.power) w.power = 1n;
  w.hp = big(saved?.hp, health(w)) || health(w);
  w.hero = big(saved?.hero, maxHp(w));
  if (w.hero > maxHp(w) || (!w.hero && !w.revive)) w.hero = maxHp(w);
  return w;
}
export function price(w, key = "power", n = 1n) {
  const { base, step } = stats[key];
  n = BigInt(n);
  return (
    n * (BigInt(base) + BigInt(step) * w[key]) +
    (BigInt(step) * n * (n - 1n)) / 2n
  );
}
export function quote(w, key, amount) {
  const spec = stats[key],
    balance = spec.gems ? w.gems : w.gold;
  const room = spec.cap ? BigInt(spec.cap) - w[key] : null;
  let n = 0n;
  if (amount === "MAX") {
    let hi = room === null ? 1n : room + 1n;
    if (room === null) while (price(w, key, hi) <= balance) hi *= 2n;
    while (hi - n > 1n) {
      const mid = (hi + n) / 2n;
      if (price(w, key, mid) <= balance) n = mid;
      else hi = mid;
    }
  } else {
    n = big(amount);
    if (room !== null && n > room) n = room;
  }
  const cost = price(w, key, n || 1n);
  return { n, cost, capped: room === 0n, can: n > 0n && cost <= balance };
}
export function upgrade(w, key = "power", count = 1n) {
  if (!Object.hasOwn(stats, key)) return false;
  const { n, cost, can } = quote(w, key, count);
  if (!can || n !== big(count)) return false;
  w[stats[key].gems ? "gems" : "gold"] -= cost;
  w[key] += n;
  if (key === "vitality" && !w.revive) w.hero += 20n * n;
  return true;
}
export function rewardWord(w, { day, han, level, combo }) {
  const before = w.energy;
  w.energy = Math.min(capacity, w.energy + 10 * unit);
  if (combo % 5 === 0) w.bonus = 30000;
  if (day > w.day) {
    w.day = day;
    w.words = {};
  }
  let gold = 0n,
    gem = false;
  const typing = level !== null;
  if (typing) {
    w.typed++;
    w.best = Math.max(w.best, combo);
  }
  if (day === w.day) {
    const count = w.words[han] ?? 0;
    const fresh = !Object.hasOwn(w.words, han);
    w.words[han] = Math.min(3, count + Number(typing));
    if (
      fresh &&
      Object.keys(w.words).length <= 30 &&
      Object.keys(w.words).length % 10 === 0
    ) {
      w.gems++;
      gem = true;
    }
    if (typing && count < 3) {
      gold = BigInt(typingGold[level]);
      w.gold += gold;
    }
  }
  return {
    gold,
    gem,
    gain: (w.energy - before) / unit,
    boost: combo % 5 === 0,
  };
}
function strike(w, paid) {
  w.strikes++;
  w.luck += Number(w.crit);
  w.wasCrit = w.luck >= 100;
  w.luck %= 100;
  const hit = w.wasCrit ? critical(w) : damage(w);
  w.lastHit = hit;
  const dealt = hit > w.hp ? w.hp : hit;
  w.hp -= dealt;
  const life = dealt * w.drain + BigInt(w.lifeFraction);
  w.hero += life / 100n;
  w.lifeFraction = Number(life % 100n);
  if (w.hero > maxHp(w)) w.hero = maxHp(w);
  if (!w.hp) {
    if (paid) {
      const income =
        (5n + BigInt(Math.ceil(Math.sqrt(stage(w))))) * (20n + w.fortune) +
        BigInt(w.fraction);
      w.gold += income / 20n;
      w.fraction = Number(income % 20n);
      w.kills++;
    }
    w.hp = health(w);
  }
}
// Split at combat boundaries so batched replay matches live frames exactly.
export function idle(w, ms) {
  if (!Number.isSafeInteger(ms) || ms <= 0) return;
  const speed = 20 + Number(w.speed);
  while (ms > 0) {
    const paid = w.energy > 0;
    const dt = Math.min(
      ms,
      paid ? w.energy : Infinity,
      paid && w.bonus ? w.bonus : Infinity,
      w.revive ||
        Math.min(3000 - w.counter, Math.ceil((20000 - w.beat) / speed)),
    );
    ms -= dt;
    if (paid) w.energy -= dt;
    if (w.revive) {
      w.revive -= dt;
      if (!w.revive) w.hero = maxHp(w);
    } else {
      w.counter += dt;
      w.beat += dt * speed;
      if (w.beat >= 20000) {
        w.beat -= 20000;
        strike(w, paid);
      }
      if (w.counter === 3000) {
        w.counter = 0;
        const incoming = ((6n + BigInt(stage(w))) * 20n) / (20n + 3n * w.armor);
        w.hero -= incoming || 1n;
        if (w.hero <= 0n) {
          w.hero = 0n;
          w.revive = 5000;
          w.beat = 0;
        }
      }
    }
    if (paid) w.bonus = Math.max(0, w.bonus - dt);
  }
}
