/** The real firmware steps of the built page, in Chrome, on simulated units behind WebUSB. Needs ISLA's own file: KORDBOT_COMBO=path node tests/firmware.mjs */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { build, preview } from "vite";
const file = process.env.KORDBOT_COMBO; if (!file) { console.log("skipped: set KORDBOT_COMBO"); process.exit(0); }
const patch = JSON.parse(readFileSync("firmware/patch.json", "utf8")), maker = readFileSync(file).toString("base64");
const made = await build({ configFile: false, logLevel: "error", build: { write: false, minify: false, lib: { entry: "tests/fakeusb.ts", formats: ["iife"], name: "fake" } } });
const server = await preview({ preview: { port: 0 }, logLevel: "error" }), browser = await chromium.launch({ channel: "chrome", headless: true }), fails = [], url = `${server.resolvedUrls.local[0]}#firmware`;
const check = (ok, what) => { console.log(ok ? "ok  " : "FAIL", what); if (!ok) fails.push(what); };
const context = await browser.newContext({ acceptDownloads: true }), errors = [];
await context.addInitScript({ content: [made].flat()[0].output[0].code });
const open = async () => { const p = await context.newPage(); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text())); await p.goto(url); return p; };
const page = await open();
// the page's policy forbids what waitForFunction does
const until = async (p, fn, arg, ms = 60000) => { for (const end = Date.now() + ms; ; ) { if (await p.evaluate(fn, arg)) return true; if (Date.now() > end) return false; await p.waitForTimeout(30); } };
const has = async (sel, text, what, p = page) => { const ok = await until(p, ([s, x]) => document.querySelector(s)?.textContent.includes(x), [sel, text]); check(ok, ok ? what : `${what}: ${await p.locator(sel).allInnerTexts()}`); };
const shut = (id, p = page) => p.locator(id).isDisabled(), next = (p = page) => p.click("#next");
const chip = (n, p = page) => p.evaluate(async ([n, size]) => { const c = t.units[n].chip, h = async (d) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join(""); return { erased: c.erased.length, all: await h(c.flash), ours: await h(c.flash.slice(0, size)) }; }, [n, patch.result.size]);
const find = async (p = page) => { await p.click("#fw-find"); await until(p, () => !document.querySelector("#fw-reading") && document.querySelector("#fw-found, #fw-said")); };
const units = (p) => p.evaluate((b) => { t.add(b); t.add(b, 0x20000); }, maker);
const toFind = async (p = page) => { await next(p); await p.check("#risk"); await next(p); await p.check("#own"); await next(p); await p.setInputFiles("#maker", file); await has("#fw-said", "right file", "the maker's file is taken", p); await next(p); };
await units(page); await toFind();
await find(); await has("#fw-said", "No unit was chosen", "no unit in the list");
await page.evaluate(() => { t.now = 0; }); await find(); await has("#fw-found", "maker's firmware", "unit A is read"); check(await shut("#next"), "nothing can be written before the backup is saved");
await page.evaluate(() => { t.save = "cancel"; }); await page.click("#fw-save"); await page.waitForTimeout(100); check(await shut("#next"), "a cancelled save is no backup");
await page.evaluate(() => { t.save = "fail"; }); await page.click("#fw-save"); await has("#fw-said", "isn't whole", "a failed save is said, with what lies there"); check(await shut("#next"), "and is no backup");
await page.evaluate(() => { t.save = "ok"; }); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "unit A's backup is saved"); check((await page.locator("#fw-said").count()) === 0, "and the failed one isn't spoken of any more"); await page.evaluate(() => { t.save = "fail"; }); await page.click("#fw-save"); await has("#fw-said", "isn't whole", "saved again, over it, and it fails"); check(await shut("#next"), "then there is no backup"); await page.evaluate(() => { t.save = "ok"; }); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "until it is saved"); check(!(await shut("#next")), "now it goes on");
await page.evaluate(() => { t.now = 1; }); await find(); await has("#fw-found", "something else", "unit B, with other firmware, is read"); check(await shut("#next"), "unit A's backup doesn't count for unit B"); check((await chip(1)).erased === 0, "unit B is untouched");
await page.evaluate(() => { t.now = 0; }); await find(); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "back to unit A");
await page.click("#back"); await page.setInputFiles("#maker", { name: "x.bin", mimeType: "application/octet-stream", buffer: Buffer.alloc(9) }); await has("#fw-said", "isn't", "a wrong file is refused"); check(await shut("#next"), "and nothing goes on with it");
await page.setInputFiles("#maker", file); await has("#fw-said", "right file", "the right file again"); await next(); check(await shut("#next"), "the unit is asked for again"); await find(); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "and saved again"); await next();
await page.evaluate(() => { t.units[0].chip.left = 700; }); await page.click("#send"); await has("#fw-failed", "back to update mode", "the cable is pulled in the middle: it says what to do");
await page.reload(); await has("#hurt-here", "broke off", "a reload later the page still knows"); await page.click("#tab-start"); await has("#hurt", "Finish it", "on every tab"); await page.click("#mend"); check((await page.getAttribute("#tab-firmware", "aria-selected")) === "true" && (await page.locator("#way-on").isChecked()), "and leads to finishing it");
// the simulated chip is new after the reload: broken by hand, as it was left
await units(page); await page.evaluate(() => { t.now = 0; t.units[0].chip.flash.fill(0xff, 0x40000, 0x80000); }); await toFind(); await find(); await has("#fw-found", "something else", "a broken job is found"); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "saved"); await next();
await page.evaluate(() => { const c = t.units[0].chip, real = c.controlTransferIn.bind(c); c.controlTransferIn = async (...a) => { if (t.slow) await new Promise((r) => setTimeout(r, 4)); return real(...a); }; t.slow = true; });
await page.click("#send"); await until(page, () => /Writing: [3-9]\d%/.test(document.querySelector("#send-state")?.textContent)); check(await page.evaluate(() => { const e = new Event("beforeunload", { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; }), "closing the tab asks first while it writes");
const two = await open(); await has("#other-tab", "Leave it plugged in", "a second tab says that another writes", two); check((await two.locator(".steps").count()) === 0 && (await two.locator("#hurt, #hurt-here").count()) === 0, "and shows no steps, and nothing about a broken job"); await two.close();
await page.evaluate(() => { t.slow = false; }); await has("#send-state", "Written, read back", "written"); check((await chip(0)).ours === patch.result.sha256, "unit A holds our image, every byte"); await next(); check((await page.locator("#fw-answer").count()) === 0, "nothing is said to answer before anything was asked"); await page.click("#hdr-demo"); await page.click("#tab-firmware"); check((await page.locator("#fw-answer").count()) === 0, "nor when it is the demo unit that answers"); await page.click("#disconnect"); await page.click("#tab-start"); await page.waitForTimeout(100); check((await page.locator("#hurt").count()) === 0, "and nothing is remembered as broken"); await page.click("#tab-firmware");
// a second KordBot, by the same steps without choosing anew
await page.click(".steps > li:first-child .head"); await next(); await next(); check(await shut("#next"), "for a second unit the card is asked about again"); await page.check("#own"); await next(); await next(); check(await shut("#next"), "and it has to be found and saved: nothing is called written before");
await page.click(".steps > li:first-child .head"); await page.check("#way-off"); await next(); await page.check("#risk"); await next(); await page.check("#own"); await next(); await next();
await page.evaluate(() => { t.units[0].chip.flash[0xfa000] ^= 1; }); await find(); await has("#fw-found", "another version of disk0rd", "another version of ours is known as that"); await page.evaluate(() => { t.units[0].chip.flash[0xfa000] ^= 1; });
await find(); await has("#fw-found", `disk0rd v${patch.version >> 4}.${patch.version & 15}`, "it is known as ours"); await page.click("#fw-save"); await has("#fw-found", "backup is saved", "saved"); await next(); await page.click("#send"); await has("#send-state", "Written, read back", "and back");
const back = createHash("sha256").update(Buffer.concat([readFileSync(file), Buffer.alloc(1048576 - patch.maker.size, 0xff)])).digest("hex"); check((await chip(0)).all === back, "unit A is as it was, the whole flash"); check((await chip(1)).erased === 0, "unit B was never touched");
check(!errors.length, `no errors in the page ${errors.join(" | ")}`);
await browser.close(); await new Promise((r) => server.httpServer.close(r)); console.log(fails.length ? `${fails.length} FAILED` : "firmware: ok"); process.exit(fails.length ? 1 : 0);
