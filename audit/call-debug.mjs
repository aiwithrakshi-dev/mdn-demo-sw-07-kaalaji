import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto("http://localhost:3000/phone/ramesh", { waitUntil: "networkidle" });
await p.getByRole("button", { name: "English" }).click();
await p.getByRole("button", { name: "Start the call" }).click();
await p.waitForTimeout(2000);
for (let i = 0; i < 9; i++) {
  const chips = p.locator("div.border-t button.rounded-full");
  const n = await chips.count();
  console.log(i, "chips:", n, n ? await chips.first().innerText() : "");
  if (!n) break;
  if (await chips.first().isDisabled()) break;
  await chips.first().click();
  await p.waitForTimeout(2000);
}
const t = await p.locator("body").innerText();
console.log(t.slice(t.indexOf("Call in progress")));
await b.close();
