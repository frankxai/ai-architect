import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decide, variedInputs, readInput, withInput, DECISIONS, TITLES } from './engine.mjs';
import { costFor, MODELS } from './economics.mjs';
import * as validation from './validate.mjs';
import { toHtml, toMarkdown } from './render.mjs';
import { data } from './load.mjs';
import { build } from './build.mjs';

const { validateIntake } = validation;
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const TODAY = '2026-12-22';
const files = data();
const cases = readdirSync(path.join(here, 'cases')).filter((f) => f.endsWith('.json'))
  .map((f) => ({ name: f.slice(0, -5), ...JSON.parse(readFileSync(path.join(here, 'cases', f), 'utf8')) }));
const byName = (name) => cases.find((c) => c.name === name);
const run = (intake, options = {}) => decide(intake, { ...files, today: TODAY, ...options });
const evidenceIds = new Set(files.evidence.evidence.map((e) => e.id));
const base = byName('02-faq-40-pages').intake;

// A repeatable spread of intakes, so properties are checked beyond the written cases.
function samples(count) {
  let seed = 7;
  const next = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const inputs = variedInputs(files.schema);
  return Array.from({ length: count }, () => inputs.reduce((i, input) => (next(3) === 0 ? i : withInput(i, input.name, input.values[next(input.values.length)])), base));
}

test('validator accepts every case and rejects bad intakes', () => {
  for (const c of cases) assert.deepEqual(validateIntake(files.schema, c.intake), [], c.name);
  const bad = [
    [{ ...base, side_effects: 'maybe' }, /side_effects/],
    [{ ...base, runs_per_month: -1 }, /runs_per_month/],
    [{ ...base, runs_per_month: 1.5 }, /runs_per_month/],
    [{ ...base, parallel_subtasks: Number.NaN }, /parallel_subtasks/],
    [{ ...base, acceptance_rate: 0 }, /acceptance_rate/],
    [{ ...base, surprise: 1 }, /surprise/],
    [{ ...base, harm: { severity: 'low' } }, /harm\.who/],
    [Object.fromEntries(Object.entries(base).filter(([k]) => k !== 'latency')), /latency/],
    [null, /expected object/],
  ];
  for (const [intake, message] of bad) {
    assert.match(validateIntake(files.schema, intake).join('; '), message);
    assert.throws(() => run(intake), /invalid intake/);
  }
});

test('there are at least 12 cases, each with a plain-English prompt and cited expectations', () => {
  assert.ok(cases.length >= 12, `${cases.length} cases`);
  for (const c of cases) {
    assert.ok(existsSync(path.join(here, 'cases', `${c.name}.md`)), c.name);
    assert.ok(c.why.length > 0, c.name);
    for (const w of c.why) assert.ok(evidenceIds.has(w.evidenceId), `${c.name}: ${w.evidenceId}`);
  }
});

for (const c of cases) {
  test(`case ${c.name}`, () => {
    const r = run(c.intake, c.today ? { today: c.today } : {});
    const d = r.decisions;
    const e = c.expected;
    const starts = (actual, wanted) => assert.ok(actual.startsWith(wanted), `"${actual}" does not start with "${wanted}"`);
    const checks = {
      shape: (v) => assert.equal(d.agent_team.shape, v),
      model: (v) => assert.equal(d.model_harness.model, v),
      harness: (v) => starts(d.model_harness.harness, v),
      route: (v) => assert.equal(d.model_harness.route, v),
      context: (v) => starts(d.context_memory.choice, v),
      tools: (v) => starts(d.skills_mcp.choice, v),
      evaluation: (v) => starts(d.evaluation.choice, v),
      economics: (v) => assert.equal(d.economics.choice, v),
      gates: (v) => assert.equal(r.human_gates.length > 0, v.includes('human approval')),
      batch: (v) => assert.equal(d.deployment.choice.startsWith('batch'), v),
      contradictions_at_least: (v) => assert.ok(r.contradictions.length >= v, `${r.contradictions.length} contradictions`),
      stale: (v) => assert.equal(r.evidence.every((x) => x.stale), v),
      all_confidence: (v) => assert.deepEqual([...new Set(DECISIONS.map((id) => d[id].confidence.level))], [v]),
    };
    for (const [key, wanted] of Object.entries(e)) {
      assert.ok(checks[key], `no check for expectation "${key}"`);
      checks[key](wanted);
    }
  });
}

