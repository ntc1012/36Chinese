export const ROUTES = [
  { path: "/", label: "Tổng quan" },
  { path: "/lessons", label: "Bài học" },
  { path: "/pinyin", label: "Pinyin" },
  { path: "/vocab", label: "Từ vựng" },
  { path: "/saved", label: "Sổ từ" },
  { path: "/review", label: "Ôn tập" },
  { path: "/writing", label: "Luyện viết" },
  { path: "/stats", label: "Thống kê" },
  { path: "/decks", label: "Bộ từ" },
  { path: "/hanzi", label: "Bộ thủ" },
  { path: "/grammar", label: "Ngữ pháp" },
  { path: "/dictation", label: "Chép chính tả" },
  { path: "/translation", label: "Luyện dịch" },
  { path: "/shadowing", label: "Luyện nói" },
  { path: "/reading", label: "Đọc hiểu" },
  { path: "/game", label: "Game Center" },
];

export const NAV_GROUPS = [
  [0],
  [1, 3, 8, 9, 10, 4],
  [2, 6, 11, 12, 13, 14],
  [5],
  [7],
  [15],
];

export function routeIndex(pathname = "/") {
  const clean =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") || "/" : pathname || "/";
  const idx = ROUTES.findIndex((r) => r.path === clean);
  return idx >= 0 ? idx : 0;
}

export function routeHref(n, seed = "") {
  const base = ROUTES[n]?.path ?? "/";
  if (n === 2 && seed === "listen") return base + "?tab=listen";
  if (n === 6 && seed) return base + "?word=" + encodeURIComponent(seed);
  if (n === 9 && seed) return base + "?char=" + encodeURIComponent(seed);
  if ([11, 15].includes(n) && seed === "lesson") return base + "?from=lesson";
  return base;
}

export function readSeed(page, params) {
  if (!params) return "";
  if ([11, 15].includes(page) && params.get("from") === "lesson")
    return "lesson";
  if (page === 2) return params.get("tab") || "";
  if (page === 6) return params.get("word") || "";
  if (page === 9) return params.get("char") || "";
  return "";
}
