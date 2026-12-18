// Chat panel screenshots at 1440px and 600px widths.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const base = process.argv[2] || "http://localhost:3000";
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "shots");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "C:/Users/Handi/AppData/Local/ms-playwright/chromium-1259/chrome-win64/chrome.exe",
});

for (const [w, h, name] of [
  [1440, 900, "chat-1440"],
  [600, 844, "chat-600"],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.locator('button[aria-label="Buka asisten belanja"]').click();
  const dialog = page.locator('[role="dialog"][aria-label*="Asisten"]');
  await page.waitForTimeout(500);
  // send one message so panel shows conversation state
  await dialog.locator("input").fill("Halo, rekomendasi kaos lari?");
  await dialog.locator('button[type="submit"]').click();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, `${name}.png`) });
  // also capture just the panel element
  await dialog.screenshot({ path: join(out, `${name}-panel.png`) });
  await page.close();
}
await browser.close();
console.log("done");
