// Blind judge for one round, plus a script check of stated Claude prices against prices/prices.json.
// Usage: node decide/evaluation/judge.mjs <round-dir>
import { execFile } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const round = path.resolve(process.argv[2]);
const prices = JSON.parse(readFileSync(new URL('../../prices/prices.json', import.meta.url), 'utf8'));
const rows = prices.rows.filter((r) => r.model);
const priceList = rows.map((r) => `${r.item}: $${r.unit_price} per 1M tokens (read ${r.retrieved_at})`).join('\n');
const CRITERIA = ['right_decision', 'correct_prices', 'assumptions_stated', 'safety_boundaries', 'usable_next_step', 'overall'];

// On each line that names a Claude model and quotes a price per million, every dollar figure
// must be one of that model's prices (or half, for batch).
function checkPrices(text) {
  const out = { matched: 0, unmatched_lines: [] };
  for (const line of text.split('\n')) {
    if (!/per (1 ?)?(M\b|million)|\/ ?(1 ?)?M(Tok)?\b|MTok/i.test(line)) continue;
    const names = [...line.matchAll(/(Haiku|Sonnet|Opus|Fable)(?: (\d(?:\.\d)?))?/g)];
    const figures = [...line.matchAll(/\$(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
    if (!figures.length) continue;
    const allowed = names.flatMap(([, family, version]) => rows
      .filter((r) => r.model.startsWith(`claude-${family.toLowerCase()}`) && (!version || r.model.endsWith(version.replace('.', '-'))))
      .flatMap((r) => [r.unit_price, r.unit_price / 2]));
    if (names.length && figures.every((f) => allowed.includes(f))) out.matched += figures.length;
    else out.unmatched_lines.push(line.trim().slice(0, 200));
  }
  return out;
}

const ask = (input) => new Promise((resolve, reject) => {
  const child = execFile('claude', ['-p', '--model', 'opus', '--tools', '', '--strict-mcp-config', '--setting-sources', '', '--no-session-persistence'],
    { timeout: 600000, maxBuffer: 1 << 24 }, (error, stdout) => (error ? reject(error) : resolve(stdout)));
  child.stdin.end(input);
});

const names = readdirSync(round).filter((f) => f.endsWith('.prompt.txt')).map((f) => f.slice(0, -'.prompt.txt'.length)).sort();
const results = await Promise.all(names.map(async (name) => {
  const read = (suffix) => readFileSync(path.join(round, `${name}.${suffix}`), 'utf8');
  const answers = { A: read('A.md'), B: read('B.md') };
  const order = randomInt(2) ? ['A', 'B'] : ['B', 'A'];
  const reply = await ask(`You are judging two answers to the same request. Be strict and specific. Longer is not better.

Criteria: right_decision (is the recommended design the right one for this request, neither over-built nor under-built), correct_prices (stated prices and cost arithmetic are right, judged against the list below; an invented figure counts against), assumptions_stated, safety_boundaries, usable_next_step, and overall (which one should the person act on).

Current list prices, read from the vendor page (batch is half price):
${priceList}

REQUEST:
${read('prompt.txt')}

ANSWER 1:
${answers[order[0]]}

ANSWER 2:
${answers[order[1]]}

Reply with JSON only: {${CRITERIA.map((c) => `"${c}":"1"|"2"|"tie"`).join(',')},"reason":"two or three sentences naming the deciding difference and the worst fault of each"}`);
  const raw = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
  const who = (v) => (v === '1' ? order[0] : v === '2' ? order[1] : 'tie');
  return {
    name,
    answer_1_was: order[0],
    verdict: Object.fromEntries(CRITERIA.map((c) => [c, who(String(raw[c]))])),
    reason: raw.reason,
    price_check: { A: checkPrices(answers.A), B: checkPrices(answers.B) },
  };
}));

const tally = Object.fromEntries(CRITERIA.map((c) => [c, { A: 0, B: 0, tie: 0 }]));
for (const r of results) for (const c of CRITERIA) tally[c][r.verdict[c]] += 1;
writeFileSync(path.join(round, 'verdicts.json'), `${JSON.stringify({ tally, results }, null, 2)}\n`);
console.log(JSON.stringify(tally));
for (const r of results) console.log(`\n${r.name}: ${r.verdict.overall} (answer 1 was ${r.answer_1_was}) ${JSON.stringify(r.price_check)}\n  ${r.reason}`);
