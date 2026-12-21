import { useState } from "react";
import {
  Swords,
  Heart,
  Shield,
  Timer,
  Crosshair,
  Flame,
  Droplet,
  Coins,
  Gem,
} from "lucide-react";
import {
  dayKey,
  stats,
  maxHp,
  damage,
  quote,
  upgrade,
  wallet,
  critical,
  payout,
} from "./legends-economy.mjs";

export const fmt = (n: bigint | number) => n.toLocaleString("vi-VN");
const icons = [
  Swords,
  Heart,
  Shield,
  Timer,
  Crosshair,
  Flame,
  Droplet,
  Coins,
  Gem,
];
type Wallet = ReturnType<typeof wallet>;
function value(w: Wallet, k: string) {
  const v = w[k];
  switch (k) {
    case "power":
      return fmt(damage({ ...w, bonus: 0 })) + " sát thương";
    case "vitality":
      return fmt(maxHp(w)) + " HP";
    case "armor":
      return (
        (
          (100 *
            Number(
              (BigInt(1000) * BigInt(3) * v) / (BigInt(20) + BigInt(3) * v),
            )) /
          1000
        ).toFixed(1) + "% giảm đòn"
      );
    case "speed":
      return (1 + Number(v) / 20).toFixed(2) + " đòn/s";
    case "crit":
      return fmt(v) + "% chí mạng";
    case "force":
      return fmt(BigInt(150) + v * BigInt(10)) + "% sát thương";
    case "drain":
      return fmt(v) + "% hồi HP";
    case "fortune":
      return "+" + fmt(v * BigInt(5)) + "% vàng";
    case "jade":
      return "+" + fmt(v * BigInt(10)) + "% công";
  }
}
export function Shop({
  w,
  buy,
}: {
  w: Wallet;
  buy: (cmd: { type: "buy"; key: string; count: string; from: string }) => void;
}) {
  const [amount, choose] = useState("1");
  const [notice, set] = useState("");
  const learned = w.day === dayKey() ? Object.keys(w.words).length : 0;
  return (
    <section className="training">
      <div className="trainingHead">
        <h3>Tu luyện nhân vật</h3>
        <div>
          {["1", "10", "100", "MAX"].map((v) => (
            <button
              key={v}
              aria-pressed={amount === v}
              onClick={() => {
                choose(v);
                set("");
              }}
            >
              {v === "MAX" ? v : "×" + v}
            </button>
          ))}
        </div>
      </div>
      <div className="trainingStats">
        <span>
          HP {fmt(w.hero)}/{fmt(maxHp(w))}
        </span>
        <span>Đòn chí mạng {fmt(critical(w))}</span>
        <span>{fmt(payout(w))} vàng/quái</span>
      </div>
      <p>
        <b>{learned}/30 từ hôm nay</b> · Mỗi 10 từ khác nhau trả lời đúng nhận 1
        linh thạch, tối đa 3/ngày cho cả hai chế độ. Làm mới lúc 0 giờ Việt Nam.
      </p>
      {notice && <div role="status">{notice}</div>}
      <div className="trainingList">
        {Object.entries(stats).map(([k, s], i) => {
          const Icon = icons[i];
          const { can, cost, n, capped } = quote(w, k, amount);
          const dest = { ...w, [k]: w[k] + n };
          const gem = k === "jade";
          const currency = gem ? "linh thạch" : "vàng";
          return (
            <div key={k} className={gem ? "jade" : ""}>
              <div className="trainingName">
                <Icon size={19} />
                <strong>{s.name}</strong>
                <small>
                  Cấp {fmt(w[k])}
                  {"cap" in s ? "/" + s.cap : ""}
                </small>
              </div>
              <p>
                {value(w, k)}
                {n > 0 && (
                  <>
                    {" "}
                    → <b>{value(dest, k)}</b>
                  </>
                )}
              </p>
              <button
                disabled={!can}
                aria-label={
                  s.name +
                  " · " +
                  (capped ? "Đã tối đa" : "Nâng " + fmt(n) + " cấp")
                }
                onClick={() => {
                  const from = String(w[k]);
                  if (!upgrade(w, k, n)) return;
                  buy({ type: "buy", key: k, count: String(n), from });
                  set(
                    s.name +
                      " +" +
                      fmt(n) +
                      " cấp · −" +
                      fmt(cost) +
                      " " +
                      currency,
                  );
                }}
              >
                {capped ? (
                  "Đã tối đa"
                ) : (
                  <>
                    <span>
                      {n > 0 ? "+" + fmt(n) + " cấp" : "Cần cho 1 cấp"}
                    </span>
                    <b>
                      {fmt(cost)} {currency}
                    </b>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
      <details>
        <summary>Cách tính chỉ số và phần thưởng</summary>
        <p>
          Chọn MAX để xem số cấp mua được cho từng chỉ số. Mỗi lần mua chỉ áp
          dụng cho một chỉ số. Tốc đánh tối đa 3 đòn/giây. Tỉ lệ chí mạng cộng
          dồn theo đòn, đủ 100% thì đòn đó chí mạng và giữ phần dư.
        </p>
        <p>
          Yêu linh phản công mỗi 3 giây. Phòng thủ giảm sát thương còn tối thiểu
          1 HP, hút máu hồi theo sát thương thực tế và tích lũy cả phần lẻ. Hết
          HP sẽ nghỉ 5 giây rồi hồi đầy. Các chỉ số chiến đấu áp dụng trong Idle
          Battle.
        </p>
        <p>
          Độ khó và phần thưởng tăng theo ải. Phần vàng lẻ được cộng dồn đến khi
          đủ một vàng. Typing Battle thưởng vàng tối đa 3 lần mỗi từ/ngày. Các
          lần ôn sau vẫn hồi Linh lực.
        </p>
      </details>
    </section>
  );
}
