import { idle, rewardWord, dayKey, typingGold } from "./legends-economy.mjs";
export * from "./legends-economy.mjs";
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

export const levels = [
  ["Tập sự", "Chép Pinyin"],
  ["Cơ bản", "Gõ Pinyin không dấu"],
  ["Thanh điệu", "Gõ Pinyin có dấu hoặc số"],
  ["Chữ Hán", "Nhìn nghĩa, nhập chữ Hán"],
  ["Nghe", "Nghe và nhập chữ Hán"],
].map(([title, desc], i) => [title, desc, typingGold[i]]);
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
    earned: BigInt(0),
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
export function answer(g, w, text, day = dayKey()) {
  if (g.finished || g.paused || g.reply) return;
  const typing = g.mode === "typing";
  const ok =
    text !== null &&
    (typing ? matches(g.word, g.level, text) : text === g.word.han);
  let result = { gold: BigInt(0), gem: false, gain: 0, boost: false };
  if (ok) {
    g.correct++;
    g.combo++;
    g.best = Math.max(g.combo, g.best);
    const event = {
      day,
      han: g.word.han,
      level: typing ? g.level : null,
      combo: g.combo,
    };
    result = rewardWord(w, event);
    g.earned += result.gold;
    g.reply = { ok, text, ...result };
    return event;
  } else {
    g.combo = 0;
    g.missed.add(g.word);
    // Give a missed word a second attempt after three other questions.
    if (g.queue.length >= 3 && !g.queue.includes(g.word))
      g.queue.splice(3, 0, g.word);
    if (typing) g.lives--;
  }
  g.reply = { ok, text, ...result };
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
  const before = w.gold;
  idle(w, ms);
  g.earned += w.gold - before;
}
