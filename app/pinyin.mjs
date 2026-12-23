// Written y/w syllables have no consonant initial. Store full finals for learners.
export const initials = "b p m f d t n l g k h j q x zh ch sh r z c s".split(
  " ",
);
export const finals =
  "a o e i u ü ai ei ao ou ia ie ua uo üe iao iou uai uei an en in ün ian uan üan uen ang eng ing ong iang uang ueng iong er".split(
    " ",
  );
const zero = {
  yi: "i",
  ya: "ia",
  ye: "ie",
  yao: "iao",
  you: "iou",
  yan: "ian",
  yin: "in",
  yang: "iang",
  ying: "ing",
  yong: "iong",
  yu: "ü",
  yue: "üe",
  yuan: "üan",
  yun: "ün",
  wu: "u",
  wa: "ua",
  wo: "uo",
  wai: "uai",
  wei: "uei",
  wan: "uan",
  wen: "uen",
  wang: "uang",
  weng: "ueng",
};
export function split(base) {
  const start = base.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/u)?.[0] || "";
  let end = zero[base] || base.slice(start.length);
  if (["j", "q", "x"].includes(start)) end = end.replace(/^u/, "ü");
  end = { iu: "iou", ui: "uei", un: "uen" }[end] || end;
  return { base, start, end };
}
const vowelMarks = {
  a: "āáǎà",
  e: "ēéěè",
  i: "īíǐì",
  o: "ōóǒò",
  u: "ūúǔù",
  ü: "ǖǘǚǜ",
};
export function markTone(base, tone) {
  if (tone === 5) return base;
  // Prefer a/e, then o in ou, otherwise the last vowel.
  const i = base.search(/[ae]|o(?=u)|[iouü](?![aeiouü])/);
  return i < 0
    ? base
    : base.slice(0, i) + vowelMarks[base[i]][tone - 1] + base.slice(i + 1);
}
export function parseInput(value) {
  const text = value
    .trim()
    .toLowerCase()
    .replace(/u:|v/g, "ü")
    .normalize("NFD");
  const marks = ["\u0304", "\u0301", "\u030c", "\u0300"];
  const base = text
    .replace(/[\u0304\u0301\u030c\u0300]/g, "")
    .normalize("NFC")
    .replace(/[1-4]$/, "")
    .replace(/^([jqxy])ü/, "$1u");
  return {
    base,
    tone:
      Number(text.match(/[1-4]$/)?.[0]) ||
      marks.findIndex((m) => text.includes(m)) + 1,
  };
}
export const sounds = [1, 2, 3, 4];
export const audioName = (base, tone) => base.replace("ü", "v") + tone;
export const syllables =
  "a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nun nuo nü nüe o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo"
    .split(" ")
    .map(split);
export const groups = [...initials, "y", "w", "∅"].map((name) => ({
  name,
  items: syllables.filter(
    (s) => (s.start || s.base.match(/^[yw]/)?.[0] || "∅") === name,
  ),
}));
export const pairs = [
  ["一共", "yígòng", 4, "Tổng cộng"],
  ["一半", "yíbàn", 4, "Một nửa"],
  ["一点儿", "yìdiǎnr", 3, "Một chút"],
  ["不是", "bú shì", 4, "Không phải"],
  ["可以", "kěyǐ", 3, "Có thể"],
  ["我们", "wǒmen", 5, "Chúng tôi"],
  ["打扫", "dǎsǎo", 3, "Quét dọn"],
  ["明白", "míngbai", 5, "Hiểu"],
  ["朋友", "péngyou", 5, "Bạn bè"],
  ["洗澡", "xǐzǎo", 3, "Tắm"],
  ["谢谢", "xièxie", 5, "Cảm ơn"],

  ["今天", "jīntiān", 1, "Hôm nay"],
  ["医生", "yīshēng", 1, "Bác sĩ"],
  ["工作", "gōngzuò", 4, "Làm việc"],
  ["面包", "miànbāo", 1, "Bánh mì"],
  ["老师", "lǎoshī", 1, "Giáo viên"],
  ["公园", "gōngyuán", 2, "Công viên"],
  ["足球", "zúqiú", 2, "Bóng đá"],
  ["同学", "tóngxué", 2, "Bạn học"],
  ["银行", "yínháng", 2, "Ngân hàng"],
  ["学习", "xuéxí", 2, "Học tập"],
  ["牛奶", "niúnǎi", 3, "Sữa bò"],
  ["汉语", "Hànyǔ", 3, "Tiếng Trung"],
  ["电脑", "diànnǎo", 3, "Máy tính"],
  ["考试", "kǎoshì", 4, "Kỳ thi"],
  ["电影", "diànyǐng", 3, "Phim"],
  ["高兴", "gāoxìng", 4, "Vui"],
  ["医院", "yīyuàn", 4, "Bệnh viện"],
  ["妈妈", "māma", 5, "Mẹ"],
  ["爸爸", "bàba", 5, "Bố"],
  ["哥哥", "gēge", 5, "Anh trai"],
  ["什么", "shénme", 5, "Cái gì"],
  ["孩子", "háizi", 5, "Trẻ em"],
  ["饺子", "jiǎozi", 5, "Bánh chẻo"],
  ["衣服", "yīfu", 5, "Quần áo"],
  ["名字", "míngzi", 5, "Tên"],
  ["椅子", "yǐzi", 5, "Cái ghế"],
];
export const sandhi = [
  [
    "Hai thanh 3 liên tiếp",
    "Khi hai thanh 3 đứng liền trong một nhóm, thanh đầu đọc gần như thanh 2.",
    "水果",
    "shuǐguǒ",
    "shuíguǒ",
    "Trái cây",
  ],
  [
    "不 trước thanh 4",
    "不 thường đọc thành bú trước một âm thanh 4.",
    "不对",
    "bù duì",
    "bú duì",
    "Không đúng",
  ],
  [
    "一 trước thanh 4",
    "一 thường đọc thành yí trước thanh 4.",
    "一定",
    "yī dìng",
    "yí dìng",
    "Nhất định",
  ],
  [
    "一 trước thanh 1, 2, 3",
    "一 thường đọc thành yì trước thanh 1, 2 hoặc 3. Khi đếm riêng vẫn đọc yī.",
    "一起",
    "yī qǐ",
    "yì qǐ",
    "Cùng nhau",
  ],
  [
    "Thanh nhẹ",
    "Âm thứ hai ngắn, nhẹ và không có dấu thanh. Cao độ tùy âm trước.",
    "妈妈",
    "māma",
    "māma",
    "Mẹ",
  ],
];
const practice =
  "ma ba mi shu bao liu shi tang fen yan bo cha hua xiang wan jia ming xie qing qi gong dong zhong fu zhu ge da ke bei dian xin guo tian yun".split(
    " ",
  );
