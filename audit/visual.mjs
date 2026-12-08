/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

const BASE = "http://localhost:3000";
const DIR = "/home/ubuntu/kaalaji/audit/baselines";
const UPDATE = process.env.UPDATE_BASELINES === "1";
fs.mkdirSync(DIR, { recursive: true });

const pages = [
  ["landing", "/"],
  ["how-calls-work", "/how-calls-work"],
  ["safety", "/safety"],
  ["guides", "/guides"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
  ["sign-in", "/login"],
];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light", reducedMotion: "reduce" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });

const results = [];
for (const [name, route] of pages) {
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}" });
  await page.waitForTimeout(400);
  const shot = await page.screenshot({ fullPage: true });
  const basePath = path.join(DIR, name + ".png");
  if (!fs.existsSync(basePath) || UPDATE) {
    fs.writeFileSync(basePath, shot);
    results.push({ name, baseline: "written" });
    console.log("BASELINE", name);
    continue;
  }
  const a = PNG.sync.read(fs.readFileSync(basePath));
  const b = PNG.sync.read(shot);
  if (a.width !== b.width || a.height !== b.height) {
    results.push({ name, ok: false, reason: `size ${a.width}x${a.height} -> ${b.width}x${b.height}` });
    console.log("FAIL", name, "size changed");
    continue;
  }
  const diff = new PNG({ width: a.width, height: a.height });
  const pixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.12 });
  const ratio = pixels / (a.width * a.height);
  const ok = ratio < 0.002;
  results.push({ name, ok, ratio: Number(ratio.toFixed(5)), diffPixels: pixels });
  console.log(ok ? "PASS" : "FAIL", name, `${pixels} px (${(ratio * 100).toFixed(3)}%)`);
  if (!ok) fs.writeFileSync(path.join(DIR, name + ".diff.png"), PNG.sync.write(diff));
}

await browser.close();
fs.writeFileSync("/home/ubuntu/kaalaji/audit/visual-results.json", JSON.stringify({ results, errors }, null, 2));
if (errors.length) { console.log("console errors:", errors.slice(0, 3)); process.exit(1); }
if (results.some((r) => r.ok === false)) process.exit(1);
console.log("Visual regression passed on", pages.length, "screens.");
