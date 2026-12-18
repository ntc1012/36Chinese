import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const base = process.env.BASE_URL || "http://localhost:3699/";
try {
  await Promise.all(
    [1360, 375].map(async (width) => {
      const touch = width === 375;
      const page = await browser.newPage({
        viewport: { width, height: 940 },
        hasTouch: touch,
      });
      page.setDefaultTimeout(8000);
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const client = touch ? await page.context().newCDPSession(page) : null;
      const button = (name) =>
        page.getByRole("button", { name, exact: true }).first();
      const click = (name) => button(name).click();
      const shot = async (name) => {
        if (process.env.SNAP)
          await page.screenshot({
            path: process.env.SNAP + name + width + ".png",
          });
      };
      const stroke = async (char, n, reverse = false) => {
        const points = JSON.parse(
          readFileSync(
            "node_modules/hanzi-writer-data/" + char + ".json",
            "utf8",
          ),
        ).medians[n];
        if (reverse) points.reverse();
        const pad = page.locator(".brushPad svg").first();
        const box = await pad.boundingBox();
        const xy = points.map(([x, y]) => ({
          x: box.x + (box.width * (22 + (x * 316) / 1024)) / 360,
          y: box.y + (box.height * (22 + ((900 - y) * 316) / 1024)) / 360,
        }));
        const [first, ...rest] = xy;
        if (touch) {
          const event = (type, p) =>
            client.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: p ? [p] : [],
            });
          await event("touchStart", first);
          for (const point of rest) await event("touchMove", point);
          await event("touchEnd");
        } else {
          await page.mouse.move(first.x, first.y);
          await page.mouse.down();
          for (const point of rest)
            await page.mouse.move(point.x, point.y, { steps: 3 });
          await page.mouse.up();
        }
      };
      try {
        await page.goto(base, { waitUntil: "networkidle" });
        await click("Luyện tập");
        await click("Luyện viết");
        await button("Gợi ý nét 1").waitFor();
        await page.locator(".brushPad svg").first().waitFor();
        await page.evaluate(() => document.fonts.ready);
        await shot("start");
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await stroke("人", 0, true);
        await page.getByText("1 lần sai", { exact: true }).waitFor();
        await page.getByText("Nét 1 / 2", { exact: true }).waitFor();
        await stroke("人", 1);
        await page.getByText("2 lần sai", { exact: true }).waitFor();
        await stroke("人", 0);
        await page.getByText("Nét 2 / 2", { exact: true }).waitFor();
        await click("Xem thứ tự nét");
        await page.getByText("Đang xem mẫu").waitFor();
        await page.getByText("Nét 2 / 2", { exact: true }).waitFor();
        await click("Ẩn mẫu");
        await stroke("人", 1);
        await page.getByText("Đã hoàn thành").waitFor();
        await shot("done");
        await click("Viết lại");
        await click("Gợi ý nét 1");
        await page.getByLabel("Tìm chữ để viết").fill("好");
        await page.getByText("Nét 1 / 6").waitFor();
        await page.reload({ waitUntil: "networkidle" });
        await click("Luyện tập");
        await click("Luyện viết");
        await page.getByText("Thành tích tốt nhất · 2 lần sai").waitFor();
        await click("Tổng quan");
        await click("你好");
        await page
          .locator("dialog")
          .getByRole("button", { name: "Luyện viết" })
          .click();
        await page.getByText("Nét 1 / 7").waitFor();
        await click("Chữ sau");
        await page.getByText("Nét 1 / 6").waitFor();
        for (let i = 0; i < 6; i++) {
          await page.getByText("Nét " + (i + 1) + " / 6").waitFor();
          await stroke("好", i);
        }
        await page.getByText("Đã hoàn thành").waitFor();
        assert.deepEqual(errors, []);
        console.log(touch ? "Touch" : "Mouse", "OK", width);
      } catch (e) {
        await shot("failure");
        console.log(
          width,
          errors,
          await page
            .locator("main")
            .innerText()
            .then((t) => t.slice(0, 360))
            .catch(() => ""),
        );
        throw e;
      }
    }),
  );
} finally {
  await browser.close();
}
