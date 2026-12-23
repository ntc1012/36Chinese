import { damage, health } from "./survivor.mjs";
// Hand-drawn tiles and sprites. Render scenery once, then blit it beneath the actors.
function brush(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
}
function rng() {
  let n = 1747;
  return () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
}
function lantern(r, x, y) {
  r(x - 1, y - 7, 2, 9, "#321e36");
  r(x - 3, y, 6, 11, "#76233b");
  r(x - 4, y + 2, 8, 7, "#e74841");
  r(x - 2, y + 1, 4, 9, "#ff9a43");
  r(x - 1, y + 2, 2, 6, "#ffeb83");
  r(x, y + 11, 1, 5, "#ea5440");
}
function roof(r, x, y, w) {
  for (let j = 0; j < 5; j++) {
    r(x - w + j * 3, y + j, w * 2 - j * 6, 3, "#18203b");
    r(x - w + j * 3, y + j, w * 2 - j * 6, 1, "#535172");
  }
  r(x - w + 8, y + 6, 2 * w - 16, 3, "#802f44");
  r(x - w + 9, y + 6, 2 * w - 18, 1, "#ff975e");
}
function tree(r, x, y, dir, rand) {
  const wood = "#311e37";
  for (let i = 0; i < 44; i++) {
    const k = i < 20 ? 0 : Math.floor((i - 20) * 0.7) * dir;
    r(x + k, y - i, 6, 2, wood);
    r(x + k + 1, y - i, 1, 1, "#894052");
    if (i > 18) r(x - i * dir * 0.46, y - i, 4, 3, wood);
  }
  for (let i = 0; i < 58; i++) {
    const a = x + rand() * 54 - 27,
      b = y - 42 + rand() * 17 - Math.cos((a - x) / 18) * 8;
    r(a, b, 9, 7, "#8e3154");
    r(a, b - 2, 8, 5, "#d04a68");
    r(a + 1, b - 3, 5, 3, "#ff8190");
    r(a + 2, b - 4, 2, 2, "#ffd0ad");
  }
}
const fighter = [
  "      ooooo     ",
  "    ookkkkko    ",
  "   okkkoookko   ",
  "  oooowwowwoo   ",
  "   orwwwwwwro   ",
  "   owrowworrow  ",
  "    owwoowwo    ",
  "  rrrrooooorr   ",
  "rr  orrrrrro    ",
  "   okbgkkgbko   ",
  "   obbggggbbo   ",
  "   ooobkkbooo   ",
  "    obboobbo    ",
  "    ooo  ooo    ",
];
const spirit = [
  " o         o ",
  " op       po ",
  " opooooooopo ",
  "  opppppppo  ",
  " opplllllppo ",
  " oploooooolo ",
  "oplooyoooyooo",
  "oplooyoooyooo",
  " oppoooooopo ",
  " oppplllpppo ",
  "  opppppppo  ",
  "   ooopooo   ",
  "      oo     ",
];
function sprite(c, rows, x, y, size, colors, flip = false) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(flip ? -size : size, size);
  const r = brush(c);
  rows.forEach((row, i) =>
    [...row].forEach((k, j) => {
      if (colors[k])
        r(
          j - Math.floor(rows[0].length / 2),
          i - Math.floor(rows.length / 2),
          1,
          1,
          colors[k],
        );
    }),
  );
  c.restore();
}
const palette = {
  o: "#171829",
  k: "#423452",
  b: "#268e96",
  w: "#fff5cc",
  r: "#ed4646",
  g: "#ffc558",
};
export function poster(canvas, scene = false) {
  const c = canvas.getContext("2d"),
    r = brush(c),
    rand = rng();
  const w = canvas.width,
    h = canvas.height;
  const colors = [
    "#352658",
    "#793764",
    "#bc5165",
    "#ff865f",
    "#ffbf72",
    "#ffe18a",
  ];
  for (let j = 0; j < colors.length; j++) r(0, j * 20, w, 21, colors[j]);
  for (let i = -33; i <= 33; i++) {
    const dx = Math.round(Math.sqrt(1089 - i * i));
    r(w - 116 - dx, 59 + i, dx * 2 + 1, 1, "#fff1b0");
  }
  for (let i = 0; i < 46; i++)
    r(rand() * w, rand() * 92, 6 + Math.floor(rand() * 42), 1, "#ffb87688");
  for (let j = 0; j < 3; j++) {
    for (let x = 0; x < w; x += 2) {
      const y = Math.floor(
        85 +
          j * 19 +
          Math.sin(x * 0.051 + j) * 14 +
          Math.cos(x * 0.026 + j * 4) * 18 +
          rand() * 3,
      );
      r(x, y, 2, h, ["#a04b68", "#63365c", "#35264c"][j]);
    }
  }
  for (let j = 0; j < 4; j++) {
    const x = w - 62,
      y = 108 - j * 18,
      m = 32 - j * 5;
    r(x - m + 10, y, 2 * m - 20, 25, "#29203c");
    for (let k = 14; k < 2 * m - 10; k += 6)
      r(x - m + k, y + 10, 3, 6, "#ffa44e");
    roof(r, x, y, m);
  }
  r(w - 63, 33, 2, 22, "#241d38");
  r(w - 65, 40, 6, 5, "#241d38");
  for (let i = 0; i < 6; i++) {
    let x = w - 183 + i * 9,
      y = 37 + Math.sin(i * 4) * 8;
    r(x, y, 3, 1, "#442644");
    r(x + 3, y + 1, 2, 1, "#442644");
    r(x + 5, y, 3, 1, "#442644");
  }
  r(0, 143, w, h, "#191931");
  for (let j = 0; j < 18; j++) {
    r(j * 27, 127, 4, 17, "#2a1b34");
    r(j * 27 - 1, 126, 6, 2, "#e77556");
  }
  r(0, 132, w, 4, "#301932");
  r(0, 132, w, 1, "#bb4a50");
  tree(r, w - 15, 120, -1, rand);
  tree(r, w - 221, 131, 1, rand);
  lantern(r, w - 203, 100);
  lantern(r, w - 26, 87);
  for (let j = 0; j < 44; j++) r(w - rand() * 240, rand() * h, 2, 1, "#ffa59f");
  if (scene) return;
  const x = w - 122;
  for (let i = 0; i < 36; i++)
    r(
      x - 14 - i,
      115 + Math.sin(i * 0.16) * 4 - i * 0.3,
      3,
      6 - i * 0.12,
      "#db3744",
    );
  sprite(c, fighter, x, 115, 4, palette);
  r(x + 9, 121, 30, 6, "#12172b");
  r(x + 24, 121, 17, 2, "#ffd677");
  r(x + 13, 120, 10, 5, "#42677a");
  r(x + 38, 119, 4, 9, "#18223c");
}

