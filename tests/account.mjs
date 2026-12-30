// Exercise the real Supabase client against a simulated OAuth and REST backend.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://localhost:3691";
const browser = await chromium.launch({ channel: "chrome", headless: true });
let row = null,
  offline = false;
const token = "00000000-1111-4000-8000-000000000012";
let member = {};
async function device(width) {
  const page = await browser.newPage({ viewport: { width, height: 820 } });
  page.setDefaultTimeout(5500);
  const user = {
    id: "00000000-0000-4000-8000-000000000012",
    aud: "authenticated",
    email: "learner@example.org",
    user_metadata: {},
    app_metadata: { provider: "google" },
  };
  const session = {
    user,
    access_token: "test-token",
    token_type: "bearer",
    refresh_token: "test-refresh",
    expires_in: 3600,
  };
  await page.route("https://*.supabase.co/**", async (route) => {
    const req = route.request(),
      u = new URL(req.url());
    const send = (v, status = 200) =>
      route.fulfill({
        status,
        json: v,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-expose-headers": "Content-Range",
        },
      });
    if (u.pathname.endsWith("/authorize")) {
      assert.equal(u.searchParams.get("provider"), "google");
      assert(u.searchParams.has("code_challenge"));
      assert.equal(u.searchParams.get("redirect_to"), base + "/");
      return route.fulfill({
        status: 302,
        headers: { location: base + "/?code=test" },
      });
    }
    if (u.pathname.endsWith("/token")) return send(session);
    if (u.pathname.endsWith("/logout"))
      return route.fulfill({
        status: 204,
        headers: { "access-control-allow-origin": "*" },
      });
    if (u.pathname.endsWith("/rpc/beta_cohort")) {
      const { action, args } = req.postDataJSON();
      if (action === "join") {
        assert.equal(args.code, token);
        member = { label: "Thử nghiệm" };
      }
      if (action === "complete") member.completed = true;
      if (action === "rate") {
        assert(member.completed);
        member.rating = args.rating;
      }
      if (action === "leave") member = {};
      return send(member);
    }
    if (u.pathname.endsWith("/user")) return send(user);
    if (u.pathname.endsWith("/rpc/admin_portal")) return send(false);
    if (u.pathname.endsWith("/app_signals")) return send({}, 201);
    if (u.pathname.endsWith("/beta_feedback")) {
      const input = req.postDataJSON();
      assert.equal(req.method(), "POST");
      assert.deepEqual(input, {
        category: "idea",
        page: "/",
        subject: "",
        message: "Góp ý thử nghiệm",
        version: "B03",
      });
      return send({}, 201);
    }
    assert(u.pathname.endsWith("/learner_progress"));
    if (offline) return send({ message: "offline" }, 403);
    if (req.method() === "GET") return send(row ? [row] : []);
    row = { revision: 1, ...row, ...req.postDataJSON() };
    return send([{ revision: row.revision }]);
  });
  await page.goto(base);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const ready = () =>
    page.getByRole("button", { name: "Tài khoản · Đã đồng bộ" }).waitFor();
  return { page, click, ready };
}
try {
  const a = await device(1360);
  await a.click("Lưu 你好");
  await a.click("Đăng nhập bằng Google");
  await a.ready();
  await a.click("Chọn trình độ và mục tiêu học");
  await a.click("Tiếp theo");
  await a.click("15 phút");
  await a.click("Lưu kế hoạch");
  await a.ready();
  await a.click("Góp ý");
  await a.page.locator(".betaDialog textarea").fill("Góp ý thử nghiệm");
  await a.click("Gửi phản hồi");
  await a.click("Quay lại học");
  await a.click("Tài khoản · Đã đồng bộ");
  await a.click("Nhập tiến độ khách");
  await a.ready();
  await a.click("Đóng tài khoản");
  await a.click("Bắt đầu học");
  await a.click("Xem nghĩa");
  await a.click("Đã nhớ");
  a.page.once("dialog", (dialog) => dialog.accept());
  await a.click("Đóng");
  await a.ready();
  assert.equal(row.progress.cards["你好"].days, 1);
  const b = await device(375);
  await b.click("Đăng nhập bằng Google");
  await b.ready();
  await b.page.locator(".studyPlan").filter({ hasText: "/15 phút" }).waitFor();
  await b.page.getByLabel("Bỏ lưu 你好").waitFor();
  await b.page.getByText("Tiếp tục học").waitFor();
  offline = true;
  await b.click("Lưu 我");
  await b.page.getByLabel("Tài khoản · Chưa đồng bộ").waitFor();
  offline = false;
  await b.page.reload();
  await b.ready();
  assert.deepEqual(row.progress.saved, ["你好", "我"]);
  const synced = (p) =>
    p.locator(".legStatus").filter({ hasText: "Đã đồng bộ" }).waitFor();
  await a.page.evaluate(() =>
    localStorage.setItem(
      "36chinese.legends.v2.00000000-0000-4000-8000-000000000012",
      JSON.stringify({ power: 1, gold: 2000, energy: 72000 }),
    ),
  );
  await a.click("Game");
  await synced(a.page);
  await a.click("×10");
  await a.page.locator(".trainingList button").first().click();
  await synced(a.page);
  assert.equal(row.progress.legends.wallet.gold, "500");
  await b.click("Game");
  await synced(b.page);
  assert.match(
    await b.page.locator(".trainingName").first().innerText(),
    /Cấp 11/,
  );
  offline = true;
  await b.page.locator(".trainingList button").first().click();
  await b.page.getByText(/Chờ kết nối lại/).waitFor();
  offline = false;
  await b.page.reload();
  await b.ready();
  await b.click("Game");
  await synced(b.page);
  assert.equal(row.progress.legends.wallet.power, "12");
  assert.equal(row.progress.legends.wallet.gold, "240");
  assert.equal(row.progress.legends.wallet.energy, 72000);
  await b.click("Tổng quan");
  await b.click("Tài khoản · Đã đồng bộ");
  await b.click("Đăng xuất");
  await b.page.getByLabel("Đăng nhập bằng Google").waitFor();
  await b.page.getByText("Bắt đầu học").waitFor();
  await b.page.getByLabel("Lưu 你好", { exact: true }).waitFor();
  await b.page.goto(base + "/#beta=" + token);
  await b.click("Học với tư cách khách");
  await b.page.getByText("Bắt đầu học").waitFor();
  await b.page.goto(base + "/#beta=" + token);
  await b.click("Đăng nhập Google");
  await b.ready();
  assert(!member.label);
  await b.click("Tham gia Closed Beta");
  await b.page.locator("details.trialBox").waitFor();
  await b.click("Tiếp tục học");
  for (let i = 0; i < 5; i++) {
    await b.click("Xem nghĩa");
    await b.click("Đã nhớ");
  }
  await b.click("4 trên 5");
  await b.page.getByText(/Đã nhận đánh giá/).waitFor();
  await b.click("Hoàn tất");
  await b.page.locator("details.trialBox summary").click();
  b.page.once("dialog", (d) => d.accept());
  await b.click("Rời nhóm");
  await b.page.locator("details.trialBox").waitFor({ state: "detached" });
  assert.deepEqual(member, {});
  console.log("B03 invite, opt-in, rating and leave OK");
  console.log(
    "OAuth, guest import, review, device sync, game migration, purchases, offline retry and sign-out OK",
  );
} finally {
  await browser.close();
}
