#!/usr/bin/env node
// Usage: node decide/cli.mjs intake.json [--out dir] [--today YYYY-MM-DD]
// intake.json may be a bare intake or a case file with an "intake" field.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { decideFromRepo } from './load.mjs';
import { toHtml, toMarkdown } from './render.mjs';

const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  if (at < 0) return undefined;
  const [, value] = args.splice(at, 2);
  if (value === undefined) { console.error(`${name} needs a value`); process.exit(2); }
  return value;
};
const out = option('--out');
const today = option('--today');
if (args.length !== 1) { console.error('usage: node decide/cli.mjs intake.json [--out dir] [--today YYYY-MM-DD]'); process.exit(2); }

try {
  const file = JSON.parse(readFileSync(args[0], 'utf8'));
  const result = decideFromRepo(file.intake || file, today || file.today ? { today: today || file.today } : {});
  if (!out) process.stdout.write(toMarkdown(result));
  else {
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, 'brief.md'), toMarkdown(result));
    writeFileSync(path.join(out, 'brief.html'), toHtml(result));
    writeFileSync(path.join(out, 'brief.json'), `${JSON.stringify(result, null, 2)}\n`);
    console.log(`wrote brief.md, brief.html, brief.json to ${out}`);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
