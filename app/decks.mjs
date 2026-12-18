import { normalize, keyOf } from "./vocab.mjs";
export const topics =
  `Giao tiếp|言|你好 谢谢 再见 请 对不起 没关系 朋友 认识 名字 欢迎 介绍 帮忙
Gia đình|家|爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 孩子 儿子 女儿 先生 妻子 家人
Ăn uống|食|米饭 面包 鸡蛋 牛奶 水 茶 咖啡 饭店 菜 水果 苹果 好吃
Du lịch|旅|机场 护照 酒店 旅行 地图 行李 房间 参观 游客 风景 签证 旅游
Giao thông|车|火车 飞机 地铁 出租车 公共汽车 车站 司机 路口 左边 右边 自行车 交通
Mua sắm|买|商店 超市 价格 便宜 贵 钱 买 卖 衣服 鞋 颜色 打折
Công việc|工|公司 同事 经理 会议 工作 办公室 工资 面试 上班 下班 计划 任务
Nhập hàng|商|产品 质量 订单 数量 价格 运输 包装 工厂 合同 客户 hsk30-b4-0107 进口
Công nghệ|电|电脑 手机 网络 网站 软件 密码 屏幕 邮件 照片 视频 下载 信息
Sức khỏe|医|医院 医生 护士 药 生病 感冒 发烧 身体 运动 休息 健康 检查
Trường học|学|学生 老师 学校 教室 课本 学习 考试 汉语 作业 图书馆 大学 同学
Thời gian|时|今天 昨天 明天 现在 早上 晚上 上午 下午 分钟 小时 星期 时间
Thời tiết|天|天气 热 冷 下雨 下雪 太阳 季节 春天 夏天 秋天 冬天 温度
Sở thích|乐|音乐 电影 唱歌 跳舞 游泳 跑步 篮球 足球 读书 游戏 摄影 爱好
Lượng từ|量|个 本 张 杯 件 条 hsk30-b3-0905 位 双 辆 块 次
Từ dễ nhầm|辨|再 在 的 hsk30-b2-0118 地 做 作 买 卖 已经 以前 以后`
    .split("\n")
    .map((line) => {
      const [name, symbol, words] = line.split("|");
      return {
        name,
        symbol,
        items: Object.fromEntries(words.split(" ").map((id) => [id, {}])),
      };
    });
export function decksAfter(current, change) {
  if (change.type === "import") return { ...change.progress.decks, ...current };
  if (change.type !== "deck") return current;
  const result = { ...current },
    old = result[change.id];
  if (change.remove) delete result[change.id];
  else if (old || change.create) {
    const items = { ...old?.items };
    for (const [id, patch] of Object.entries(change.items || {})) {
      if (patch === null) delete items[id];
      else if (items[id] || change.add) items[id] = { ...items[id], ...patch };
    }
    result[change.id] = { name: change.name ?? old?.name, items };
  }
  return result;
}
export function withPersonal(base, decks) {
  const custom = Object.entries(decks || {}).flatMap(([, d]) =>
    Object.entries(d.items).filter(([, item]) => item.custom),
  );
  if (!custom.length) return base;
  const byId = new Map(base.byId),
    lookup = new Map(base.lookup);
  for (const [id, item] of custom) {
    const [h, p, v] = item.custom;
    byId.set(id, [h, p, v, "", "", "", id, ""]);
    lookup.set(id, [h, "", normalize(p), normalize(v)]);
  }
  return { ...base, byId, lookup };
}
export function importRows(rows, index, items, newId) {
  const existing = new Set(Object.keys(items));
  const additions = {};
  const errors = [];
  let duplicates = 0;
  const match = new Map();
  const signature = ([h, p, v]) =>
    JSON.stringify([h, p.normalize(), v.toLowerCase()]);
  for (const w of index.byId.values())
    if (!keyOf(w).startsWith("own:") || existing.has(keyOf(w)))
      match.set(signature(w), keyOf(w));
  rows.forEach((raw, i) => {
    const [h = "", p = "", v = "", note = "", hard = "", archived = ""] =
      raw.map((x) => String(x ?? "").trim());
    if ((!h && !p && !v && !note) || (!i && h === "Chữ Hán")) return;
    const fields = [h, p, v];
    const sig = signature(fields);
    let id = match.get(sig);
    if (!p && !v && index.byId.has(h) && !h.startsWith("own:")) id = h;
    if (
      (!id &&
        (!/\p{Script=Han}/u.test(h) ||
          !p ||
          !v ||
          h.length > 60 ||
          p.length > 160 ||
          v.length > 400)) ||
      note.length > 500
    ) {
      errors.push(i + 1);
      return;
    }
    const custom = !id;
    if (!id) {
      id = "own:" + newId();
      match.set(sig, id);
    }
    if (existing.has(id)) {
      duplicates++;
      return;
    }
    existing.add(id);
    additions[id] = {
      ...(custom ? { custom: fields } : {}),
      note,
      hard: hard === "1",
      archived: archived === "1",
    };
  });
  return { additions, errors, duplicates };
}
