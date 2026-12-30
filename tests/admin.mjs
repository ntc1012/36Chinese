// Run against a local production build. No real accounts or feedback are used.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const base = process.env.BASE_URL || "http://127.0.0.1:3691";
const now = new Date().toISOString();
const summary = {
  time: now,
  users: 12,
  synced: 10,
  plans: 7,
  active7: 5,
  active30: 8,
  total: 1,
  new: 1,
  working: 0,
  urgent: 0,
  daily: Array.from({ length: 30 }, (_, i) => ({
    d: new Date(Date.now() - (29 - i) * 86400000).toISOString().slice(0, 10),
    joined: 1,
    active: i % 4,
  })),
  incidents: [
    { kind: "sync", version: "B03", hits: 2, screen: 3, latest: now },
  ],
};
const ticket = {
  id: "demo-1234",
  revision: 1,
  created_at: now,
  category: "bug",
  page: "/writing",
  message: "Không hiển thị hướng dẫn viết chữ Hán",
  priority: "normal",
  status: "new",
  version: "B03",
  subject: "Kiểm tra",
  note: "",
};
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 820 } });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let permitted = false,
    read = 0;
  const user = {
    id: "00000000-0000-4000-8000-000000000012",
    aud: "authenticated",
    email: "admin@example.org",
    app_metadata: { provider: "google" },
    user_metadata: {},
  };
  await page.route("https://*.supabase.co/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    const send = (json, status = 200) =>
      route.fulfill({
        json,
        status,
        headers: { "access-control-allow-origin": "*" },
      });
    if (path.endsWith("/authorize"))
      return route.fulfill({
        status: 302,
        headers: { location: base + "/?code=test" },
      });
    if (path.endsWith("/token"))
      return send({
        user,
        access_token: "fake",
        token_type: "bearer",
        refresh_token: "test",
        expires_in: 3600,
      });
    if (path.endsWith("/rpc/beta_cohort")) {
      const { action, args } = request.postDataJSON();
      if (action === "me") return send({});
      assert(permitted);
      if (action === "groups") return send([]);
      if (action === "create") assert.equal(args.capacity, 20);
      return send([
        {
          code: "test-id",
          label: "Thử nghiệm",
          closed: action === "close",
          capacity: 20,
          members: 0,
          completed: 0,
          ratings: 0,
          score: null,
          responded: 0,
          expires_at: now,
        },
      ]);
    }
    if (path.endsWith("/user")) return send(user);
    if (path.endsWith("/learner_progress")) return send([]);
    if (path.endsWith("/health") || path.endsWith("/app_signals"))
      return send({});
    assert(path.endsWith("/rpc/admin_portal"));
    const { action, args } = request.postDataJSON();
    if (action === "access") return send(permitted);
    if (!permitted)
      return send({ code: "42501", message: "Admin access required" }, 403);
    if (action === "summary") return send(summary);
    if (action === "list") {
      read++;
      return send({ total: 1, items: [ticket] });
    }
    assert.equal(action, "edit");
    assert.equal(args.revision, 1);
    assert.equal(args.id, ticket.id);
    assert.equal(args.note, "Đã kiểm tra");
    assert.equal(args.status, "working");
    Object.assign(ticket, args, { revision: 2 });
    summary.working = 1;
    summary.new = 0;
    return send({ revision: 2 });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(base + "/admin");
  await page.locator(".opsGate").waitFor();
  await page.goto(base);
  await click("Đăng nhập bằng Google");
  await page.getByRole("button", { name: "Tài khoản · Đã đồng bộ" }).waitFor();
  await page.goto(base + "/admin");
  await page.getByText(/chưa có quyền quản trị/).waitFor();
  assert.equal(read, 0);
  permitted = true;
  await page.goto(base);
  await click("Tài khoản · Đã đồng bộ");
  await click("Quản trị Beta");
  await page.locator(".opsTicket").click();
  await page.locator(".opsEditor select").first().selectOption("working");
  await page.locator(".opsEditor textarea").fill("Đã kiểm tra");
  await click("Lưu thay đổi");
  await page.locator(".opsTicket [data-state=working]").waitFor();
  const checkWidth = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  await checkWidth();
  await click("Người dùng");
  await click("30 ngày");
  assert.equal(await page.locator(".opsChart>div").count(), 30);
  await checkWidth();
  await click("Tình trạng");
  await page.getByText(/Đồng bộ tiến độ/).waitFor();
  await checkWidth();
  await click("Closed Beta");
  await page.getByLabel("Tên nhóm").fill("Thử nghiệm");
  await click("Tạo liên kết");
  await page.getByRole("button", { name: "Sao chép lời mời" }).waitFor();
  await checkWidth();
  page.once("dialog", (d) => d.accept());
  await click("Đóng liên kết");
  await page.getByText("Đã đóng", { exact: true }).waitFor();
  await page.setViewportSize({ width: 1360, height: 840 });
  await click("Phản hồi");
  await page.locator(".opsTicket").waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Admin, signed-out, denied, editing, statistics, diagnostics and viewport checks passed",
  );
} finally {
  await browser.close();
}
