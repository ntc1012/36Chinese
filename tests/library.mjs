import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const width of [1360, 375]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(8000);
    await page.goto(process.env.BASE_URL || "http://localhost:3695");
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await click("Kho học");
    await click("Từ vựng");
    await click("HSK 1");
    await page.locator(".summary").getByText("0 / 500 đã học").waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (process.env.SNAP)
      await page.screenshot({ path: process.env.SNAP + width + ".png" });
    await click("Học 10 từ mới");
    await click("Xem nghĩa");
    await click("Đã nhớ");
    page.once("dialog", (dialog) => dialog.accept());
    await click("Đóng");
    await page.getByText("1 / 500 đã học").waitFor();
    await click("Trang sau");
    await click("HSK 7-9");
    await page.getByLabel("Chọn trang").selectOption("234");
    assert.equal(await page.locator(".word:not(.head)").count(), 20);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Tất cả");
    let search = page.getByLabel("Tìm từ vựng");
    await search.fill("xue xi");
    await page.getByRole("button", { name: "学习", exact: true }).waitFor();
    await search.fill("还");
    await page
      .getByRole("button", { name: "Lưu 还", exact: true })
      .nth(1)
      .click();
    await page.getByRole("button", { name: "还", exact: true }).nth(1).click();
    await click("Xem nghĩa");
    await page.getByText("huán · Trả lại").waitFor();
    await click("Chưa nhớ");
    await click("Hoàn tất");
    await page.reload();
    await click("Sổ từ");
    await page.locator(".wordList").getByText(/^huán/).waitFor();
    assert.equal(await page.locator(".word:not(.head)").count(), 1);
    assert.deepEqual(errors, []);
    console.log("HSK", width, "OK");
    await page.close();
  }
} finally {
  await browser.close();
}
