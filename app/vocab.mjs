import reviewed from "./reviewed-examples.json" with { type: "json" };
import { examples as extraExamples } from "./examples.mjs";
const glosses = new Map(
  Object.entries({
    药: "Thuốc",
    酒店: "Khách sạn",
    游客: "Du khách",
    地铁: "Tàu điện ngầm",
    张: "Lượng từ cho vật phẳng như giấy, bàn",
    件: "Lượng từ cho quần áo, sự việc",
    条: "Lượng từ cho vật dài, cá",
    位: "Vị, lượng từ lịch sự chỉ người",
    双: "Đôi, cặp",
    "hsk30-b3-0905": "Lượng từ cho con vật, một chiếc trong đôi",
    交通: "Giao thông",
    卖: "Bán",
    便宜: "Rẻ",
    质量: "Chất lượng",
    密码: "Mật khẩu",
    运动: "Vận động, thể thao",
    季节: "Mùa",
    杯: "Cốc, ly, lượng từ cho đồ uống",
  }),
);
export const bands = ["1", "2", "3", "4", "5", "6", "7-9"];
export function keyOf(word) {
  return word[6] || word[0];
}
export function normalize(text) {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[\s'’·-]+/g, "");
}
export function indexWords(source, starter) {
  const examples = new Map(starter.map((row) => [row[0], row]));
  const byId = new Map(examples);
  const groups = new Map(bands.map((level) => [level, []]));
  const lookup = new Map();
  const all = source.map(([hanzi, pinyin, vi, band, id, traditional]) => {
    const example =
      examples.get(id)?.slice(3) ?? extraExamples.get(id) ?? reviewed[id];
    const word = [
      hanzi,
      pinyin,
      glosses.get(id) ?? vi,
      example?.[0] || "",
      example?.[1] || "",
      band,
      id,
      traditional,
    ];
    byId.set(id, word);
    groups.get(band).push(word);
    return word;
  });
  for (const [id, word] of byId) {
    const [h, pin, vi] = word;
    lookup.set(id, [h, word[7] || "", normalize(pin), normalize(vi)]);
  }
  return { all, groups, byId, lookup };
}
export function searchWords(index, rows, query) {
  const q = normalize(query.trim());
  if (!q) return rows;
  const pinyin = q.replace(/[1-5]/g, "").replace(/v/g, "u");
  const exact = [],
    prefix = [],
    other = [];
  for (const row of rows) {
    const [h, t, p, v] = index.lookup.get(keyOf(row));
    if (h === q || t === q || p === pinyin || v === q) exact.push(row);
    else if (
      h.startsWith(q) ||
      t.startsWith(q) ||
      (pinyin && p.startsWith(pinyin)) ||
      v.startsWith(q)
    )
      prefix.push(row);
    else if (
      h.includes(q) ||
      t.includes(q) ||
      (pinyin && p.includes(pinyin)) ||
      v.includes(q)
    )
      other.push(row);
  }
  return exact.concat(prefix, other);
}
