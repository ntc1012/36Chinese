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
Từ dễ nhầm|辨|再 在 的 hsk30-b2-0118 地 做 作 买 卖 已经 以前 以后
Nhà cửa|屋|客厅 卧室 厨房 卫生间 阳台 窗户 门 墙 楼梯 电梯 房租 钥匙
Đồ gia dụng|灯|冰箱 空调 洗衣机 电视 灯 沙发 桌子 椅子 床 镜子 毛巾 牙刷
Nấu ăn|锅|锅 刀 筷子 碗 盘子 勺 盐 糖 油 炒 煮 切
Rau củ|菜|西红柿 黄瓜 土豆 白菜 萝卜 葱 蒜 辣椒 蘑菇 茄子 玉米 蔬菜
Trái cây|果|香蕉 葡萄 西瓜 橘子 果树 桃 梨 果汁 甜 酸 水果 苹果
Cơ thể|身|头 眼睛 鼻子 嘴 耳朵 脸 手 脚 腿 胳膊 肚子 心脏
Cảm xúc|心|高兴 快乐 开心 难过 伤心 生气 害怕 紧张 担心 失望 感动 兴奋
Tính cách|性|热情 友好 诚实 认真 勇敢 聪明 幽默 耐心 马虎 害羞 自信 懒
Thể thao|球|比赛 运动员 教练 足球 篮球 乒乓球 网球 羽毛球 跑步 游泳 爬山 锻炼
Thiên nhiên|山|山 河 海 湖 树 花 草 森林 沙漠 岛 天空 云
Động vật|猫|狗 猫 鸟 鱼 马 牛 羊 猪 鸡 鸭子 大熊猫 狮子
Trang phục|衣|衬衫 裤子 裙子 外套 毛衣 帽子 袜子 鞋 眼镜 手表 口袋 试
Ngân hàng|钱|银行 现金 信用卡 存款 利息 贷款 账户 汇率 支付 密码 人民币 美元
Chuyển phát|寄|快递 包裹 地址 电话 收到 寄 送 邮局 联系 确认 号码 重量
Sản xuất|厂|生产 工厂 设备 机器 材料 样品 质量 标准 检查 技术 成本 安全
Đàm phán|谈|合作 条件 价格 优惠 折扣 谈判 同意 拒绝 要求 建议 合同 签字`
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
