// Screenshot helper for portfolio review. Requires `npm i -D playwright` once.
// Usage: node scripts/shots.mjs [baseUrl]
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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base + "/", { waitUntil: "networkidle" });

// Hero (header + hero top)
await page.locator("header").screenshot({ path: join(out, "hero-top.png") });
await page.locator("section").first().screenshot({ path: join(out, "hero.png") });

// Olive brand story section
await page.locator("section.bg-olive").screenshot({ path: join(out, "brand-story.png") });

// CTA section (last section)
await page.locator("main section").last().screenshot({ path: join(out, "cta.png") });

// Chat flow: open widget, ask for an order
await page.locator('button[aria-label="Buka asisten belanja"]').click();
const dialog = page.locator('[role="dialog"][aria-label*="Asisten"]');
await dialog.locator("input").fill("Saya mau pesan Payload Tee warna bone size M, 2 pcs");
await dialog.locator('button[type="submit"]').click();
await page.waitForTimeout(1500);
await dialog.screenshot({ path: join(out, "chat-order.png") });

await browser.close();
console.log("screenshots in", out);
