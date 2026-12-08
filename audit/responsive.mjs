/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";

const BASE = "http://localhost:3000";
const widths = [320, 360, 390, 768, 1024, 1280, 1440];
const issues = [];
const browser = await chromium.launch();

async function login(ctx, email) {
  const res = await ctx.request.post(BASE + "/api/trpc/auth.login", { data: { json: { email, password: "Demo@12345" } } });
  if (!res.ok()) throw new Error("login " + email);
}
async function scan(page, name, width, theme) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 1) issues.push({ name, width, theme, kind: "overflow", detail: `${overflow}px` });
  const tiny = await page.evaluate(() => [...document.querySelectorAll("button, a")].filter((el) => {
    if (el.tagName === "A" && el.closest("p, li")) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && (r.width < 24 || r.height < 24);
  }).length);
  if (tiny > 0) issues.push({ name, width, theme, kind: "small-targets", detail: String(tiny) });
}

const roles = [
  ["priya@raofamily.demo", ["/app", "/app/alerts", "/app/checkins/1244", "/app/needs", "/app/reports/41", "/app/family"]],
  ["coordinator@kaalaji.demo", ["/console", "/console/families/19", "/console/vendors", "/console/bookings"]],
  ["vendor@hassannurses.demo", ["/vendor"]],
  ["admin@kaalaji.demo", ["/admin", "/admin/system"]],
];
for (const [email, paths] of roles) {
  for (const theme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 900 } });
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await login(ctx, email);
    const page = await ctx.newPage();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      for (const p of paths) {
        await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(450);
        await scan(page, email.split("@")[0] + p, width, theme);
      }
    }
    await ctx.close();
  }
}
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ viewport: { width: 320, height: 900 } });
  await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const page = await ctx.newPage();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const p of ["/", "/phone/lakshmi", "/signup"]) {
      await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(450);
      await scan(page, "public" + p, width, theme);
    }
  }
  await ctx.close();
}

const axePages = [
  ["priya@raofamily.demo", "/app"],
  ["priya@raofamily.demo", "/app/alerts"],
  ["coordinator@kaalaji.demo", "/console"],
  ["vendor@hassannurses.demo", "/vendor"],
  ["admin@kaalaji.demo", "/admin"],
];
const axe = [];
for (const [email, path] of axePages) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await login(ctx, email);
  const page = await ctx.newPage();
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  for (const v of res.violations.filter((v) => v.impact === "serious" || v.impact === "critical")) {
    axe.push({ path, id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes[0]?.html?.slice(0, 160) });
  }
  await ctx.close();
}
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
for (const path of ["/", "/phone/lakshmi"]) {
  await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(800);
  const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  for (const v of res.violations.filter((v) => v.impact === "serious" || v.impact === "critical")) {
    axe.push({ path, id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, sample: v.nodes[0]?.html?.slice(0, 160) });
  }
}
await ctx.close();

await browser.close();
fs.writeFileSync("/home/ubuntu/kaalaji/audit/responsive.json", JSON.stringify({ issues, axe }, null, 2));
console.log("layout issues:", issues.length);
for (const i of issues.slice(0, 30)) console.log(i.name, i.width, i.theme, i.kind, i.detail);
console.log("axe serious/critical:", axe.length);
for (const a of axe) console.log(a.path, a.id, a.impact, a.nodes, a.sample);
