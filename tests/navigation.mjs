import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 810 } });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3679");
  await click("Bắt đầu học");
  await click("Xem nghĩa");
  await click("Đã nhớ");
  await click("Đóng");
  await page.locator(".resumeLesson").waitFor();
  await page.reload();
  await page.locator(".resumeLesson button").first().click();
  await page.getByText("Thẻ 2 / 6", { exact: false }).first().waitFor();
  for (let i = 1; i < 6; i++) {
    await click("Xem nghĩa");
    await click("Đã nhớ");
  }
  await click("Game với bộ này");
  assert.match(
    await page.locator(".legSource option:checked").innerText(),
    /Bài vừa học · 6/,
  );
  await click("Quay lại màn hình trước");
  await page.locator(".hero").waitFor();
  await page.keyboard.press("Control+k");
  await page.locator(".wayFind input").fill("chao hoi");
  await page.getByRole("option", { name: /Chào hỏi cơ bản/ }).click();
  await page
    .locator("dialog[open] .modeToggle")
    .getByText("Học 4 bước")
    .click();
  await click("Từ tiếp");
  await click("Đóng");
  await page.reload();
  await page.locator(".resumeLesson button").first().click();
  await page.locator(".asCard").getByText("2 / 6", { exact: false }).waitFor();
  await click("Đóng");
  await click("Kho học");
  await page.locator(".grid").waitFor();
  await page.locator(".studyNav").getByText("Từ vựng").click();
  await page.locator(".library").waitFor();
  await click("Quay lại màn hình trước");
  await page.locator(".grid").waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    375,
  );
  assert.deepEqual(errors, []);
  console.log(
    "B01.5 mobile navigation, search, active and flashcard resume, game handoff OK",
  );
} finally {
  await browser.close();
}
