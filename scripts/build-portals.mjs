#!/usr/bin/env node
/**
 * Zero-dependency HTML portal inliner + validator.
 * Replaces /*__PORTAL_CORE_CSS__*\/ and /*__PORTAL_CORE_JS__*\/ markers in HTML files
 * so every portal works BOTH as a 1-file offline local HTML artifact AND on Cloudflare Workers.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2] || process.cwd();
const coreDir = path.resolve(root, "portals/shared");
const cssPath = path.join(coreDir, "portal-core.css");
const jsPath = path.join(coreDir, "portal-core.js");

if (!fs.existsSync(cssPath) || !fs.existsSync(jsPath)) {
  console.error("Missing portal-core.css or portal-core.js in", coreDir);
  process.exit(1);
}

const css = fs.readFileSync(cssPath, "utf8");
const js = fs.readFileSync(jsPath, "utf8");

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

const targets = process.argv.slice(3);
const files = targets.length ? targets.flatMap((t) => (fs.statSync(t).isDirectory() ? walk(t) : [t])) : walk(path.join(root, "portals"));

let updated = 0;
for (const file of files) {
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  if (html.includes("/*__PORTAL_CORE_CSS__*/")) {
    const cssBlock = () => `/*__PORTAL_CORE_CSS__*/\n${css}\n/*__END_PORTAL_CORE_CSS__*/`;
    if (html.includes("/*__END_PORTAL_CORE_CSS__*/")) {
      html = html.replace(/\/\*__PORTAL_CORE_CSS__\*\/[\s\S]*?\/\*__END_PORTAL_CORE_CSS__\*\//, cssBlock);
    } else {
      html = html.replace("/*__PORTAL_CORE_CSS__*/", cssBlock);
    }
  }
  if (html.includes("/*__PORTAL_CORE_JS__*/")) {
    const jsBlock = () => `/*__PORTAL_CORE_JS__*/\n${js}\n/*__END_PORTAL_CORE_JS__*/`;
    if (html.includes("/*__END_PORTAL_CORE_JS__*/")) {
      html = html.replace(/\/\*__PORTAL_CORE_JS__\*\/[\s\S]*?\/\*__END_PORTAL_CORE_JS__\*\//, jsBlock);
    } else {
      html = html.replace("/*__PORTAL_CORE_JS__*/", jsBlock);
    }
  }
  if (html !== before) {
    fs.writeFileSync(file, html, "utf8");
    updated++;
    console.log("Inlined:", file, `(${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
  }
}
console.log(`Done. Scanned ${files.length} HTML files, updated ${updated}.`);
