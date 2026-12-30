import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [1360, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(process.env.BASE_URL || "http://localhost:3636/", {
      waitUntil: "networkidle",
    });
    await page.evaluate(() => document.fonts.ready);
    if (process.env.SNAP)
      await page.screenshot({ path: process.env.SNAP + width + ".png" });
    const click = (name) =>
      page
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 5000 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Bắt đầu học");
    await page
      .locator("dialog")
      .getByLabel("Lưu 你好")
      .click({ timeout: 3000 });
    await click("Xem nghĩa");
    await click("Đã nhớ");
    page.once("dialog", (dialog) => dialog.accept());
    await click("Đóng");
    await page.reload({ waitUntil: "networkidle" });
    await click("Kho học");
    await click("Sổ từ");
    await page.locator(".word:not(.head)").first().waitFor({ timeout: 5000 });
    assert.equal(await page.locator(".word:not(.head)").count(), 1);
    await click("Tổng quan");
    await page.locator(".resumeLesson button").first().click();
    assert.equal(await page.locator(".card > [lang]").textContent(), "我");
    page.once("dialog", (dialog) => dialog.accept());
    await click("Đóng");
    await click("Luyện tập");
    await click("Thanh điệu");
    assert.equal(await page.locator("article").count(), 5);
    assert.deepEqual(errors, []);
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
