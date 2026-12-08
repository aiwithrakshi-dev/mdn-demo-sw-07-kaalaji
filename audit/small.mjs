import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
for (const path of ["/", "/signup"]) {
  await p.goto("http://localhost:3000" + path, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(700);
  console.log(path, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("button, a")].map(el => { const r = el.getBoundingClientRect(); return { tag: el.tagName, text: (el.textContent||"").trim().slice(0,30), w: Math.round(r.width), h: Math.round(r.height), cls: String(el.className).slice(0,50) }; }).filter(x => x.w > 0 && x.h > 0 && (x.w < 24 || x.h < 24)).slice(0, 20))));
}
await b.close();