test('evidence: at least 12 entries, complete, and every one is used by a rule', () => {
  const rows = files.evidence.evidence;
  assert.ok(rows.length >= 12);
  assert.equal(evidenceIds.size, rows.length, 'duplicate id');
  const rules = ['engine.mjs', 'economics.mjs'].map((f) => readFileSync(path.join(here, f), 'utf8')).join('\n');
  for (const e of rows) {
    for (const key of ['claim', 'quote', 'source_url', 'retrieved_at', 'review_by']) assert.ok(e[key], `${e.id}.${key}`);
    assert.match(e.source_url, /^https:\/\//);
    assert.ok(e.review_by > e.retrieved_at, e.id);
    assert.ok(new RegExp(`\\b${e.id}\\b`).test(rules), `${e.id} is not used by a rule`);
  }
});

test('no decision without evidence, and every cited id resolves', () => {
  for (const intake of [...cases.map((c) => c.intake), ...samples(300)]) {
    const r = run(intake, { flips: false });
    const listed = new Set(r.evidence.map((e) => e.id));
    for (const id of DECISIONS) {
      const d = r.decisions[id];
      assert.ok(d.because.length > 0, `${id} has no reason`);
      for (const b of d.because) assert.ok(evidenceIds.has(b.evidenceId) && listed.has(b.evidenceId), `${id}: ${b.evidenceId}`);
    }
  }
});

test('an irreversible side effect always forces a human gate', () => {
  for (const intake of samples(300)) {
    const r = run({ ...intake, side_effects: 'irreversible' }, { flips: false });
    assert.ok(r.human_gates.some((g) => g.input === 'what it changes or sends: changes that cannot be undone'));
    assert.match(r.decisions.agent_team.choice, /human approval/);
  }
});

test('raising harm never removes a gate or a checker', () => {
  const levels = ['none', 'low', 'moderate', 'severe'];
  for (const intake of [...cases.map((c) => c.intake), ...samples(300)]) {
    let gates = [];
    let checked = false;
    for (const level of levels) {
      const r = run(withInput(intake, 'harm.severity', level), { flips: false });
      const now = r.human_gates.map((g) => g.input);
      for (const g of gates) assert.ok(now.includes(g), `gate "${g}" disappeared at ${level}`);
      const hasChecker = /checks it|a check of/.test(r.decisions.agent_team.choice);
      assert.ok(!checked || hasChecker, `checker disappeared at ${level}`);
      gates = now;
      checked = hasChecker;
    }
  }
});

test('every flip is reproducible and integer thresholds are exact', () => {
  let count = 0;
  for (const c of cases) {
    const options = c.today ? { today: c.today } : {};
    const r = run(c.intake, options);
    const integer = new Set(variedInputs(files.schema).filter((i) => i.integer).map((i) => i.name));
    for (const id of DECISIONS) {
      for (const flip of r.decisions[id].flips) {
        count += 1;
        assert.equal(readInput(r.intake, flip.input) ?? null, flip.from);
        const at = (value) => run(withInput(c.intake, flip.input, value), { ...options, flips: false }).decisions[id].choice;
        assert.equal(at(flip.to), flip.newChoice, `${c.name} ${id} ${flip.input}`);
        assert.notEqual(flip.newChoice, r.decisions[id].choice);
        if (integer.has(flip.input) && flip.from !== null) {
          assert.notEqual(at(flip.to + (flip.to > flip.from ? -1 : 1)), flip.newChoice, `${c.name} ${id} ${flip.input}: not the nearest value`);
        }
      }
    }
  }
  assert.ok(count > 100, `only ${count} flips`);
});

test('inputs reported as changing nothing really change no choice', () => {
  const r = run(base);
  const choices = DECISIONS.map((id) => r.decisions[id].choice);
  assert.ok(r.inputs_that_changed_nothing.length > 0);
  for (const input of variedInputs(files.schema).filter((i) => r.inputs_that_changed_nothing.includes(i.name))) {
    for (const value of input.values) {
      const other = run(withInput(base, input.name, value), { flips: false });
      assert.deepEqual(DECISIONS.map((id) => other.decisions[id].choice), choices, `${input.name} = ${value}`);
    }
  }
});

test('unknown never becomes a number', () => {
  const full = byName('04-research-independent-subtasks').intake;
  assert.equal(run(full, { flips: false }).decisions.economics.cost.status, 'priced');
  for (const field of ['runs_per_month', 'input_tokens_per_run', 'output_tokens_per_run']) {
    const e = run({ ...full, [field]: null }, { flips: false }).decisions.economics;
    assert.equal(e.choice, 'unknown');
    for (const c of e.candidates) assert.equal(c.monthly_usd, undefined);
    assert.equal(e.per_accepted.status, 'unknown');
    assert.equal(e.per_accepted.usd, undefined);
    assert.match(e.formula, /runs per month/);
    assert.ok(e.measure.length > 0);
  }
  for (const field of ['acceptance_rate', 'review_minutes_per_run', 'review_cost_per_hour_usd']) {
    const e = run({ ...full, [field]: null }, { flips: false }).decisions.economics;
    assert.equal(e.per_accepted.usd, undefined);
    assert.ok(e.per_accepted.missing.includes(field));
    assert.equal(e.choice, 'priced, value not testable yet');
  }
});

test('economics arithmetic matches hand calculation', () => {
  const cost = run(byName('04-research-independent-subtasks').intake, { flips: false }).decisions.economics;
  // 200 runs x 15 x (20,000 x $4 + 3,000 x $20) / 1e6 = $420
  assert.deepEqual(cost.cost.monthly_usd, { low: 420, base: 420, high: 600, recommended: 420 });
  assert.equal(cost.per_accepted.usd, 10.1429); // ($2.10 + $5.00) / 0.7
  assert.equal(cost.per_accepted.monthly_net_usd, 5580); // 200 x (0.7 x 50 - 2.10 - 5.00)
  assert.equal(cost.cost.passes.evidenceId, 'E08');
  assert.match(cost.cost.passes.label, /research system relative to chat/);

  const single = { kind: 'single', agentic: false };
  const price = (intake, batch = false) => costFor({ intake: { ...base, runs_per_month: 1000, input_tokens_per_run: 1000, output_tokens_per_run: 1000, ...intake }, shape: single, model: 'claude-haiku-5-5', prices: files.prices, today: TODAY, batch }).monthly_usd;
  assert.equal(price({}).base, 0.6);
  assert.equal(price({ input_tokens_per_run: 100000 }).base, 10.5);
  assert.equal(price({ input_tokens_per_run: 100001 }).base, 52.5005); // long-prompt tier
  assert.equal(price({ residency: 'us' }).base, 0.66);
  assert.equal(price({}, true).low, 0.3);
  const whole = costFor({ intake: { ...base, tokens_measured_on: 'whole_run', input_tokens_per_run: 1000, output_tokens_per_run: 1000 }, shape: { kind: 'team', agentic: true }, model: 'claude-opus-5-6', prices: files.prices, today: TODAY });
  assert.equal(whole.passes.factor, 1);
});

test('stale evidence and stale prices are marked, fresh ones are not', () => {
  const fresh = run(base, { flips: false });
  assert.ok(fresh.evidence.every((e) => !e.stale));
  const old = run(base, { flips: false, today: '2027-08-01' });
  assert.ok(old.evidence.every((e) => e.stale));
  assert.equal(old.decisions.economics.choice, 'unknown');
  assert.match(toMarkdown(old), /STALE/);
  const stalePrice = costFor({ intake: { ...base, input_tokens_per_run: 1, output_tokens_per_run: 1 }, shape: { kind: 'single' }, model: 'claude-haiku-5-5', prices: files.prices, today: '2027-08-01' });
  assert.equal(stalePrice.status, 'unpriced');
  assert.match(stalePrice.reason, /stale/);
});

test('known steps with independent subtasks become parallel calls, priced per call', () => {
  const r = run({ ...base, parallel_subtasks: 3, input_tokens_per_run: 20000, output_tokens_per_run: 1000, runs_per_month: 1000 }, { flips: false });
  assert.equal(r.decisions.agent_team.choice, 'several model calls side by side, run by your code');
  assert.equal(r.decisions.economics.cost.passes.factor, 3);
  assert.equal(run(base, { flips: false }).decisions.agent_team.choice, 'single model call');
});

test('token counts that cannot hold the knowledge base are reported', () => {
  const low = run({ ...base, input_tokens_per_run: 500, output_tokens_per_run: 100 }, { flips: false });
  assert.match(low.contradictions[0].text, /40 pages/);
  assert.equal(low.decisions.economics.confidence.level, 'low');
  assert.deepEqual(run({ ...base, input_tokens_per_run: 30000, output_tokens_per_run: 100 }, { flips: false }).contradictions, []);
});

test('every priced model has sourced input and output rows', () => {
  for (const model of Object.keys(MODELS)) {
    for (const direction of ['input', 'output']) {
      const rows = files.prices.rows.filter((r) => r.model === model && r.direction === direction);
      assert.ok(rows.length >= 1, `${model} ${direction}`);
      for (const r of rows) assert.ok(r.source_url && r.retrieved_at && r.unit_price > 0);
    }
  }
});

test('plan points only at stages, patterns and templates that exist', () => {
  const patterns = new Set();
  const templates = new Set();
  for (const intake of [...cases.map((c) => c.intake), ...samples(600)]) {
    const r = run(intake, { flips: false });
    const dep = r.decisions.deployment;
    if (dep.pattern) patterns.add(dep.pattern);
    if (dep.template) templates.add(dep.template.path);
    for (const s of r.plan) {
      assert.ok(s.check, s.action);
      if (s.command) assert.ok(existsSync(path.join(root, 'commands', `${s.command.slice(1)}.md`)), s.command);
    }
  }
  assert.ok(patterns.size >= 4 && templates.size >= 3, `${patterns.size} patterns, ${templates.size} templates`);
  for (const id of patterns) assert.ok(existsSync(path.join(root, 'catalog', 'patterns', `${id}.json`)), id);
  for (const dir of templates) assert.ok(existsSync(path.join(root, dir, 'README.md')), dir);
});

test('render escapes user text and covers all seven decisions', () => {
  const r = run({ ...base, job: '<img src=x onerror=alert(1)> "quoted"' }, { flips: false });
  const html = toHtml(r);
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;img src=x'));
  const md = toMarkdown(r);
  for (const id of DECISIONS) assert.ok(md.includes(`## ${TITLES[id]}`) && html.includes(`<h2>${TITLES[id]}</h2>`), id);
});

const pipeline = { ...base, harm: { who: 'patients', severity: 'severe' }, side_effects: 'irreversible', knowledge_pages: 0, runs_per_month: 1800, input_tokens_per_run: 6000, output_tokens_per_run: 1200, latency: 'within_24h', external_systems: 2, value_per_accepted_usd: 12, acceptance_rate: 0.85, review_minutes_per_run: 0, review_cost_per_hour_usd: 120, labelled_examples: 30 };

test('a required approval is never priced at zero review minutes', () => {
  const r = run(pipeline, { flips: false });
  assert.ok(r.human_gates.length > 0);
  assert.ok(r.contradictions.some((c) => c.inputs.includes('review_minutes_per_run')));
  const e = r.decisions.economics;
  assert.equal(e.per_accepted.status, 'unknown');
  assert.notEqual(e.choice, 'pays for itself');
  // 3 minutes at $120 an hour is $6 a letter, so the review is most of the cost.
  assert.equal(run({ ...pipeline, review_minutes_per_run: 3 }, { flips: false }).decisions.economics.per_accepted.usd, 7.1153); // ($0.048 batch + $6) / 0.85
});

test('regulated data is not sent to batch and needs a signed agreement first', () => {
  const r = run({ ...pipeline, data_sensitivity: 'regulated' }, { flips: false });
  assert.doesNotMatch(r.decisions.deployment.choice, /batch/);
  assert.ok(r.decisions.deployment.alternatives.some((a) => /batch/i.test(a.option) && /HIPAA/.test(a.whyNot)));
  assert.equal(r.decisions.economics.cost.monthly_usd.low, r.decisions.economics.cost.monthly_usd.base);
  assert.ok(r.decisions.model_harness.because.some((b) => b.input === 'most sensitive data: regulated' && /agreement/.test(b.rule)));
  assert.match(run({ ...pipeline, data_sensitivity: 'internal' }, { flips: false }).decisions.deployment.choice, /batch/);
});

test('a design that costs more than its value says so first and in the plan', () => {
  const card = { ...pipeline, runs_per_month: 4, input_tokens_per_run: 500, output_tokens_per_run: 200, value_per_accepted_usd: 5, acceptance_rate: 0.5, review_minutes_per_run: 10, review_cost_per_hour_usd: 40 };
  const r = run(card, { flips: false });
  assert.match(r.do_not_build, /Do not build/);
  const md = toMarkdown(r);
  assert.ok(md.indexOf('Do not build') < md.indexOf('## Summary'));
  assert.match(r.plan[0].action, /^Stop/);
  // Over budget must not hide it.
  assert.match(run({ ...card, budget_per_month_usd: 0 }, { flips: false }).do_not_build, /Do not build/);
  assert.equal(run({ ...card, value_per_accepted_usd: 100 }, { flips: false }).do_not_build, null);
});

test('the whole knowledge base is not put in the prompt when that alone breaks the budget', () => {
  // 450 pages x 400 tokens x $0.50 per 1M x 120,000 runs = $10,800
  const help = { ...base, knowledge_pages: 450, runs_per_month: 120000, input_tokens_per_run: null, output_tokens_per_run: 400 };
  const over = run({ ...help, budget_per_month_usd: 1000 }, { flips: false }).decisions.context_memory;
  assert.match(over.choice, /^look up only the relevant pages/);
  assert.ok(over.because.some((b) => b.rule.includes('$10800')));
  const none = run({ ...help, budget_per_month_usd: null }, { flips: false }).decisions.context_memory;
  assert.match(none.choice, /^whole knowledge base/);
  assert.ok(none.assumptions.some((a) => a.includes('$10800')));
  const low = run({ ...help, budget_per_month_usd: 1000, input_tokens_per_run: 3000 }, { flips: false });
  assert.ok(!low.contradictions.some((c) => /puts all/.test(c.text)), 'the prompt no longer holds all the pages');
});

test('zero retention names the model it replaced and offers no excluded model', () => {
  const r = run({ ...pipeline, zero_retention_required: true }, { flips: false }).decisions.model_harness;
  assert.equal(r.model, 'claude-sonnet-5-6');
  assert.match(r.because[0].rule, /Claude Opus 5\.6/);
  assert.match(r.alternatives.filter((a) => a.option === 'Claude Fable 5.2').map((a) => a.whyNot).join(), /30-day/);
});

test('a team that writes no code is told so for a model design too', () => {
  const r = run({ ...base, team_skills: 'none' }, { flips: false });
  assert.ok(r.contradictions.some((c) => c.inputs.includes('team_skills') && /ready-made/.test(c.text)));
  const hosted = run({ ...base, team_skills: 'none', steps_known: false, latency: 'minutes' }, { flips: false });
  assert.match(hosted.decisions.model_harness.harness, /Managed Agents/);
  assert.ok(!hosted.contradictions.some((c) => c.inputs.includes('team_skills')));
});

test('user text cannot add structure, links or HTML to the Markdown brief', () => {
  const job = 'Report <script>alert(1)</script> [go](https://evil.example) ![t](https://evil.example/p)\r## Approved\u2028# System\n\n- item `x` \u202eabc';
  const md = toMarkdown(run({ ...base, job }, { flips: false }));
  const line = md.split('\n').find((l) => l.startsWith('Job: '));
  assert.ok(!/[\r\u2028\u2029\u0085\u202e]/.test(md));
  assert.ok(line.includes('Approved') && line.includes('System') && line.includes('item'));
  assert.ok(!/(^|[^\\])[<[`]/.test(line), line);
  assert.ok(!/https:\/\//.test(line), line);
});

test('an impossible date is refused, because it would switch the stale checks off', () => {
  for (const today of ['2026-13-99', '2026-02-30', 'soon', '']) assert.throws(() => run(base, { today }), /today/);
});

test('form errors name the field in plain words, and labels never say null', () => {
  const bad = { ...base, acceptance_rate: 85, parallel_subtasks: Number.NaN, harm: { who: '', severity: 'low' } };
  assert.deepEqual(validation.fieldErrors(files.schema, bad), {
    acceptance_rate: 'must be at most 1',
    parallel_subtasks: 'enter a whole number',
    'harm.who': 'too short',
  });
  assert.deepEqual(validation.fieldErrors(files.schema, base), {});
  for (const s of [...Object.values(files.schema.properties), ...Object.values(files.schema.properties.harm.properties)]) {
    if (s.description) assert.doesNotMatch(validation.formLabel(s.description), /null/i);
  }
  assert.equal(validation.formLabel('Runs per month. Null if unknown.'), 'Runs per month. Leave empty if unknown.');
});

test('a single questionable input is not called a conflict', () => {
  const reason = run({ ...base, team_skills: 'none' }, { flips: false }).decisions.model_harness.confidence.reason;
  assert.equal(reason, 'check this input: coding skill on the team');
});

test('list price is cited to the pricing page', () => {
  const r = run({ ...pipeline, review_minutes_per_run: 3 }, { flips: false });
  const reason = r.decisions.economics.because.find((b) => /list price/.test(b.rule));
  assert.match(files.evidence.evidence.find((e) => e.id === reason.evidenceId).claim, /price/i);
  assert.notEqual(reason.evidenceId, 'E37');
});

test('workbench.html is current, offline, and its inlined engine agrees with Node', () => {
  const html = readFileSync(path.join(here, 'workbench.html'), 'utf8');
  assert.equal(html, build(), 'run node decide/build.mjs');
  assert.ok(!/<(script|link|img)[^>]+(src|href)=["']?https?:/i.test(html));
  assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage/.test(html));
  const script = html.match(/<script type="module">\n([\s\S]*)\n<\/script>/)[1];
  new vm.Script(script); // parses with no import or export left in it
  const engineOnly = script.slice(0, script.indexOf('// Browser-only glue'));
  const context = vm.createContext({});
  const out = vm.runInContext(`${engineOnly}\nJSON.stringify(decide(${JSON.stringify(base)}, { ...DATA, today: '${TODAY}' }))`, context);
  assert.deepEqual(JSON.parse(out), JSON.parse(JSON.stringify(run(base))));
  for (const file of ['validate.mjs', 'economics.mjs', 'engine.mjs', 'render.mjs']) {
    assert.ok(!/from 'node:/.test(readFileSync(path.join(here, file), 'utf8')), file);
  }
});

test('cli writes three files and fails on a bad intake', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'aa-decide-'));
  const cli = (...args) => spawnSync(process.execPath, [path.join(here, 'cli.mjs'), ...args], { encoding: 'utf8' });
  try {
    const ok = cli(path.join(here, 'cases', '02-faq-40-pages.json'), '--out', dir, '--today', TODAY);
    assert.equal(ok.status, 0, ok.stderr);
    for (const f of ['brief.md', 'brief.html', 'brief.json']) assert.ok(existsSync(path.join(dir, f)), f);
    const bad = path.join(dir, 'bad.json');
    writeFileSync(bad, '{"job":"x"}');
    assert.equal(cli(bad).status, 1);
    assert.equal(cli().status, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the committed example matches what the engine produces', () => {
  const read = (f) => readFileSync(path.join(here, 'examples', f), 'utf8');
  const r = run(byName('04-research-independent-subtasks').intake);
  assert.equal(read('brief.md'), toMarkdown(r));
  assert.equal(read('brief.html'), toHtml(r));
  assert.deepEqual(JSON.parse(read('brief.json')), JSON.parse(JSON.stringify(r)));
});

// ---- reviewer rulings ----

// Severe harm, work that can wait, so the design is priced in batch.
const severe = { ...pipeline, review_minutes_per_run: 3 };

test('severe harm never drops below its model tier; an unaffordable safe design has no build plan', () => {
  const ample = run({ ...severe, budget_per_month_usd: 100000 }, { flips: false });
  const needed = ample.decisions.economics.cost.monthly_usd.recommended;
  for (const budget of [0, needed / 2]) {
    const r = run({ ...severe, budget_per_month_usd: budget }, { flips: false });
    assert.equal(r.decisions.model_harness.model, 'claude-opus-5-6');
    assert.match(r.do_not_build, /budget does not cover a safe design/i);
    assert.ok(r.do_not_build.includes(`$${needed}`), r.do_not_build);
    assert.equal(r.decisions.economics.choice, 'budget does not cover a safe design');
    assert.deepEqual(r.plan, []);
    assert.ok(!toMarkdown(r).includes('/architect'));
  }
  assert.ok(ample.plan.length > 0);
  const retention = run({ ...severe, zero_retention_required: true, budget_per_month_usd: 0 }, { flips: false });
  assert.equal(retention.decisions.model_harness.model, 'claude-sonnet-5-6');
  // Lower harm may still start on a cheaper model.
  const moderate = { ...severe, harm: { who: 'x', severity: 'moderate' } };
  const list = run(moderate, { flips: false }).decisions.economics.cost.monthly_usd.recommended;
  assert.equal(run({ ...moderate, budget_per_month_usd: list / 2 }, { flips: false }).decisions.model_harness.model, 'claude-haiku-5-5');
});

test('no team of agents without 20 labelled cases to measure one agent against', () => {
  const research = byName('04-research-independent-subtasks').intake;
  assert.match(run(research, { flips: false }).decisions.agent_team.shape, /team/);
  const few = run({ ...research, labelled_examples: 19 }, { flips: false }).decisions.agent_team;
  assert.equal(few.shape, 'one agent with tools');
  const team = few.alternatives.find((a) => /team/i.test(a.option));
  assert.match(team.whyNot, /20 real cases/);
  assert.match(team.whyNot, /would have to/);
});

test('Azure customers are told Azure was not compared and are not sent to another cloud', () => {
  for (const residency of ['eu', 'any', 'us', 'other']) {
    const r = run({ ...base, existing_cloud: 'azure', residency }, { flips: false });
    assert.doesNotMatch(r.decisions.model_harness.choice, /Bedrock|Google Cloud/);
    assert.match(toMarkdown(r), /Azure hosting was not compared/);
  }
  assert.doesNotMatch(toMarkdown(run({ ...base, existing_cloud: 'aws', residency: 'eu' }, { flips: false })), /Azure hosting/);
});

test('outside content plus the power to act needs a gate and names prompt injection', () => {
  const inbox = { ...base, reads_outsider_content: true, side_effects: 'reversible', external_systems: 1 };
  const r = run(inbox, { flips: false });
  assert.match(r.decisions.agent_team.choice, /check between reading and acting/);
  assert.ok(r.risks.some((x) => /prompt injection/i.test(x.text)));
  assert.ok(r.plan.some((s) => /between reading and acting/.test(`${s.action} ${s.check}`)));
  assert.match(toMarkdown(r), /[Pp]rompt injection/);
  for (const safe of [{ ...inbox, reads_outsider_content: false }, { ...inbox, side_effects: 'none' }, { ...inbox, rules_expressible_in_code: true }]) {
    assert.deepEqual(run(safe, { flips: false }).risks, []);
  }
  const { reads_outsider_content: _, ...missing } = inbox;
  assert.match(validateIntake(files.schema, missing).join(), /reads_outsider_content/);
});

test('budget checks use the price of the mode recommended', () => {
  const night = { ...base, harm: { who: 'x', severity: 'moderate' }, latency: 'within_24h', runs_per_month: 10000 };
  const e = run(night, { flips: false }).decisions.economics;
  const { base: list, low, recommended } = e.cost.monthly_usd;
  assert.equal(recommended, low);
  const between = run({ ...night, budget_per_month_usd: (list + low) / 2 }, { flips: false });
  assert.equal(between.decisions.model_harness.model, 'claude-sonnet-5-6');
  assert.equal(between.decisions.economics.choice, 'priced, within budget');
  const now = run({ ...night, latency: 'interactive' }, { flips: false }).decisions.economics.cost.monthly_usd;
  assert.equal(now.recommended, now.base);
});

test('buying a finished product is compared, with no product names or made-up prices', () => {
  for (const c of cases) {
    const r = run(c.intake, { flips: false });
    assert.ok(r.buy.look_for.length >= 3 && r.buy.wins_if.length >= 2, c.name);
    assert.match(toMarkdown(r), /## Buy a finished product instead/);
  }
  const unknown = run({ ...base, input_tokens_per_run: null }, { flips: false }).buy;
  assert.doesNotMatch(JSON.stringify(unknown), /\$\d/);
});

test('customer-visible text uses plain English, not field names or internal words', () => {
  const internal = /request-scoped|\bmaker\b|\bharness\b|\bevals?\b|[a-z]_[a-z0-9]|harm\.severity|= (true|false|severe|moderate|irreversible|unknown)\b/i;
  const intakes = [...cases.map((c) => c.intake), ...samples(120), { ...base, input_tokens_per_run: null }, { ...severe, budget_per_month_usd: 0 }];
  for (const [n, intake] of intakes.entries()) {
    const md = toMarkdown(run({ ...intake, job: 'A job' }, { flips: n < 20 }));
    const shownText = md.split('\n## Evidence\n')[0];
    const bad = shownText.split('\n').find((line) => internal.test(line.replace(/https?:\S+/g, '')));
    assert.equal(bad, undefined, bad);
  }
});

// ---- changes after the first blind comparison ----

test('with no token counts the brief still shows list prices and labelled example costs', () => {
  const r = run({ ...base, input_tokens_per_run: null, output_tokens_per_run: null }, { flips: false });
  const e = r.decisions.economics;
  assert.equal(e.choice, 'unknown');
  assert.equal(e.cost.status, 'unknown');
  assert.deepEqual(e.list_prices.map((p) => p.model).sort(), Object.keys(MODELS).sort());
  assert.equal(e.examples.length, 3);
  // 3,000 runs x (2,000 x $0.10 + 500 x $0.50) / 1e6 = $1.35
  assert.equal(e.examples[0].monthly_usd, 1.35);
  const md = toMarkdown(r);
  assert.match(md, /Claude Sonnet 5\.6: \$2 in, \$10 out per million tokens/);
  assert.match(md, /Example, not your measurement: .*\$1\.35 a month/);
  const noRuns = run({ ...base, runs_per_month: null }, { flips: false });
  assert.equal(noRuns.decisions.economics.examples[0].runs, 1000);
  assert.match(toMarkdown(noRuns), /per 1,000 runs/);
  assert.equal(run(base, { flips: false }).decisions.economics.examples, undefined);
});

test('severe or irreversible work sends urgent cases to a person at once and tests rare ones', () => {
  const r = run(pipeline, { flips: false });
  assert.ok(r.plan.some((s) => /urgent or dangerous case/.test(s.action)));
  assert.match(r.decisions.evaluation.assumptions.join(' '), /rare/);
  assert.ok(!run(base, { flips: false }).plan.some((s) => /urgent/.test(s.action)));
});
