// Chat screenshots: desktop + mobile, through to order summary.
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

async function run(viewport, prefix) {
  const page = await browser.newPage({ viewport });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.locator('button[aria-label="Buka asisten belanja"]').click();
  const dialog = page.locator('[role="dialog"][aria-label*="Asisten"]');
  await page.waitForTimeout(400);
  await dialog.screenshot({ path: join(out, `${prefix}-chat-welcome.png`) });

  // size question -> recommendation
  await dialog.locator("input").fill(
    "Tinggi 170, berat 68 kg, suka longgar, Rootkit Hoodie ukuran apa?",
  );
  await dialog.locator('button[type="submit"]').click();
  await page.waitForTimeout(1200);

  // order -> summary + 4 channel buttons
  await dialog.locator("input").fill("Saya mau pesan Payload Tee warna bone size M, 2 pcs");
  await dialog.locator('button[type="submit"]').click();
  await page.waitForTimeout(1500);
  await dialog.screenshot({ path: join(out, `${prefix}-chat-order.png`) });
  await page.close();
}

await run({ width: 1440, height: 900 }, "desktop");
await run({ width: 390, height: 844 }, "mobile");
await browser.close();
console.log("done");
