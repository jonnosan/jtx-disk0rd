/** Goes through the built page as a visitor would, in a real browser, on the demo unit. Usage: node tests/visit.mjs [folder for pictures]. Needs Google Chrome. */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { preview } from "vite";
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 0 }, logLevel: "error" }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome", headless: true }), errors = [], fails = [];
const check = (ok, what) => { console.log(ok ? "ok  " : "FAIL", what); if (!ok) fails.push(what); };
for (const [w, h] of [[1280, 768], [390, 780]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, acceptDownloads: true })).newPage();
  page.on("console", (c) => c.type() === "error" && errors.push(`${w}: ${c.text()}`)); page.on("pageerror", (e) => errors.push(`${w}: ${e.message}`));
  const shot = (n, full = false) => out && page.screenshot({ path: `${out}/${w}-${n}.png`, fullPage: full });
  const wide = async (n) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${w} ${n}: nothing sticks out sideways`);
  const waits = async (fn, what, ms = 30000) => { try { await page.waitForFunction(fn, null, { timeout: ms }); check(true, `${w} ${what}`); } catch { check(false, `${w} ${what}`); } };
  await page.goto(url); await shot("0-start"); await wide("start");
  await page.click("#demo"); await waits(() => document.querySelector("#version")?.textContent === "disk0rd v0.7", "the demo unit answers");
  await waits(() => document.querySelectorAll(".panel path").length > 5, "its screen is drawn"); await page.waitForTimeout(300); await shot("1-demo");
  const key = (name) => page.locator(`.panel [aria-label^="${name}"]`).first(), art = () => page.evaluate(() => [...document.querySelectorAll(".panel path")].map((p) => p.getAttribute("d")).join("").length);
  const before = await art(); await key("Plus arrow").click(); await page.waitForTimeout(400); check((await art()) !== before, `${w} the + arrow changes the screen`); await shot("2-bank2");
  const e5 = key("Knob E5"), b = await e5.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y - 40, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(500); await page.click("#tab-log"); check((await page.locator(".log").innerText()).includes("turn knob E5 by 1"), `${w} the log has the knob in words`); check(!(await page.locator(".log").innerText()).includes("unknown"), `${w} nothing unknown in the log`); await shot("3-log"); await wide("log");
  await page.click("#tab-banks"); const [file] = await Promise.all([page.waitForEvent("download"), page.click("#kbs")]); check(file.suggestedFilename() === "KNOBS.kbs", `${w} the KordBot file is saved`); await shot("4-banks", true); await wide("banks");
  await page.getByLabel("Bank 1 name").fill("X"); check(await page.locator("#kbs").isDisabled(), `${w} a bad name can't be saved`); await page.getByLabel("Bank 1 name").fill("MY BANK"); await page.click("#demo-banks"); await page.waitForTimeout(500); await shot("5-mybank");
  await page.click("#tab-sysex"); check((await page.locator(".view .pick select option:checked").first().innerText()) === "the MIDI sockets" && (await page.locator(".view .pick select").first().inputValue()) === "2", `${w} SysEx goes to the sockets first (2)`); await page.fill("#sx-name", "A.SYX"); await page.click("#sx-send"); await waits(() => document.querySelector(".notice")?.textContent.includes("no such file"), "SEND's answer in words"); await wide("sysex");
  await page.click("#tab-firmware"); await page.click("#fw-demo"); check(await page.locator("#fw-on").isDisabled(), `${w} nothing can be written before the backup`);
  await page.click("#fw-file"); check(await page.locator("#fw-find").isDisabled(), `${w} not before the risks are read`); await page.check("#risk"); await page.click("#fw-find");
  await waits(() => document.querySelector("#fw-found")?.textContent.includes("maker's firmware"), "the pretend unit is read"); await page.check("#fw-accident"); await page.click("#fw-on");
  await waits(() => document.querySelector("#fw-said.bad")?.textContent.includes("steps 5 and 6"), "a pulled cable is said, with what to do"); await shot("6-broken", true); await page.click("#fw-find"); await waits(() => document.querySelector("#fw-found")?.textContent.includes("something else"), "what is left is found"); await page.click("#fw-on"); await page.click("#tab-help"); await page.waitForTimeout(150); await page.click("#tab-firmware"); // another tab in the middle of a write
  await waits(() => document.querySelector("#fw-said.ok")?.textContent.includes("right"), "done again, it is finished"); await page.locator("#fw-connect").scrollIntoViewIfNeeded(); await page.click("#fw-connect"); await waits(() => scrollY < 5 && document.querySelector("#fw-answer")?.textContent.includes("Connected: disk0rd v0.7"), "connecting from step 7 is answered there, and shows the panel"); await page.click("#fw-find"); await waits(() => document.querySelector("#fw-found")?.textContent.includes("disk0rd"), "it holds disk0rd"); await page.click("#fw-off");
  await waits(() => document.querySelector("#fw-said.ok")?.textContent.includes("right"), "and back again"); await shot("7-firmware", true); await wide("firmware");
  await page.click("#tab-help"); await shot("8-help", true); await wide("help"); await page.click("#disconnect"); await waits(() => document.querySelector("#link")?.textContent === "Not connected", "disconnected");
}
check(!errors.length, `no errors in the console ${errors.slice(0, 5).join(" | ")}`);
await browser.close(); await new Promise((r) => server.httpServer.close(r)); console.log(fails.length ? `${fails.length} FAILED` : "visit: ok"); process.exit(fails.length ? 1 : 0);
