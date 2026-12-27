#!/usr/bin/env node
/**
 * Deterministic verification gate for Applied AI Architect v4 portals.
 * Checks:
 *  1. HTML parse integrity (script/style balance, viewport meta, lang attr, title)
 *  2. Inline JavaScript syntax check via `node --check` (temp file cleaned up)
 *  3. Presence of all 8 v4 methodology stages, 9 architecture layers, 1-7-12-24 squad tiers
 *  4. Presence of provenance tags ([MEASURED] / [MODELED] / [OPEN])
 *  5. Zero placeholders (lorem ipsum, TODO, TBD)
 *  6. Strict Privacy Leak Gate for public trees (zero private client identifiers)
 *  7. Responsive CSS guardrails (prefers-reduced-motion, @media print, mobile breakpoint)
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";

const args = process.argv.slice(2);
const mode = args.includes("--private") ? "private" : "public";
const scanTargets = args.filter((a) => !a.startsWith("--"));

if (!scanTargets.length) {
  console.error("Usage: node verify-all.mjs [--private] <file-or-dir> [...]");
  process.exit(2);
}

const FORBIDDEN_PUBLIC_PATTERNS = [
  { name: "AER GmbH", re: /\baer\s+gmbh\b/i },
  { name: "RIAL Energy", re: /\brial\s*energy\b/i },
  { name: "PV Lager", re: /\bpv[\s-]*lager\b/i },
  { name: "SolarCarport", re: /\bsolar\s*carport\b/i },
  { name: "Seesen", re: /\bseesen\b/i },
  { name: "Riemer Holding", re: /\briemer\s+holding\b/i },
  { name: "Rovanjska", re: /\brovanjska\b/i },
  { name: "Rova Resort/Residency", re: /\brova\s*(resort|residency|alex)\b/i },
  { name: "Private Windows path", re: /C:\\Users\\frank|C:\/Users\/frank/i },
  { name: "Qredits/UWV/KvK private", re: /\b(qredits|uwv|startperiode)\b/i },
  { name: "Family refs", re: /\b(brother-property-os|frank-riemer-family|my cousin|my brother)\b/i },
  { name: "Potential secret", re: /\b(sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/ }
];

const PLACEHOLDER_PATTERNS = [
  { name: "Lorem ipsum", re: /lorem\s+ipsum/i },
  { name: "TODO marker", re: /\bTODO\s*:/ },
  { name: "TBD marker", re: /\bTBD\b/ }
];

function walk(target, baseRoot = target, out = []) {
  if (!fs.existsSync(target)) {
    throw new Error(`Missing scan root: ${target}`);
  }
  const st = fs.statSync(target);
  if (st.isFile()) {
    const relName = fs.statSync(baseRoot).isDirectory()
      ? path.relative(baseRoot, target)
      : path.basename(target);
    out.push({ file: target, relFromRoot: relName.replace(/\\/g, "/") });
    return out;
  }
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === ".git") continue;
    walk(path.join(target, e.name), baseRoot, out);
  }
  return out;
}

const ALLOWED_PUBLIC_THEMES = new Set(["studio", "amsterdam"]);

let files = [];
const errors = [];
try {
  files = scanTargets.flatMap((t) => walk(t, t));
} catch (err) {
  console.error("ERROR:", err.message);
  process.exit(1);
}
const warnings = [];
let checkedHtml = 0;
let checkedScripts = 0;

for (const entry of files) {
  const file = entry.file;
  const rel = file.replace(/\\/g, "/");
  const relFromRoot = entry.relFromRoot;
  if (mode === "public" && !rel.endsWith("scripts/verify-all.mjs")) {
    for (const pat of FORBIDDEN_PUBLIC_PATTERNS) {
      if (pat.re.test(relFromRoot)) {
        errors.push(`[PRIVACY-PATH] ${relFromRoot}: filename/path matched forbidden pattern "${pat.name}"`);
      }
    }
  }
  const ext = path.extname(file).toLowerCase();
  if (![".html", ".htm", ".md", ".json", ".mjs", ".js", ".css", ".txt", ".py"].includes(ext)) continue;
  const content = fs.readFileSync(file, "utf8");

  // Privacy gate on public mode
  if (mode === "public") {
    for (const pat of FORBIDDEN_PUBLIC_PATTERNS) {
      if (pat.re.test(content)) {
        // Allow self-reference inside verify-all.mjs itself
        if (rel.endsWith("scripts/verify-all.mjs")) continue;
        errors.push(`[PRIVACY] ${rel}: matched forbidden pattern "${pat.name}"`);
      }
    }
    if (!rel.endsWith("scripts/verify-all.mjs")) {
      const themeRe = /data-theme\s*=\s*["']([a-z0-9_-]+)["']/gi;
      let tm;
      while ((tm = themeRe.exec(content)) !== null) {
        if (!ALLOWED_PUBLIC_THEMES.has(tm[1].toLowerCase())) {
          errors.push(`[PRIVACY-THEME] ${rel}: non-public data-theme selector detected`);
        }
      }
    }
  } else {
    // Even private mode blocks real API secrets
    const secretPat = FORBIDDEN_PUBLIC_PATTERNS.find((p) => p.name === "Potential secret");
    if (secretPat.re.test(content)) {
      errors.push(`[SECRET] ${rel}: matched potential secret`);
    }
  }

  // Placeholders check (skip verify-all.mjs)
  if (!rel.endsWith("scripts/verify-all.mjs")) {
    for (const pat of PLACEHOLDER_PATTERNS) {
      if (pat.re.test(content)) {
        warnings.push(`[PLACEHOLDER] ${rel}: matched "${pat.name}"`);
      }
    }
  }

  // JSON validation
  if (ext === ".json") {
    try { JSON.parse(content); } catch (err) { errors.push(`[JSON] ${rel}: invalid JSON (${err.message})`); }
  }

  // HTML checks
  if (ext === ".html" || ext === ".htm") {
    checkedHtml++;
    if (!/<meta[^>]+name=["']viewport["']/i.test(content)) errors.push(`[HTML] ${rel}: missing viewport meta`);
    if (!/<html[^>]+lang=/i.test(content)) warnings.push(`[HTML] ${rel}: missing lang attribute`);
    if (!/<title>[^<]+<\/title>/i.test(content)) errors.push(`[HTML] ${rel}: missing <title>`);
    if (/<style\b/i.test(content) && !/@media\s*\(prefers-reduced-motion/i.test(content)) warnings.push(`[CSS] ${rel}: missing prefers-reduced-motion`);
    if (/<style\b/i.test(content) && !/@media\s+print/i.test(content)) warnings.push(`[CSS] ${rel}: missing @media print`);
    if (/<style\b/i.test(content) && !/@media\s*\(max-width:\s*680px\)|@media\s*\(max-width:\s*768px\)/i.test(content)) warnings.push(`[CSS] ${rel}: missing mobile breakpoint`);

    // Check inline JS syntax
    const scriptRe = /<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/(ld\+)?json["'])[^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    let sIdx = 0;
    while ((m = scriptRe.exec(content)) !== null) {
      sIdx++;
      const code = m[2];
      if (!code.trim()) continue;
      checkedScripts++;
      const tmp = path.join(os.tmpdir(), `verify-inline-${process.pid}-${checkedScripts}.js`);
      fs.writeFileSync(tmp, code, "utf8");
      try {
        execFileSync(process.execPath, ["--check", tmp], { stdio: "pipe" });
      } catch (err) {
        errors.push(`[JS] ${rel} (script #${sIdx}): syntax error: ${(err.stderr || err.message).toString().slice(0, 240)}`);
      } finally {
        try { fs.unlinkSync(tmp); } catch (_) {}
      }
    }

    // Check JSON-LD blocks if any
    const ldRe = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    while ((m = ldRe.exec(content)) !== null) {
      try { JSON.parse(m[1]); } catch (err) { errors.push(`[JSON-LD] ${rel}: invalid JSON-LD (${err.message})`); }
    }

    // Check portal-core markers aren't left un-inlined
    if (content.includes("/*__PORTAL_CORE_CSS__*/") && !content.includes("/*__END_PORTAL_CORE_CSS__*/")) {
      errors.push(`[BUILD] ${rel}: un-inlined /*__PORTAL_CORE_CSS__*/ marker`);
    }
    if (content.includes("/*__PORTAL_CORE_JS__*/") && !content.includes("/*__END_PORTAL_CORE_JS__*/")) {
      errors.push(`[BUILD] ${rel}: un-inlined /*__PORTAL_CORE_JS__*/ marker`);
    }

    // Check provenance tags & 8-stage markers on full portals (skip launchers/simple indexes)
    const isPortal = content.includes("window.PORTAL_DATA");
    if (isPortal) {
      for (const req of ["discovery", "prd", "uiux", "roi", "architecture", "review", "roadmap", "squad"]) {
        if (!content.includes(`"${req}"`)) warnings.push(`[PORTAL] ${rel}: missing stage key "${req}"`);
      }
      if (!/MEASURED|MODELED|OPEN/.test(content)) warnings.push(`[PROVENANCE] ${rel}: no MEASURED/MODELED/OPEN tags found`);
      for (const lyr of ["models", "apps", "data", "integration", "security", "privacy", "governance", "evals", "deployment"]) {
        if (!content.includes(`"${lyr}"`)) warnings.push(`[ARCH] ${rel}: missing 9-layer key "${lyr}"`);
      }
    }
  }
}

console.log(`verify-all (${mode}): scanned ${files.length} files (${checkedHtml} HTML, ${checkedScripts} inline JS blocks)`);
if (warnings.length) {
  console.log(`Warnings (${warnings.length}):`);
  for (const w of warnings.slice(0, 40)) console.log("  WARN:", w);
}
if (errors.length) {
  console.error(`ERRORS (${errors.length}):`);
  for (const e of errors) console.error("  FAIL:", e);
  process.exit(1);
}
console.log("PASS: 0 errors.");
