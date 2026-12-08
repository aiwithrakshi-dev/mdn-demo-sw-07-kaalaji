/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const results = [];
const browser = await chromium.launch();

async function login(page, email, password = "Demo@12345") {
  const res = await page.request.post(BASE + "/api/trpc/auth.login", { data: { json: { email, password } } });
  if (!res.ok()) throw new Error("login failed " + email);
}
async function step(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log("PASS", name);
  } catch (e) {
    results.push({ name, ok: false, error: String(e).slice(0, 400) });
    console.log("FAIL", name, String(e).slice(0, 200));
  }
}
const pageErrors = [];
function watch(page) {
  page.on("pageerror", (e) => pageErrors.push(e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error") pageErrors.push(m.text().slice(0, 200)); });
}

// A. phone call end to end
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); watch(page);
  await step("phone simulator: start, answer, end call", async () => {
    await page.goto(BASE + "/phone/lakshmi", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Start the call" }).click();
    await page.getByRole("button", { name: "End call" }).waitFor({ timeout: 15000 });
    for (let i = 0; i < 5; i++) {
      const chip = page.locator("button.rounded-full.border").first();
      if (!(await chip.count())) break;
      await chip.click().catch(() => {});
      await page.waitForTimeout(1200);
    }
    await page.getByRole("button", { name: "End call" }).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_call.png", fullPage: true });
  });
  await ctx.close();
}

// B/C. family request + message
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  await login(page, "priya@raofamily.demo");
  await step("family: request a driver", async () => {
    await page.goto(BASE + "/app/needs", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Ask for help" }).first().click();
    await page.locator("#need-kind").selectOption("driver");
    await page.locator("#need-details").fill("Test request: driver to the clinic on Saturday at 9 am.");
    await page.getByRole("button", { name: "Send to my coordinator" }).click();
    await page.getByText("Test request: driver to the clinic").first().waitFor({ timeout: 10000 });
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_need.png", fullPage: true });
  });
  await step("family: send a message", async () => {
    await page.goto(BASE + "/app/messages", { waitUntil: "networkidle" });
    await page.locator("#msg").fill("Test message from the audit: I will call after lunch.");
    await page.getByRole("button", { name: "Send", exact: true }).click();
    await page.getByText("Test message from the audit").first().waitFor({ timeout: 10000 });
  });
  await ctx.close();
}

// D. coordinator acknowledge
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  await login(page, "coordinator@kaalaji.demo");
  await step("coordinator: acknowledge an open alert", async () => {
    await page.goto(BASE + "/console", { waitUntil: "networkidle" });
    const btn = page.getByRole("button", { name: "I'm on it" }).first();
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(1500); }
  });
  await step("coordinator: open call-now simulator", async () => {
    const res = await page.request.get(BASE + "/api/trpc/console.families?input=%7B%22json%22%3Anull%7D");
    const fam = (await res.json()).result.data.json[0];
    await page.goto(BASE + "/console/families/" + fam.id, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Call" }).first().click().catch(async () => {
      await page.getByRole("button", { name: "Call" }).first().click();
    });
    await page.waitForTimeout(1200);
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_callnow.png", fullPage: true });
  });
  await ctx.close();
}

// E. vendor accept
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage(); watch(page);
  await login(page, "vendor@hassannurses.demo");
  await step("vendor: accept a visit request", async () => {
    await page.goto(BASE + "/vendor", { waitUntil: "networkidle" });
    const accept = page.getByRole("button", { name: "Accept visit" }).first();
    if (!(await accept.count())) throw new Error("no pending request (already accepted?)");
    await accept.click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_vendor.png", fullPage: true });
  });
  await ctx.close();
}

// F. signup + add parent + reset password
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage(); watch(page);
  const email = `audit${Date.now()}@example.com`;
  await step("signup: create a family and add a parent", async () => {
    await page.goto(BASE + "/signup", { waitUntil: "networkidle" });
    await page.locator("#name").fill("Audit Tester");
    await page.locator("#email").fill(email);
    await page.locator("#family").fill("Audit family");
    await page.locator("#password").fill("AuditPass123!");
    await page.locator("#confirm").fill("AuditPass123!");
    await page.getByRole("button", { name: "Create my family account" }).click();
    await page.getByText("Add your parent to begin").waitFor({ timeout: 15000 });
    await page.goto(BASE + "/app/family", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Add a parent" }).click();
    await page.waitForTimeout(500);
    await page.locator("#p-pref").fill("Test Amma");
    await page.locator("#p-full").fill("Test Lakshmi");
    await page.locator("#p-age").fill("72");
    await page.locator("#p-area").fill("Hassan");
    await page.locator("#p-phone").fill("+91 90000 00001");
    await page.locator("#p-en").fill("Test neighbour");
    await page.getByRole("button", { name: "Add parent" }).click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_addparent.png", fullPage: true });
  });
  await step("forgot password: create link and reset", async () => {
    await page.goto(BASE + "/forgot-password", { waitUntil: "networkidle" });
    await page.locator("#email").fill(email);
    await page.getByRole("button", { name: "Create a reset link" }).click();
    await page.getByRole("link", { name: "Open the reset page" }).waitFor({ timeout: 10000 });
    await page.getByRole("link", { name: "Open the reset page" }).click();
    await page.waitForTimeout(800);
    const pw = page.locator("input[type=password]");
    await pw.nth(0).fill("NewAuditPass123!");
    if (await pw.count() > 1) await pw.nth(1).fill("NewAuditPass123!");
    await page.getByRole("button", { name: "Save the new password" }).click();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: "/home/ubuntu/kaalaji/audit/shots/flow_reset.png", fullPage: true });
  });
  await ctx.close();
}

await browser.close();
console.log(JSON.stringify({ results, pageErrors }, null, 2));
