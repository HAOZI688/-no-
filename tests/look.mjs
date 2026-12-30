import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({ viewport: { width: 1360, height: 900 } });
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:4868");
  await page.waitForSelector("h1", { timeout: 4000 });
  await page.screenshot({ path: "verification/home.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "verification/mob.png", fullPage: true });
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.locator(".example").nth(1).click();
  await page.locator(".generate").click();
  await page.waitForSelector(".stage", { timeout: 5000 });
  await page.screenshot({ path: "verification/job.png" });
  await page.locator(".tabs button").nth(2).click();
  await page.screenshot({ path: "verification/demo.png", fullPage: true });
} finally {
  await b.close();
}
