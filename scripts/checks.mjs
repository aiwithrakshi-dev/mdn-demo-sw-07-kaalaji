/*! Kaalaji · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const mode = process.argv[2] ?? "credits";
const HEADER = "mydesignnexus";
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "dist", ".git", "audit", "public"].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx|mjs|css)$/.test(entry.name)) files.push(full);
  }
}
walk(path.join(root, "client/src"));
walk(path.join(root, "server"));
walk(path.join(root, "shared"));

const problems = [];
if (mode === "credits") {
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8");
    if (!src.includes(HEADER)) problems.push(`missing mydesignnexus header: ${path.relative(root, f)}`);
  }
  const pkg = fs.readFileSync(path.join(root, "package.json"), "utf8");
  for (const banned of ["supabase", "@stripe", "stripe", "@sentry", "posthog", "firebase", "@clerk"]) {
    if (pkg.toLowerCase().includes(banned)) problems.push(`banned dependency in package.json: ${banned}`);
  }
  const contact = fs.readFileSync(path.join(root, "client/src/components/kj.tsx"), "utf8");
  if (!contact.includes("+91 8861 241984") || !contact.includes("mydesignnexus.in")) problems.push("WhatsApp contact or credit link missing from the shared credit module");
} else if (mode === "design") {
  const bannedWords = [/coming soon/i, /lorem ipsum/i, /\bTODO\b/, /\bFIXME\b/, /placeholder page/i];
  for (const f of files.filter((f) => f.includes(`${path.sep}client${path.sep}src`))) {
    const src = fs.readFileSync(f, "utf8");
    for (const re of bannedWords) if (re.test(src)) problems.push(`forbidden copy ${re} in ${path.relative(root, f)}`);
    if (/text-(red|blue|green|yellow|purple|pink|gray|slate|zinc)-\d{2,3}/.test(src)) problems.push(`raw palette colour in ${path.relative(root, f)} — use a token`);
  }
  for (const token of ["--color-bg", "--color-ink", "--color-primary", "--color-urgent", "--color-watch"]) {
    if (!fs.readFileSync(path.join(root, "client/src/index.css"), "utf8").includes(token)) problems.push(`missing design token ${token}`);
  }
}

if (problems.length) {
  console.error(`check:${mode} failed with ${problems.length} problem(s):`);
  for (const p of problems) console.error(" -", p);
  process.exit(1);
}
console.log(`check:${mode} passed — ${files.length} source files checked.`);
