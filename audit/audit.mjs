/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from "playwright";
import fs from "node:fs";

const BASE = "http://localhost:3000";
const OUT = "/home/ubuntu/kaalaji/audit/shots";
fs.mkdirSync(OUT, { recursive: true });

const roles = {
  priya: ["/app", "/app/alerts", "/app/checkins", "/app/checkins/1244", "/app/medicines", "/app/needs", "/app/reports", "/app/reports/41", "/app/messages", "/app/family", "/app/settings", "/app/about"],
  coordinator: ["/console", "/console/families", "/console/families/19", "/console/seniors/21", "/console/calls", "/console/vendors", "/console/bookings", "/console/reports", "/console/activity", "/console/settings", "/console/design-system", "/console/about"],
  admin: ["/admin", "/admin/plans", "/admin/scripts", "/admin/coordinators", "/admin/watermark", "/admin/system"],
};

const browser = await chromium.launch();
const report = [];

async function session(email) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message.slice(0, 300)));
  const res = await page.request.post(BASE + "/api/trpc/auth.login", { data: { json: { email, password: "Demo@12345" } } });
  if (!res.ok()) throw new Error("login failed " + email + " " + (await res.text()));
  return { ctx, page, errors };
}

async function visit(page, path, name, errors, mobile = false) {
  errors.length = 0;
  await page.goto(BASE + path, { waitUntil: "networkidle" }).catch(() => {});
  await page.waitForTimeout(900);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  const text = await page.evaluate(() => document.body.innerText.slice(0, 220));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  report.push({ name, path, overflow, errors: [...errors], text: text.replace(/\s+/g, " ") });
}

// family
{
  const { ctx, page, errors } = await session("priya@raofamily.demo");
  for (const p of roles.priya) await visit(page, p, "family" + p.replace(/\//g, "_"), errors);
  // mobile key pages
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ["/app", "/app/checkins/1244", "/app/needs"]) await visit(page, p, "m_family" + p.replace(/\//g, "_"), errors, true);
  await ctx.close();
}
{
  const { ctx, page, errors } = await session("arjun@raofamily.demo");
  await visit(page, "/app", "member_app", errors);
  await visit(page, "/console", "member_console_guard", errors);
  await ctx.close();
}
{
  const { ctx, page, errors } = await session("coordinator@kaalaji.demo");
  for (const p of roles.coordinator) await visit(page, p, "console" + p.replace(/\//g, "_"), errors);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ["/console", "/console/families/19"]) await visit(page, p, "m_console" + p.replace(/\//g, "_"), errors, true);
  await ctx.close();
}
{
  const { ctx, page, errors } = await session("lead@kaalaji.demo");
  await visit(page, "/console", "lead_console", errors);
  await visit(page, "/console/settings", "lead_settings", errors);
  await ctx.close();
}
{
  const { ctx, page, errors } = await session("vendor@hassannurses.demo");
  await visit(page, "/vendor", "vendor", errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, "/vendor", "m_vendor", errors);
  await ctx.close();
}
{
  const { ctx, page, errors } = await session("admin@kaalaji.demo");
  for (const p of roles.admin) await visit(page, p, "admin" + p.replace(/\//g, "_"), errors);
  await ctx.close();
}
// public phone simulator + signup
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message.slice(0, 300)));
  for (const p of ["/phone/lakshmi", "/phone/ramesh", "/signup", "/forgot-password", "/nope"]) await visit(page, p, "m_public" + p.replace(/\//g, "_"), errors);
  await ctx.close();
}

await browser.close();
fs.writeFileSync("/home/ubuntu/kaalaji/audit/report.json", JSON.stringify(report, null, 2));
for (const r of report) console.log(`${r.name.padEnd(34)} overflow=${r.overflow} errors=${r.errors.length} ${r.errors[0] ?? ""}`);
