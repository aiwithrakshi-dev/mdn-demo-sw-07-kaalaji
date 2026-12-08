/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3000";
const OUT = "/home/ubuntu/kaalaji/audit/shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const errors = [];

async function login(page, email) {
  const res = await page.request.post(BASE + "/api/trpc/auth.login", { data: { json: { email, password: "Demo@12345" } } });
  if (!res.ok()) throw new Error("login failed " + email);
}

const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await desktop.newPage();
page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });

await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.screenshot({ path: OUT + "/01_landing_hero.png" });
await page.locator("#film").scrollIntoViewIfNeeded();
await page.waitForTimeout(600);
await page.screenshot({ path: OUT + "/02_landing_film.png" });

await page.goto(BASE + "/guides", { waitUntil: "networkidle" });
const chapters = await page.locator("a[href*='chapter=']").count();
if (chapters !== 6) throw new Error("expected 6 chapter links, got " + chapters);
await page.screenshot({ path: OUT + "/03_guides_chapters.png", fullPage: false });
await page.locator("a[href='/?chapter=3#film']").click();
await page.waitForTimeout(1200);
await page.locator("#film").scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
const shown = await page.locator("#film").innerText();
if (!/Chapter 3/.test(shown)) throw new Error("film did not open on chapter 3: " + shown.slice(0, 200));
await page.screenshot({ path: OUT + "/04_film_chapter3.png" });
console.log("PASS film chapter deep link");

await login(page, "priya@raofamily.demo");
await page.goto(BASE + "/app", { waitUntil: "networkidle" });
await page.screenshot({ path: OUT + "/05_family_today.png", fullPage: true });
await page.goto(BASE + "/app/alerts", { waitUntil: "networkidle" });
await page.screenshot({ path: OUT + "/06_family_alerts.png", fullPage: true });
await page.goto(BASE + "/app/reports/49", { waitUntil: "networkidle" });
await page.screenshot({ path: OUT + "/07_report.png", fullPage: true });
await page.pdf({ path: OUT + "/Kaalaji_weekly_report_sample.pdf", format: "A4", printBackground: true });
console.log("PASS report pdf");

const coord = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const cp = await coord.newPage();
await login(cp, "coordinator@kaalaji.demo");
await cp.goto(BASE + "/console", { waitUntil: "networkidle" });
await cp.screenshot({ path: OUT + "/08_console.png", fullPage: true });

const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mp = await mobile.newPage();
await mp.goto(BASE + "/phone/lakshmi", { waitUntil: "networkidle" });
await mp.screenshot({ path: OUT + "/09_phone_simulator.png", fullPage: true });
await mp.getByRole("button", { name: "Start the call" }).click();
await mp.waitForTimeout(5000);
await mp.screenshot({ path: OUT + "/10_phone_in_call.png" });

const audience = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const ap = await audience.newPage();
await ap.goto(BASE + "/", { waitUntil: "networkidle" });
await ap.screenshot({ path: OUT + "/11_landing_mobile.png", fullPage: false });

await browser.close();
console.log("errors:", errors.length, errors.slice(0, 5));
if (errors.length) process.exit(1);
