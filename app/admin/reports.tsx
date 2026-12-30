import { useEffect, useState } from "react";
import { CircleCheck, TriangleAlert, Clock3 } from "lucide-react";
import { signals } from "../diagnostics";
import { ROUTES } from "../routes.mjs";
import { stamp, type Summary } from "./portal";

export function Statistics({ summary: s }: { summary: Summary }) {
  const [span, range] = useState(7);
  const days = s.daily.slice(-span);
  const total = days.reduce((sum, d) => sum + d.joined, 0);
  const max = Math.max(
    1,
    ...days.map((day) => Math.max(day.joined, day.active)),
  );
  return (
    <>
      <div className="opsStrip metrics">
        {(
          [
            ["Tài khoản", s.users],
            ["Đã đồng bộ", s.synced],
            ["Đặt mục tiêu", s.plans],
            ["Hoạt động 30 ngày", s.active30],
          ] as const
        ).map(([title, count]) => (
          <div key={title}>
            <span>{title}</span>
            <b>{count}</b>
          </div>
        ))}
      </div>
      <section className="opsPanel">
        <div className="opsPanelHead">
          <h2>Hoạt động theo ngày</h2>
          <div>
            {[7, 30].map((n) => (
              <button
                key={n}
                aria-pressed={span === n}
                onClick={() => range(n)}
              >
                {n} ngày
              </button>
            ))}
          </div>
        </div>
        <div className="opsLegend">
          <span>
            Hoạt động · {span === 7 ? s.active7 : s.active30} tài khoản
          </span>
          <span>Đăng ký mới · {total}</span>
        </div>
        <div className="opsChart" aria-hidden="true">
          {days.map((day, i) => (
            <div
              key={day.d}
              title={
                day.d +
                " · " +
                day.active +
                " hoạt động, " +
                day.joined +
                " mới"
              }
            >
              <div>
                <i style={{ height: (day.active / max) * 100 + "%" }} />
                <i style={{ height: (day.joined / max) * 100 + "%" }} />
              </div>
              <small>
                {span === 7 || i % 5 === 0 || i === span - 1
                  ? day.d.slice(8)
                  : ""}
              </small>
            </div>
          ))}
        </div>
        <details>
          <summary>Xem số liệu từng ngày</summary>
          <table>
            <thead>
              <tr>
                <th>Ngày</th>
                <th>Hoạt động</th>
                <th>Đăng ký</th>
              </tr>
            </thead>
            <tbody>
              {days
                .slice()
                .reverse()
                .map((d) => (
                  <tr key={d.d}>
                    <td>{d.d.split("-").reverse().join("/")}</td>
                    <td>{d.active}</td>
                    <td>{d.joined}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </details>
        <p>
          Mỗi tài khoản được tính một lần trong khoảng đã chọn nếu có ngày ôn
          thẻ hoặc hoạt động đã đồng bộ (phút học, luyện viết, thanh điệu, nghe
          chép). Ngày học theo thiết bị, ngày đăng ký theo giờ Việt Nam. Không
          tính khách hoặc lượt chỉ đăng nhập.
        </p>
      </section>
    </>
  );
}
const checks = [
  ["Kho từ HSK", "/hsk.json"],
  ["Dữ liệu nét viết", "/strokes/index.json"],
  ["Âm thanh Pinyin", "/pinyin/a1.mp3"],
  [
    "Xác thực Supabase",
    (process.env.NEXT_PUBLIC_SUPABASE_URL || "") + "/auth/v1/health",
  ],
] as const;
type Probe = { ok: boolean; ms: number };
export function Health({
  summary: s,
  ms,
  failed,
  revision,
}: {
  summary: Summary;
  ms: number;
  failed: boolean;
  revision: number;
}) {
  const [checksDone, set] = useState<Record<string, Probe>>({});
  useEffect(() => {
    const controller = new AbortController();
    set({});
    const timeout = setTimeout(() => controller.abort(), 9000);
    let live = true;
    for (const [name, url] of checks) {
      const start = performance.now();
      const auth = url.startsWith("https://");
      void fetch(url, {
        method: auth ? "GET" : "HEAD",
        cache: "no-store",
        signal: controller.signal,
        headers: auth
          ? { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "" }
          : {},
      })
        .then(
          (r) =>
            r.ok &&
            !!r.headers
              .get("content-type")
              ?.includes(url.endsWith("mp3") ? "audio/" : "json"),
        )
        .catch(() => false)
        .then((ok) => {
          if (live)
            set((prev) => ({
              ...prev,
              [name]: { ok, ms: Math.round(performance.now() - start) },
            }));
        });
    }
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [revision]);
  const rows = [
    ["Truy vấn Supabase", { ms, ok: !failed }],
    ...checks.map(([label]) => [label, checksDone[label]]),
  ] as [string, Probe | undefined][];
  return (
    <div className="opsReports">
      <section className="opsPanel">
        <h2>Kiểm tra kết nối</h2>
        {rows.map(([label, test]) => (
          <div className="opsCheck" key={label}>
            {test ? (
              test.ok ? (
                <CircleCheck size={19} />
              ) : (
                <TriangleAlert size={19} />
              )
            ) : (
              <Clock3 size={19} />
            )}
            <span>{label}</span>
            <b>
              {!test ? "Đang đo…" : test.ok ? test.ms + " ms" : "Chưa kết nối"}
            </b>
          </div>
        ))}
        <p>
          Đo từ trình duyệt này mỗi phút khi trang hiển thị. Kiểm tra khả năng
          truy cập tệp, không kiểm tra từng bản ghi.
        </p>
      </section>
      <section className="opsPanel">
        <div className="opsPanelHead">
          <h2>Lỗi ghi nhận · 24 giờ</h2>
          <b>{s.incidents.reduce((n, x) => n + x.hits, 0)}</b>
        </div>
        {s.incidents.length ? (
          s.incidents.map((row) => (
            <div
              key={[row.kind, row.screen, row.version].join("-")}
              className="opsCheck"
            >
              <TriangleAlert size={18} />
              <span>
                {signals[row.kind]} · {ROUTES[row.screen]?.label}
                <small>
                  {row.version} · {stamp(row.latest)}
                </small>
              </span>
              <b>×{row.hits}</b>
            </div>
          ))
        ) : (
          <div className="opsEmpty">
            Chưa nhận được báo cáo lỗi tự động trong 24 giờ qua.
          </div>
        )}
        <p>
          Mỗi loại lỗi được ghi tối đa một lần trong mỗi khung 10 phút của một
          tài khoản. Lỗi khi mất mạng, khi tắt gửi hoặc ở chế độ khách có thể
          không được ghi nhận.
        </p>
      </section>
    </div>
  );
}
