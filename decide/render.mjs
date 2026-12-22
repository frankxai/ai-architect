// Renders a decision result as Markdown, or as one self-contained HTML page. Pure.

import { DECISIONS, TITLES, fieldWords, valueWords } from './engine.mjs';
import { MODELS } from './economics.mjs';

const flipText = (f) => `${fieldWords(f.input)} from ${valueWords(f.input, f.from)} to ${valueWords(f.input, f.to)}: ${f.newChoice}`;

function economicsLines(d) {
  const lines = [];
  if (d.cost && d.cost.status === 'priced') {
    const m = d.cost.monthly_usd;
    lines.push(`Model cost per month, USD: low ${m.low}, base ${m.base}, high ${m.high}`);
    lines.push(`Arithmetic: ${d.cost.arithmetic}`);
    for (const [k, v] of Object.entries(d.cost.band)) lines.push(`${k}: ${v}`);
    lines.push(`Price rows read ${d.cost.price.retrieved_at}: ${d.cost.price.source_url}`);
  } else if (d.choice === 'unknown') {
    lines.push(`Formula: ${d.formula}`);
    for (const step of d.measure || []) lines.push(`Measure: ${step}`);
  }
  if (d.per_accepted.status === 'known') {
    lines.push(`Cost per accepted result: $${d.per_accepted.usd}. ${d.per_accepted.arithmetic}`);
    lines.push(`Break-even value per accepted result: $${d.per_accepted.break_even_value_usd}`);
    if (d.per_accepted.monthly_net_usd !== undefined) lines.push(`Monthly value minus model and review cost: $${d.per_accepted.monthly_net_usd}`);
  } else {
    lines.push(`Cost per accepted result: unknown (missing ${d.per_accepted.missing.map(fieldWords).join(', ')}). ${d.per_accepted.formula}`);
  }
  for (const x of d.examples || []) lines.push(`Example, not your measurement: ${x.input_tokens} tokens in and ${x.output_tokens} out, ${x.passes} pass(es), ${d.runs_known ? `${x.runs} runs` : 'per 1,000 runs'} on ${MODELS[x.model]}: $${x.monthly_usd} a month`);
  for (const x of d.list_prices || []) lines.push(`List price. ${MODELS[x.model]}: $${x.input} in, $${x.output} out per million tokens (read ${x.retrieved_at}${x.model === 'claude-haiku-5-5' ? '; prompts over 100,000 tokens cost more' : ''})`);
  for (const r of d.not_priced || []) lines.push(`Not compared, price row out of date: ${r}`);
  return lines;
}

