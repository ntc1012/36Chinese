// Starter vocabulary for G01. Each arena contains exactly one matching target.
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
export const clipSize = 12;
const clamp = (v, l, h) => Math.max(l, Math.min(h, v));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function shuffle(rows) {
  const a = rows.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function createMatch(w, h) {
  const g = {
    w,
    h,
    x: w / 2,
    y: h / 2,
    angle: 0,
    hp: 100,
    ammo: clipSize,
    score: 0,
    combo: 0,
    best: 0,
    time: 0,
    kills: 0,
    wrong: 0,
    missed: new Set(),
    deck: shuffle(lexicon),
    shots: [],
    effects: [],
    cool: 0,
    immune: 0,
    reload: 0,
    dash: 0,
    wait: 0,
    elapsed: 0,
    finished: false,
    flash: 0,
  };
  round(g);
  return g;
}
function round(g) {
  g.target = g.deck[g.kills];
  g.elapsed = 0;
  const words = shuffle([
    g.target,
    ...shuffle(lexicon.filter((w) => w !== g.target)).slice(0, 3),
  ]);
  g.enemies = words.map((word, i) => {
    const e = {
      word,
      x: g.w * (i % 2 ? 0.84 : 0.16),
      y: g.h * (i < 2 ? 0.22 : 0.82),
      hurt: 0,
    };
    if (distance(e, g) < 90) {
      if (g.w > g.h) e.x = g.w / 2;
      else e.y = g.h / 2;
    }
    return e;
  });
}
function limit(g, e, top = 54) {
  e.x = clamp(e.x, 32, g.w - 32);
  e.y = clamp(e.y, top, g.h - 24);
}
export function resize(g, w, h) {
  for (const e of [g, ...g.enemies, ...g.shots, ...g.effects]) {
    e.x *= w / g.w;
    e.y *= h / g.h;
  }
  g.w = w;
  g.h = h;
  limit(g, g, 22);
  for (const e of g.enemies) limit(g, e);
}
export function tick(g, input, dt, sound = (_kind) => {}) {
  if (g.finished) return;
  for (const k of ["immune", "dash", "cool", "flash"])
    g[k] = Math.max(0, g[k] - dt);
  g.effects = g.effects.filter((p) => (p.life -= dt) > 0);
  for (const p of g.effects) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 100 * dt;
  }
  if (g.reload > 0) {
    g.reload = Math.max(0, g.reload - dt);
    if (!g.reload) g.ammo = clipSize;
  }
  if (g.wait > 0) {
    g.wait -= dt;
    if (g.wait <= 0) {
      g.wait = 0;
      if (g.kills === goal) g.finished = true;
      else round(g);
    }
    return;
  }
  g.time += dt;
  g.elapsed += dt;
  const speed = clamp(Math.min(g.w, g.h) * 0.42, 126, 215);
  const scale = speed / Math.max(1, Math.hypot(input.x, input.y));
  g.moving = !!(input.x || input.y);
  g.angle = input.angle;
  if (input.dash && !g.dash) {
    const a = g.moving ? Math.atan2(input.y, input.x) : g.angle;
    burst(g, g, "#7cfff5");
    g.x += Math.cos(a) * 94;
    g.y += Math.sin(a) * 94;
    g.dash = 2;
    g.immune = Math.max(0.32, g.immune);
    sound("dash");
  }
  input.dash = false;
  g.x += input.x * scale * dt;
  g.y += input.y * scale * dt;
  limit(g, g, 22);
  if (input.reload && g.ammo < clipSize && !g.reload) g.reload = 0.85;
  input.reload = false;
  if (input.fire && !g.cool && !g.reload) {
    g.shots.push({
      x: g.x,
      y: g.y,
      vx: Math.cos(g.angle) * 690,
      vy: Math.sin(g.angle) * 690,
    });
    g.cool = 0.24;
    g.ammo--;
    if (!g.ammo) g.reload = 0.85;
    sound("shoot");
  }
  for (const e of g.enemies) {
    e.hurt = Math.max(0, e.hurt - dt);
    const a = Math.atan2(g.y - e.y, g.x - e.x);
    const step = (19 + g.kills * 1.65 + Math.min(g.elapsed, 15)) * dt;
    e.x += Math.cos(a) * step;
    e.y += Math.sin(a) * step;
    for (const other of g.enemies) {
      if (e === other) continue;
      const d = distance(e, other);
      if (d < 66) {
        const dir = Math.atan2(e.y - other.y, e.x - other.x);
        e.x += Math.cos(dir) * (66 - d) * 0.54;
        e.y += Math.sin(dir) * (66 - d) * 0.54;
      }
    }
    limit(g, e);
    if (distance(e, g) < 32 && !g.immune) {
      g.hp -= 20;
      g.combo = 0;
      g.immune = 1.45;
      g.flash = 0.28;
      sound("hurt");
      e.x = g.x < g.w / 2 ? g.w - 34 : 34;
      e.y = g.y < g.h / 2 ? g.h - 26 : 56;
      if (!g.hp) {
        g.finished = true;
        g.missed.add(g.target);
        return;
      }
    }
  }
  for (const s of g.shots) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const e = g.enemies.find((e) => distance(e, s) < 23);
    if (!e) continue;
    s.spent = true;
    if (e.word === g.target) {
      g.combo++;
      g.best = Math.max(g.combo, g.best);
      g.score += 100 + 10 * (g.combo - 1);
      g.kills++;
      burst(g, e, "#ffe176");
      sound("hit");
      g.wait = 0.76;
      g.enemies = [];
      g.shots = [];
      return;
    }
    g.missed.add(g.target);
    g.wrong++;
    g.combo = 0;
    e.hurt = 0.42;
    burst(g, e, "#ff826b");
    sound("wrong");
  }
  g.shots = g.shots.filter(
    (s) => !s.spent && s.x >= 0 && s.x <= g.w && s.y >= 0 && s.y <= g.h,
  );
}
function burst(g, e, color) {
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      v = 35 + Math.random() * 85;
    g.effects.push({
      x: e.x,
      y: e.y,
      vx: v * Math.cos(a),
      vy: v * Math.sin(a),
      life: 0.5,
      color,
    });
  }
}