export function scene(canvas, g, w) {
  const c = canvas.getContext("2d");
  const bg = document.createElement("canvas");
  bg.width = 448;
  bg.height = 168;
  poster(bg, true);
  const r = brush(c);
  let id,
    time = 0,
    prev = 0,
    impact = -1,
    beat = w.strikes,
    last = g.reply,
    kill = w.kills;
  function frame(now) {
    id = requestAnimationFrame(frame);
    if (now - prev < 32 || g.paused || (g.finished && prev)) return;
    time += Math.min(55, now - prev) / 1000;
    prev = now;
    const idle = g.mode === "idle";
    if (
      (idle && !w.energy && time - impact > 1) ||
      (idle && w.strikes !== beat) ||
      (!idle && g.reply && g.reply !== last)
    )
      impact = time;
    beat = w.strikes;
    last = g.reply;
    const hit = time - impact;
    c.imageSmoothingEnabled = false;
    c.drawImage(bg, 0, 0);
    r(0, 0, 448, 168, "#17173142");
    for (let i = 0; i < 24; i++)
      r(
        (i * 71 + time * 12) % 448,
        (i * 123 + time * 10) % 168,
        2,
        1,
        "#ffc7b1",
      );
    if (idle && w.revive) c.globalAlpha = 0.45;
    const x = idle
      ? 345
      : 118 + (224 * g.remaining) / (g.level >= 3 ? 30000 : 20000);
    const y = 118 + Math.sin(time * 4) * 3;
    r(48, 145, 53, 4, "#100e24");
    sprite(c, fighter, 75, 119 + Math.sin(time * 4), 3.5, palette);
    r(85, 121, 29, 6, "#22142b");
    r(88, 122, 26, 2, "#ffcf63");
    if (w.bonus)
      for (let i = 0; i < 8; i++)
        r(
          72 + Math.sin(i + time * 2) * 26,
          140 - ((time * 34 + i * 7) % 53),
          2,
          3,
          "#6fffea",
        );
    c.globalAlpha = 1;
    const blast = idle || g.reply?.ok;
    if (hit < 0.23) {
      const t = hit / 0.23,
        from = blast ? 112 : x - 12,
        to = blast ? x : 75;
      r(from + (to - from) * t - 9, 119, 18, 6, blast ? "#ffbf44" : "#fe5755");
      r(from + (to - from) * t - 5, 120, 10, 3, "#fff7b4");
    }
    const gone = idle ? kill !== w.kills : g.reply?.ok;
    if (hit > 0.6) kill = w.kills;
    if (!gone || hit < 0.23) {
      r(x - 21, 145, 42, 4, "#100e24");
      sprite(c, spirit, x, y, 3.4, {
        o: "#1f1337",
        p: hit > 0.22 && hit < 0.38 ? "#fa6653" : "#8650c7",
        l: "#e6b5ff",
        y: "#ffe572",
      });
    }
    if (hit > 0.22 && hit < 0.65) {
      for (let i = 0; i < 18; i++) {
        const a = i * 0.7,
          d = (hit - 0.21) * 95;
        r(
          (blast ? x : 75) + Math.cos(a) * d,
          y + Math.sin(a) * d,
          3,
          3,
          i % 2 ? "#ffe66a" : "#ff7853",
        );
      }
    }
    if (idle) {
      r(x - 35, 78, 70, 7, "#261b37");
      r(
        x - 34,
        79,
        Number((68n * w.hp + health(w) - 1n) / health(w)),
        5,
        "#ff6664",
      );
      if (w.energy && hit > 0.22 && hit < 0.75) {
        c.textAlign = "center";
        c.font = "bold 15px monospace";
        c.fillStyle = w.wasCrit ? "#ffcd48" : "#fff8c4";
        c.fillText(
          (w.wasCrit ? "✦ " : "") + "-" + (w.lastHit || damage(w)),
          x,
          74 - hit * 25,
        );
      }
    } else if (!g.reply && g.level < 3) {
      r(x - 29, 63, 58, 28, "#1b1934");
      c.fillStyle = "#fff2cf";
      c.textAlign = "center";
      c.font = "bold 20px sans-serif";
      c.fillText(g.word.han, x, 84, 60);
    }
  }
  id = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(id);
}
