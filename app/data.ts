export const lessons = [
  {
    title: "Chào hỏi cơ bản",
    sub: "打招呼",
    rows: [
      ["你好", "nǐ hǎo", "Xin chào", "你好吗？", "Bạn khỏe không?"],
      ["我", "wǒ", "Tôi", "我很好。", "Tôi rất khỏe."],
      ["你", "nǐ", "Bạn", "你叫什么名字？", "Bạn tên là gì?"],
      ["好", "hǎo", "Tốt, khỏe", "今天很好。", "Hôm nay rất tốt."],
      ["谢谢", "xièxie", "Cảm ơn", "谢谢你！", "Cảm ơn bạn!"],
      ["再见", "zàijiàn", "Tạm biệt", "老师，再见！", "Tạm biệt thầy cô!"],
    ],
  },
  {
    title: "Làm quen",
    sub: "认识你",
    rows: [
      ["叫", "jiào", "Tên là, gọi", "我叫小明。", "Tôi tên là Tiểu Minh."],
      ["名字", "míngzi", "Tên", "你的名字很好听。", "Tên bạn rất hay."],
      ["是", "shì", "Là", "我是学生。", "Tôi là học sinh."],
      ["越南", "Yuènán", "Việt Nam", "我是越南人。", "Tôi là người Việt Nam."],
      ["朋友", "péngyou", "Bạn bè", "我们是朋友。", "Chúng ta là bạn."],
      [
        "认识",
        "rènshi",
        "Quen biết",
        "很高兴认识你。",
        "Rất vui được biết bạn.",
      ],
    ],
  },
  {
    title: "Gia đình",
    sub: "家人",
    rows: [
      ["家", "jiā", "Nhà, gia đình", "我爱我家。", "Tôi yêu gia đình mình."],
      ["爸爸", "bàba", "Bố", "爸爸在家。", "Bố ở nhà."],
      ["妈妈", "māma", "Mẹ", "妈妈爱喝茶。", "Mẹ thích uống trà."],
      ["哥哥", "gēge", "Anh trai", "我有一个哥哥。", "Tôi có một anh trai."],
      ["姐姐", "jiějie", "Chị gái", "姐姐是老师。", "Chị gái là giáo viên."],
      ["弟弟", "dìdi", "Em trai", "弟弟在看书。", "Em trai đang đọc sách."],
    ],
  },
  {
    title: "Gọi đồ uống",
    sub: "喝什么",
    rows: [
      ["喝", "hē", "Uống", "你喝什么？", "Bạn uống gì?"],
      ["水", "shuǐ", "Nước", "请喝水。", "Mời uống nước."],
      ["茶", "chá", "Trà", "我喜欢喝茶。", "Tôi thích uống trà."],
      ["咖啡", "kāfēi", "Cà phê", "我要咖啡。", "Tôi muốn cà phê."],
      ["杯", "bēi", "Cốc, ly", "请给我一杯水。", "Cho tôi một cốc nước."],
      ["牛奶", "niúnǎi", "Sữa bò", "我每天喝牛奶。", "Tôi uống sữa mỗi ngày."],
    ],
  },
];
export const words = lessons.flatMap((l) => l.rows);
export const tones = [
  ["妈", "mā", "Mẹ", "Cao và ngang", "M10 15H150"],
  ["麻", "má", "Gai, tê", "Từ trung bình lên cao", "M10 58Q55 65 150 12"],
  ["马", "mǎ", "Ngựa", "Hạ thấp rồi lên khi đọc riêng", "M10 48Q70 132 150 24"],
  ["骂", "mà", "Mắng", "Từ cao xuống thấp, dứt khoát", "M10 12L150 86"],
  ["吗", "ma", "Trợ từ nghi vấn", "Nhẹ và ngắn, tùy âm trước", "M65 50h30"],
];
