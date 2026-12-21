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
export function poster(canvas) {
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
export function landscape(w, h) {
  const tile = document.createElement("canvas");
  tile.width = Math.ceil(w / 2);
  tile.height = Math.ceil(h / 2);
  const c = tile.getContext("2d"),
    r = brush(c),
    rand = rng();
  const W = tile.width,
    H = tile.height;
  r(0, 0, W, H, "#193c43");
  for (let y = 0; y < H; y += 15)
    for (let x = -30; x < W; x += 30) {
      const l = x + (y % 2) * 15;
      r(
        l,
        y,
        29,
        14,
        ["#235055", "#244c53", "#20494e", "#234950"][Math.floor(rand() * 4)],
      );
      r(l + 1, y, 26, 1, "#2d5757");
      if (rand() < 0.26) {
        r(l + 17, y + 8, 3, 1, "#163b43");
        r(l + 16, y + 9, 2, 1, "#163b43");
      }
    }
  for (const radius of [29, 32, 38]) {
    for (let i = 0; i < 360; i++) {
      const t = (i * Math.PI) / 180;
      r(
        W / 2 + Math.cos(t) * radius,
        H / 2 + Math.sin(t) * radius,
        1,
        1,
        "#45706a",
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    c.save();
    c.translate(W / 2, H / 2);
    c.rotate((i * Math.PI) / 4);
    r(-5, 20, 11, 2, "#45706a");
    r(-5, 24, 4, 2, "#45706a");
    r(2, 24, 4, 2, "#45706a");
    c.restore();
  }
  for (let i = 0; i < W + H; i++) {
    let x = rand() * W,
      y = rand() * H;
    if (i % 2) x = rand() * 15 + (i % 4 === 1 ? W - 15 : 0);
    else y = rand() * 12 + (i % 4 === 2 ? H - 12 : 0);
    r(x, y, 6, 4, "#14403e");
    r(x + 1, y, 4, 2, "#296555");
    r(x, y - 1, 1, 2, "#52936b");
  }
  for (let x = 0; x < W; x += 18) {
    r(x, 0, 17, 7, "#151e32");
    r(x, 3, 17, 2, "#87424b");
  }
  const mid = Math.round(W / 2);
  for (const side of [-1, 1]) {
    r(mid + side * 25, 0, 5, 19, "#582237");
    r(mid + side * 25, 0, 2, 18, "#d34940");
    lantern(r, mid + side * 34, 7);
    tree(r, side < 0 ? 1 : W - 4, 49, side, rand);
    tree(r, side < 0 ? 1 : W - 4, H + 35, side, rand);
    for (let y = 78; y < H - 35; y += 72) lantern(r, side < 0 ? 5 : W - 6, y);
  }
  roof(r, mid, 0, 43);
  for (let i = 0; i < W * 0.26; i++) r(rand() * W, rand() * H, 2, 1, "#d77b86");
  return tile;
}
export function draw(c, g, bg) {
  c.imageSmoothingEnabled = false;
  c.drawImage(bg, 0, 0, g.w, g.h);
  const r = brush(c);
  for (let i = 0; i < 22; i++)
    r(
      (i * 89 + g.time * 9) % g.w,
      (i * 127 + g.time * 17) % g.h,
      4,
      2,
      "#ffafbe",
    );
  c.textAlign = "center";
  c.font = 'bold 19px "Microsoft YaHei",sans-serif';
  for (const [i, e] of g.enemies.entries()) {
    const y = e.y + Math.sin(4 * g.time + i) * 3;
    r(e.x - 13, e.y + 14, 26, 5, "#0d253499");
    sprite(c, spirit, e.x, y, 2.5, {
      o: "#141831",
      y: "#ffea96",
      p: e.hurt ? "#ff655e" : "#9252c7",
      l: "#f1bcff",
    });
    const hint = g.elapsed > 7 && e.word === g.target;
    r(e.x - 27, y - 48, 54, 27, hint ? "#ffcf63" : "#131c31");
    c.fillStyle = hint ? "#221b38" : "#fffae1";
    c.fillText(e.word.han, e.x, y - 28);
  }
  const bob = g.moving ? Math.sin(22 * g.time) * 2 : 0;
  r(g.x - 16, g.y + 16, 32, 5, "#10203388");
  c.save();
  if (g.immune && Math.floor(g.time * 10) % 2) c.globalAlpha = 0.45;
  sprite(c, fighter, g.x, g.y + bob, 3, palette, Math.cos(g.angle) < 0);
  c.translate(g.x, g.y + 4);
  c.rotate(g.angle);
  r(7, -4, 24, 8, "#151b31");
  r(11, -3, 19, 3, "#cca567");
  r(11, -4, 12, 2, "#ffe186");
  if (g.cool > 0.17) r(32, -3, 9, 6, "#fff394");
  c.restore();
  for (const s of g.shots) {
    r(s.x - 5, s.y - 5, 10, 10, "#f69d2c");
    r(s.x - 3, s.y - 3, 6, 6, "#fffcba");
  }
  for (const p of g.effects) r(p.x, p.y, 5, 5, p.color);
  if (g.flash) r(0, 0, g.w, g.h, "#ff304627");
}
