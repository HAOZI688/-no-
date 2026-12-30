import { chromium } from "playwright-core";
const b = await chromium.launch({ channel: "chrome" });
try {
  const page = await b.newPage({ viewport: { width: 1360, height: 900 } });
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:4868");
  await page.waitForSelector("h1", { timeout: 4000 });
  async function capture(tab, name, fullPage = true) {
    await tab.evaluate(() => document.fonts.ready);
    await tab.waitForTimeout(350);
    await tab.screenshot({
      path: "verification/" + name + ".png",
      fullPage,
      animations: "disabled",
    });
  }
  await capture(page, "home", false);
  const mobile = await b.newPage({ viewport: { width: 390, height: 844 } });
  await mobile.goto(page.url());
  await mobile.waitForSelector("h1");
  await capture(mobile, "mob");
  await mobile.close();
  await page.locator(".example").nth(1).click();
  await page.locator(".generate").click();
  await page.waitForSelector(".stage", { timeout: 5000 });
  await capture(page, "job");
  await page.locator(".tabs button").nth(2).click();
  await capture(page, "demo");
} finally {
  await b.close();
}
