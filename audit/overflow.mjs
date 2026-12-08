import { chromium } from "playwright";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 320, height: 800 } });
await p.goto("http://localhost:3000/", { waitUntil: "domcontentloaded" }); await p.waitForTimeout(800);
console.log(await p.evaluate(() => ({ iw: innerWidth, de: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, wide: [...document.querySelectorAll("*")].filter(e => e.scrollWidth > e.clientWidth + 2).map(e => ({ tag: e.tagName, cls: String(e.className).slice(0,60), sw: e.scrollWidth, cw: e.clientWidth, txt: (e.textContent||"").trim().slice(0,30) })).slice(0, 10) })));
await b.close();
