/** Makes public/preview.png, the picture shown with a link to the page, from the demo unit. Usage, after a build: node tests/preview.mjs. Needs Google Chrome. */
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({ preview: { port: 0 }, logLevel: "error" }), browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await page.goto(server.resolvedUrls.local[0]); await page.click("#demo");
await page.waitForFunction(() => document.querySelectorAll(".panel path").length > 5); await page.waitForTimeout(800);
const art = (await page.locator(".panel").first().screenshot()).toString("base64");
const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await card.setContent(`<style>body{margin:0;width:1200px;height:630px;background:#101216;color:#eceff2;font-family:Helvetica,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px}
h1{margin:0;font-size:60px}h1 b{color:#e2453c}p{margin:0;font-size:28px}img{max-width:1100px;max-height:400px;border-radius:12px}</style>
<h1><b>disk0rd</b> for the ISLA KordBot</h1><img src="data:image/png;base64,${art}"><p>About 50 bug fixes, a live panel, knob banks and SysEx files. Free and unofficial.</p>`);
await card.waitForTimeout(300); await card.screenshot({ path: "public/preview.png" }); await browser.close(); await server.close();
