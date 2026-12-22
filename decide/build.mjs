#!/usr/bin/env node
// Builds workbench.html: one offline file with the engine and its data inlined.
// Usage: node decide/build.mjs          write decide/workbench.html
//        node decide/build.mjs --check  fail if the committed file is out of date

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { data } from './load.mjs';
import { BRIEF_CSS } from './render.mjs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
// Order matters: each module uses names from the ones before it.
const MODULES = ['validate.mjs', 'economics.mjs', 'engine.mjs', 'render.mjs'];

export function build() {
  const source = MODULES.map((file) => read(`./${file}`)
    .replace(/^import .*$/gm, '')
    .replace(/^export (?=(async )?(function|const|let|class) )/gm, '')).join('\n');
  const payload = JSON.stringify(data()).replace(/</g, '\\u003c');
  const app = read('./workbench.app.js');
  return read('./workbench.template.html')
    .replace('/*BRIEF_CSS*/', () => BRIEF_CSS)
    .replace('/*SCRIPT*/', () => `const DATA = ${payload};\n${source}\n${app}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const target = new URL('./workbench.html', import.meta.url);
  const html = build();
  if (process.argv.includes('--check')) {
    let current = '';
    try { current = readFileSync(target, 'utf8'); } catch { /* reported below */ }
    if (current !== html) { console.error('decide/workbench.html is out of date: run node decide/build.mjs'); process.exit(1); }
    console.log('decide/workbench.html is up to date');
  } else {
    writeFileSync(target, html);
    console.log(`wrote decide/workbench.html (${html.length} bytes)`);
  }
}
