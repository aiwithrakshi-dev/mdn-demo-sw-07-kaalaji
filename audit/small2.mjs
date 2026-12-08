import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
for (const path of ["/", "/signup"]) {
  await p.goto("http://localhost:3000" + path, { waitUntil: "domcontentloaded" }); await p.waitForTimeout(700);
  console.log(path, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("button, a")].filter(el => !(el.tagName === "A" && el.closest("p, li"))).map(el => { const r = el.getBoundingClientRect(); return { text: (el.textContent||"").trim().slice(0,25), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.w > 0 && x.h > 0 && (x.w < 24 || x.h < 24)).slice(0, 20))));
}
await b.close();
