import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
try {
  await Promise.all(
    [1360, 375].map(async (width) => {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      page.setDefaultTimeout(9500);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const btn = (name) =>
        page.getByRole("button", { name, exact: true }).first();
      const click = (name) => btn(name).click();
      const check = async (name) => {
        await page.evaluate(() => document.fonts.ready);
        if (process.env.SNAP)
          await page.screenshot({
            path: process.env.SNAP + name + width + ".png",
          });
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          name,
        );
      };
      await page.goto(process.env.BASE_URL || "http://localhost:3697/");
      await click("Luyện tập");
      await check("chart");
      await page.getByLabel("Tìm âm tiết").fill("nv3");
      await page.getByText("nǚ", { exact: true }).waitFor();
      await page.locator(".pyNotes .t3").click();
      await page.getByLabel("Tìm âm tiết").fill("ma");
      await click("mai");
      await page.getByText("mǎi", { exact: true }).waitFor();
      await click("Đọc theo");
      await btn("Dừng ghi").waitFor();
      await page.waitForTimeout(450);
      await click("Dừng ghi");
      await page.locator(".recorder audio").waitFor();
      await click("Thanh điệu");
      await check("guide");
      await page.locator(".toneGuide button").last().click();
      await click("Luyện nghe");
      await page.locator(".quizModes button").first().click();
      await check("quiz");
      for (let i = 0; i < 10; i++) {
        await click("Thanh 1");
        await click(i === 9 ? "Xem kết quả" : "Câu tiếp theo");
      }
      await page.getByText("Đúng 3 / 10 câu").waitFor();
      await click("Luyện lại câu sai");
      await page.getByText(/Câu 1 \/ 7/).waitFor();
      await page.reload();
      await click("Luyện tập");
      await click("Luyện nghe");
      await page.getByText("Cao nhất 3/10").waitFor();
      await page.locator(".quizModes button").last().click();
      await click("Thanh nhẹ");
      await page.locator(".feedback").waitFor();
      assert.deepEqual(errors, []);
      console.log("Pinyin and sound", width, "OK");
    }),
  );
} finally {
  await browser.close();
}
