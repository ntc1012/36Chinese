import { splitPinyin } from "./dictation.mjs";
import { parseInput } from "./pinyin.mjs";
export const lexicon = `苹果 píngguǒ Quả táo
香蕉 xiāngjiāo Chuối
西瓜 xīguā Dưa hấu
牛奶 niúnǎi Sữa bò
面包 miànbāo Bánh mì
米饭 mǐfàn Cơm
鸡蛋 jīdàn Trứng gà
茶 chá Trà
水 shuǐ Nước
鱼 yú Cá
猫 māo Mèo
狗 gǒu Chó
马 mǎ Ngựa
鸟 niǎo Chim
山 shān Núi
花 huā Hoa
月亮 yuèliang Mặt trăng
太阳 tàiyáng Mặt trời
老师 lǎoshī Giáo viên
学生 xuéshēng Học sinh
医生 yīshēng Bác sĩ
朋友 péngyou Bạn bè
学校 xuéxiào Trường học
医院 yīyuàn Bệnh viện
电脑 diànnǎo Máy tính
手机 shǒujī Điện thoại di động
飞机 fēijī Máy bay
火车 huǒchē Tàu hỏa
书 shū Sách
笔 bǐ Bút`
  .split("\n")
  .map((line) => {
    const [han, pin, ...vi] = line.split(" ");
    return { han, pin, vi: vi.join(" ") };
  });
export const goal = 15;
function shuffle(rows) {
  const a = rows.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Energy is stored as active milliseconds. No wall-clock time is credited.
export const unit = 12000;
export const capacity = 100 * unit;
export const levels = [
  ["Tập sự", "Chép Pinyin", 5],
  ["Cơ bản", "Gõ Pinyin không dấu", 10],
  ["Thanh điệu", "Gõ Pinyin có dấu hoặc số", 15],
  ["Chữ Hán", "Nhìn nghĩa, nhập chữ Hán", 20],
  ["Nghe", "Nghe và nhập chữ Hán", 30],
];
export function wallet(saved = {}) {
  const valid = (key, initial = 0) =>
    Number.isSafeInteger(saved?.[key]) && saved[key] >= 0
      ? saved[key]
      : initial;
  return {
    gold: valid("gold"),
    energy: Math.min(capacity, valid("energy", capacity)),
    power: valid("power", 1) || 1,
    kills: valid("kills"),
    hp: valid("hp", 36) || 36,
    beat: valid("beat") % 1000,
    bonus: Math.min(30000, valid("bonus")),
    best: valid("best"),
    typed: valid("typed"),
  };
}
export const stage = (w) => 1 + Math.floor(w.kills / 10);
export const health = (w) => 32 + 4 * stage(w);
export const damage = (w) => (8 + 4 * w.power) * (w.bonus ? 2 : 1);
export const price = (w) => 40 + 20 * w.power;
export function upgrade(w) {
  if (w.gold < price(w)) return false;
  w.gold -= price(w);
  w.power++;
  return true;
}
export function battle(mode, level = 1) {
  const g = {
    mode,
    level,
    queue: shuffle(lexicon),
    word: null,
    choices: [],
    reply: null,
    correct: 0,
    combo: 0,
    best: 0,
    lives: 3,
    remaining: 0,
    earned: 0,
    missed: new Set(),
    finished: false,
    paused: false,
  };
  next(g);
  return g;
}
export function next(g) {
  if (g.finished) return;
  if ((g.correct === goal && g.mode === "typing") || g.lives === 0) {
    g.finished = true;
    return;
  }
  if (!g.queue.length) {
    g.queue = shuffle(lexicon);
    if (g.queue[0] === g.word) g.queue.push(g.queue.shift());
  }
  g.word = g.queue.shift();
  g.choices = shuffle([
    g.word,
    ...shuffle(lexicon.filter((w) => w !== g.word)).slice(0, 3),
  ]);
  g.remaining = g.level >= 3 ? 30000 : 20000;
  g.reply = null;
}
export function numbered(word) {
  return splitPinyin(word.pin)
    .map((p) => {
      const { base, tone } = parseInput(p);
      return base + (tone || 5);
    })
    .join("");
}
export function matches(word, level, raw) {
  const value = raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s'’]/gu, "");
  if (level >= 3) return value === word.han;
  if (!value || value.length > 50) return false;
  const plain = word.pin
    .normalize("NFD")
    .replace(/[\u0300\u0301\u0304\u030c]/g, "")
    .normalize("NFC");
  if (level < 2 && value === plain) return true;
  return value === word.pin || value.replaceAll("0", "5") === numbered(word);
}
export function answer(g, w, text) {
  if (g.finished || g.paused || g.reply) return;
  const typing = g.mode === "typing";
  const ok =
    text !== null &&
    (typing ? matches(g.word, g.level, text) : text === g.word.han);
  const before = w.energy;
  let gold = 0;
  if (ok) {
    g.correct++;
    g.combo++;
    g.best = Math.max(g.combo, g.best);
    w.energy = Math.min(capacity, w.energy + 10 * unit);
    if (g.combo % 5 === 0) w.bonus = 30000;
    if (typing) {
      gold = levels[g.level][2];
      w.typed++;
      w.gold += gold;
      g.earned += gold;
      w.best = Math.max(w.best, g.combo);
    }
  } else {
    g.combo = 0;
    g.missed.add(g.word);
    // Give a missed word a second attempt after three other questions.
    if (g.queue.length >= 3 && !g.queue.includes(g.word))
      g.queue.splice(3, 0, g.word);
    if (typing) g.lives--;
  }
  g.reply = {
    ok,
    text,
    gold,
    gain: (w.energy - before) / unit,
    boost: ok && g.combo % 5 === 0,
  };
}
// Only foreground, unpaused frames reach this reducer. Discard long gaps.
export function advance(g, w, ms) {
  if (g.paused || g.finished || !Number.isInteger(ms) || ms <= 0 || ms > 1000)
    return;
  if (g.mode === "typing") {
    if (!g.reply && g.level !== 4) {
      g.remaining = Math.max(0, g.remaining - ms);
      if (!g.remaining) answer(g, w, null);
    }
    return;
  }
  const spent = Math.min(w.energy, ms);
  w.energy -= spent;
  w.beat += ms;
  if (w.beat >= 1000) {
    w.beat -= 1000;
    const hit = damage(w);
    w.hp -= hit;
    if (w.hp <= 0) {
      if (spent > 0 && spent >= ms - w.beat) {
        const gold = 5 + stage(w);
        w.kills++;
        w.gold += gold;
        g.earned += gold;
      }
      w.hp = health(w);
    }
  }
  w.bonus = Math.max(0, w.bonus - spent);
}