function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function makeRound(mode) {
  const choices =
    mode === "words" ? [1, 2, 3, 4, 5] : mode === "contrast" ? [2, 3] : sounds;
  const tones = shuffled(
    Array.from({ length: 10 }, (_, i) => choices[i % choices.length]),
  );
  const bases = shuffled(practice);
  const bins = choices.map((t) => shuffled(pairs.filter((w) => w[2] === t)));
  return tones.map((tone, i) => {
    if (mode === "words") {
      const [audio, label, , vi] = bins[tone - 1].pop();
      return {
        audio,
        label: tone === 5 ? label + " · Thanh nhẹ" : label,
        vi,
        tone,
      };
    }
    const base = bases[i];
    return {
      audio: audioName(base, tone),
      label: markTone(base, tone),
      vi: "",
      tone,
    };
  });
}
export const tips = {
  b: "Khép hai môi, mở nhanh và không bật hơi mạnh.",
  p: "Khép hai môi rồi bật hơi rõ. Thử đặt tay trước miệng để so với b.",
  m: "Khép môi và để hơi thoát qua mũi.",
  f: "Chạm nhẹ răng trên vào môi dưới, đẩy hơi qua khe.",
  d: "Chạm đầu lưỡi sát lợi trên, nhả nhẹ, không bật hơi mạnh.",
  t: "Đặt đầu lưỡi như d, nhưng bật hơi rõ.",
  n: "Chạm đầu lưỡi vào lợi trên, cho hơi đi qua mũi.",
  l: "Chạm đầu lưỡi vào lợi trên, cho hơi đi qua hai bên lưỡi.",
  g: "Nâng phần sau lưỡi chạm ngạc mềm, nhả nhẹ.",
  k: "Giữ vị trí lưỡi như g, bật hơi mạnh hơn.",
  h: "Đưa phần sau lưỡi gần ngạc mềm, thổi hơi qua khe.",
  j: "Đầu lưỡi gần răng dưới, nâng mặt lưỡi, nhả âm không bật hơi mạnh.",
  q: "Đầu lưỡi gần răng dưới, nâng mặt lưỡi như j, bật hơi rõ.",
  x: "Đầu lưỡi gần răng dưới, nâng mặt lưỡi rồi cho hơi xát qua khe hẹp.",
  zh: "Nâng đầu lưỡi ra sau lợi trên, nhả âm không bật hơi mạnh.",
  ch: "Nâng đầu lưỡi như zh và bật hơi rõ.",
  sh: "Nâng đầu lưỡi ra sau lợi trên và giữ luồng hơi xát liên tục.",
  r: "Nâng đầu lưỡi ra sau lợi trên, phát tiếng có rung dây thanh, không rung đầu lưỡi.",
  z: "Đầu lưỡi gần răng, nhả âm tắc xát ngắn, không bật hơi mạnh.",
  c: "Đặt lưỡi như z nhưng bật hơi rõ.",
  s: "Đưa lưỡi gần mặt sau răng và đẩy hơi đều qua khe nhỏ.",
};
export function convertPinyinLive(text) {
  return String(text || "").replace(
    /((?:[a-zü]|u:)+)([0-5])/gi,
    (_, raw, digit) => {
      const base = raw
        .toLowerCase()
        .replace(/u:|v/g, "ü")
        .replace(/([jqxy])ü/g, "$1u");
      return markTone(base, Number(digit) || 5);
    },
  );
}
export function applyToneToLast(text, tone) {
  const s = String(text || "");
  if (tone === "ü") {
    return /[uv]$/i.test(s) ? s.slice(0, -1) + "ü" : s + "ü";
  }
  if (![1, 2, 3, 4].includes(tone)) return s;
  return s.replace(/([a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)$/i, (syllable) =>
    markTone(parseInput(syllable).base, tone),
  );
}