// Typed text becomes one line: no line breaks, control characters or direction overrides.
const plain = (s) => String(s).replace(/[\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\s\u0000-\u001f\u007f-\u009f]+/g, ' ').trim();
const escMd = (s) => s.replace(/[\\`*_[\]<>|~&]/g, '\\$&').replace(/:(?=\/\/)/g, '\\:');

// One block list drives both formats so they cannot drift apart.
// compact drops the evidence quotes and lists at most two changes per decision, for a tool caller.
function blocks(r, { compact = false } = {}) {
  const out = [];
  const h = (level, text) => out.push({ h: level, text });
  const p = (text) => out.push({ p: text });
  const ul = (items, cls) => { if (items.length) out.push({ ul: items, cls }); };
  h(1, 'Architecture decision brief');
  out.push({ p: 'Job: ', typed: plain(r.intake.job) });
  p(`Generated ${r.generated_on} by rules, without a model. These are starting decisions to test, not proof.`);
  if (r.do_not_build) p(r.do_not_build);
  if (r.contradictions.length) { h(2, 'Check your inputs'); ul(r.contradictions.map((c) => c.text), 'flip'); }
  h(2, 'Summary');
  ul(DECISIONS.map((id) => `${TITLES[id]}: ${r.decisions[id].choice} (confidence ${r.decisions[id].confidence.level})`));
  if (r.decisions.agent_team.summary) p(r.decisions.agent_team.summary);
  for (const x of r.risks) p(`Risk. ${x.text} ${x.gate} (${x.evidenceId})`);
  if (r.human_gates.length) p(`Human approval is required. ${r.human_gates.map((g) => `${g.rule} (${g.input}, ${g.evidenceId})`).join(' ')}`);
  for (const id of DECISIONS) {
    const d = r.decisions[id];
    h(2, TITLES[id]);
    p(`Choice: ${d.choice}`);
    p(`Confidence: ${d.confidence.level}. Reason: ${d.confidence.reason}.`);
    h(3, 'Because');
    ul(d.because.map((b) => `${b.rule} [${b.input}; ${b.evidenceId}]`));
    if (id === 'economics') ul(economicsLines(d));
    if (id === 'deployment') {
      p(`Where: ${d.host}.`);
      if (d.pattern) p(`Closest catalog pattern: catalog/patterns/${d.pattern}.json`);
      if (d.template) p(`Deploy template: ${d.template.path}. ${d.template.note}`);
    }
    if (d.alternatives.length) { h(3, 'Alternatives'); ul(d.alternatives.map((a) => `${a.option}: ${a.whyNot}`)); }
    if (d.assumptions.length) { h(3, 'Assumptions'); ul(d.assumptions); }
    h(3, 'What would change it (one input at a time, over tested values)');
    if (d.flips.length) ul((compact ? d.flips.slice(0, 2) : d.flips).map(flipText), 'flip');
    else p('No single input change in the tested values alters this choice.');
  }
  h(2, 'Buy a finished product instead');
  p('Compare this with building before you start. No product is named or priced here.');
  h(3, 'What to look for');
  ul(r.buy.look_for);
  h(3, 'What would make it win');
  ul(r.buy.wins_if);
  h(2, 'Inputs that changed no choice');
  p(r.inputs_that_changed_nothing.length ? `${r.inputs_that_changed_nothing.map(fieldWords).join(', ')}. They can still change the cost figures.` : 'Every input can change at least one choice.');
  h(2, 'Implementation plan');
  if (!r.plan.length) p('No build plan. The budget does not cover a safe design.');
  else p('The /architect commands run in order and stop at a failed check. Mark a stage you do not need as SKIPPED with a reason.');
  ul(r.plan.map((s) => `${s.step}. ${s.command ? `${s.command}: ` : ''}${s.action} Check: ${s.check}`), 'plan');
  h(2, 'Evidence');
  ul(r.evidence.map((e) => ({ text: `${e.id}${e.stale ? ' (STALE, re-read before relying on it)' : ''}: ${e.claim}${compact ? '' : ` "${e.quote}"`} Read ${e.retrieved_at}, review by ${e.review_by}.`, url: e.source_url })));
  h(2, 'What this brief cannot know');
  ul(r.cannot_know);
  return out;
}

export function toMarkdown(result, options) {
  const oneLine = (s) => String(s).replace(/\s*\n\s*/g, ' ');
  return `${blocks(result, options).map((b) => {
    if (b.h) return `${'#'.repeat(b.h)} ${b.text}`;
    if (b.p) return oneLine(b.p) + escMd(b.typed || '');
    return b.ul.map((x) => `- ${typeof x === 'string' ? oneLine(x) : `${oneLine(x.text)} ${x.url}`}`).join('\n');
  }).join('\n\n')}\n`;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The brief body as HTML. Every value is escaped; only http(s) evidence links become anchors. */
export function toHtmlBody(result) {
  return blocks(result).map((b) => {
    if (b.h) return `<h${b.h}>${esc(b.text)}</h${b.h}>`;
    if (b.p) return `<p>${esc(b.p + (b.typed || ''))}</p>`;
    const items = b.ul.map((x) => {
      if (typeof x === 'string') return `<li>${esc(x)}</li>`;
      const link = /^https?:\/\//.test(x.url) ? `<a href="${esc(x.url)}">source</a>` : esc(x.url);
      return `<li>${esc(x.text)} ${link}</li>`;
    }).join('');
    return `<ul${b.cls ? ` class="${b.cls}"` : ''}>${items}</ul>`;
  }).join('\n');
}

export const BRIEF_CSS = `:root{color-scheme:light dark;--bg:#fbfaf7;--fg:#1c1b19;--mute:#5f5b53;--line:#ddd8cd;--mark:#fff1c2;--accent:#1f5f8b}
@media (prefers-color-scheme:dark){:root{--bg:#141414;--fg:#ece9e2;--mute:#a9a49a;--line:#34322e;--mark:#3a3115;--accent:#8cc4ea}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;overflow-wrap:anywhere}
.brief h1,.brief h2{font-family:Georgia,"Times New Roman",serif;line-height:1.25;text-wrap:balance}
.brief h1{font-size:1.7rem;margin:0 0 .75rem}
.brief h2{font-size:1.3rem;margin:2rem 0 .5rem;padding-top:1rem;border-top:1px solid var(--line)}
.brief h3{font-size:.8rem;text-transform:uppercase;letter-spacing:.06em;color:var(--mute);margin:1rem 0 .25rem}
.brief ul{padding-left:1.1rem;margin:.25rem 0}
.brief li{margin:.2rem 0}
.brief ul.flip{list-style:none;padding:0}
.brief ul.flip li{background:var(--mark);border-radius:4px;padding:.3rem .55rem}
.brief ul.plan{list-style:none;padding:0}
a{color:var(--accent)}`;

export function toHtml(result) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Architecture decision brief</title>
<style>${BRIEF_CSS}
main{max-width:46rem;margin:0 auto;padding:1.5rem 1rem 3rem}</style>
</head>
<body><main class="brief">
${toHtmlBody(result)}
</main></body>
</html>
`;
}
