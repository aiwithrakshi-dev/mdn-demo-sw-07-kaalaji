/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import fs from "node:fs";

const BASE = "http://localhost:3000";
let cookie = "";

async function trpc(proc, input, useCookie = false, get = false) {
  const qs = get ? `?input=${encodeURIComponent(JSON.stringify({ json: input }))}` : "";
  const res = await fetch(`${BASE}/api/trpc/${proc}${qs}`, {
    method: get ? "GET" : "POST",
    headers: { "content-type": "application/json", ...(useCookie && cookie ? { cookie } : {}) },
    ...(get ? {} : { body: JSON.stringify({ json: input }) }),
  });
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { throw new Error(`${proc} non-JSON ${res.status}: ${text.slice(0, 200)}`); }
  if (!res.ok || body.error) throw new Error(`${proc} ${res.status}: ${JSON.stringify(body).slice(0, 300)}`);
  return body.result?.data?.json ?? body.result?.data;
}

async function login(email) {
  const res = await fetch(`${BASE}/api/trpc/auth.login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ json: { email, password: "Demo@12345" } }),
  });
  if (!res.ok) throw new Error("login failed " + email);
  cookie = (res.headers.get("set-cookie") || "").split(";")[0];
}

const results = [];
async function walk(name, slug, language, mode) {
  const start = await trpc("simulator.start", { slug, language });
  let prompt = start;
  const seen = [prompt.step];
  let n = 0;
  while (!prompt.done && n++ < 16) {
    const fixture = (prompt.fixtures ?? []).find((f) => f.step === prompt.step);
    const text = fixture?.text ?? (language === "kn" ? "ಚೆನ್ನಾಗಿದ್ದೇನೆ" : language === "hi" ? "मैं ठीक हूँ" : "I'm fine");
    prompt = mode === "keypad"
      ? await trpc("simulator.keypad", { callId: prompt.callId, key: "1" })
      : await trpc("simulator.reply", { callId: prompt.callId, text, language });
    if (!seen.includes(prompt.step)) seen.push(prompt.step);
  }
  if (!prompt.done) throw new Error(`${name}: call did not finish (steps ${seen.join(",")})`);
  results.push({ name, ok: true, outcome: prompt.outcome, steps: seen.length });
  console.log("PASS", name, prompt.outcome, "steps:", seen.join(" > "));
  return prompt;
}

await login("priya@raofamily.demo");
const ctx = await trpc("family.context", null, true, true);
const seniorBySlug = Object.fromEntries(ctx.seniors.map((s) => [s.slug, s]));

for (const [name, slug, language, mode] of [
  ["Kannada full check-in", "lakshmi", "kn", "reply"],
  ["Hindi full check-in", "ramesh", "hi", "reply"],
  ["English keypad-only check-in", "lakshmi", "en", "keypad"],
]) {
  await walk(name, slug, language, mode);
  const senior = seniorBySlug[slug] ?? Object.values(seniorBySlug).find((s) => s.slug.startsWith(slug));
  const list = await trpc("family.checkins", { seniorId: senior.id }, true, true);
  const latest = list.items[0];
  if (!latest) throw new Error(name + ": no check-in written");
  console.log("   stored:", latest.day, latest.language, latest.mood, "| words:", (latest.moodReasonWords ?? "").slice(0, 60));
}

fs.writeFileSync("/home/ubuntu/kaalaji/audit/language-flows.json", JSON.stringify(results, null, 2));
console.log("All language flows passed.");
