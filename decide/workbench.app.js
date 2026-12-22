// Browser-only glue for workbench.html. build.mjs inlines it after the engine; it is not a module.
const GROUPS = [
  ['The job', ['job', 'harm.who', 'harm.severity', 'side_effects', 'reads_outsider_content', 'rules_expressible_in_code', 'steps_known', 'parallel_subtasks', 'external_systems']],
  ['Knowledge and data', ['knowledge_pages', 'knowledge_change', 'data_sensitivity', 'residency', 'zero_retention_required']],
  ['Volume and money', ['runs_per_month', 'input_tokens_per_run', 'output_tokens_per_run', 'tokens_measured_on', 'latency', 'budget_per_month_usd', 'value_per_accepted_usd', 'acceptance_rate', 'review_minutes_per_run', 'review_cost_per_hour_usd']],
  ['Team', ['team_skills', 'existing_cloud', 'labelled_examples']],
];
const START = {
  job: 'Answer staff questions from our 40-page employee handbook', harm: { who: 'staff', severity: 'low' }, side_effects: 'none',
  runs_per_month: 3000, input_tokens_per_run: null, output_tokens_per_run: null, tokens_measured_on: 'single_call', steps_known: true,
  rules_expressible_in_code: false, parallel_subtasks: 0, knowledge_pages: 40, knowledge_change: 'monthly', latency: 'interactive',
  data_sensitivity: 'internal', residency: 'any', zero_retention_required: false, team_skills: 'software', existing_cloud: 'vercel',
  external_systems: 0, budget_per_month_usd: null, value_per_accepted_usd: null, labelled_examples: 0, reads_outsider_content: false, acceptance_rate: null,
  review_minutes_per_run: null, review_cost_per_hour_usd: null,
};
const form = document.getElementById('form');
const $ = (id) => document.getElementById(id);
const fields = [];
const spec = (name) => (name.startsWith('harm.') ? DATA.schema.properties.harm.properties[name.slice(5)] : DATA.schema.properties[name]);
let latest = null;

function control(name) {
  const s = spec(name);
  let el;
  if (s.enum || s.type === 'boolean') {
    el = document.createElement('select');
    for (const v of s.enum || [false, true]) el.add(new Option(s.enum ? v.replace(/_/g, ' ') : (v ? 'yes' : 'no'), String(v)));
  } else {
    el = document.createElement('input');
    if (s.type === 'string') el.type = 'text';
    else {
      el.type = 'number';
      el.min = String(s.minimum ?? 0);
      el.step = [].concat(s.type).includes('integer') ? '1' : 'any';
      if ([].concat(s.type).includes('null')) el.placeholder = 'unknown';
    }
  }
  el.id = `f-${name}`;
  el.name = name;
  return el;
}

for (const [title, names] of GROUPS) {
  const set = document.createElement('fieldset');
  set.append(Object.assign(document.createElement('legend'), { textContent: title }));
  for (const name of names) {
    const label = document.createElement('label');
    label.htmlFor = `f-${name}`;
    label.textContent = formLabel(spec(name).description || name);
    const note = Object.assign(document.createElement('span'), { id: `e-${name}`, className: 'field-error', hidden: true });
    const el = control(name);
    el.setAttribute('aria-describedby', note.id);
    label.append(el, note);
    set.append(label);
    fields.push(name);
  }
  form.append(set);
}

function fill(intake) {
  for (const name of fields) {
    const value = name.startsWith('harm.') ? intake.harm?.[name.slice(5)] : intake[name];
    $(`f-${name}`).value = value === null || value === undefined ? (name === 'tokens_measured_on' ? 'single_call' : '') : String(value);
  }
}

function collect() {
  const intake = { harm: {} };
  for (const name of fields) {
    const s = spec(name);
    const raw = $(`f-${name}`).value.trim();
    let value = raw;
    if (s.type === 'boolean') value = raw === 'true';
    else if (!s.enum && s.type !== 'string') {
      const nullable = [].concat(s.type).includes('null');
      value = raw === '' ? (nullable ? null : NaN) : Number(raw);
    }
    if (name.startsWith('harm.')) intake.harm[name.slice(5)] = value;
    else intake[name] = value;
  }
  return intake;
}

function showFieldErrors(found) {
  for (const name of fields) {
    const text = found[name];
    $(`e-${name}`).textContent = text || '';
    $(`e-${name}`).hidden = !text;
    if (text) $(`f-${name}`).setAttribute('aria-invalid', 'true');
    else $(`f-${name}`).removeAttribute('aria-invalid');
  }
}

function update() {
  const errors = $('errors');
  const intake = collect();
  const found = fieldErrors(DATA.schema, intake);
  showFieldErrors(found);
  try {
    latest = decide(intake, { ...DATA });
    $('brief').innerHTML = toHtmlBody(latest); // toHtmlBody escapes every value
    errors.hidden = true;
    $('brief').style.opacity = '';
  } catch (err) {
    latest = null;
    const list = Object.entries(found).map(([name, text]) => `"${formLabel(spec(name).description || name)}" ${text}`);
    errors.textContent = `The brief below is out of date. ${list.length ? `Fix: ${list.join('; ')}.` : err.message}`;
    errors.hidden = false;
    $('brief').style.opacity = '.45';
  }
  $('md').disabled = $('json').disabled = !latest;
}

function save(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let timer;
form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(update, 200); });
form.addEventListener('submit', (e) => e.preventDefault());
$('md').addEventListener('click', () => save('decision-brief.md', toMarkdown(latest), 'text/markdown'));
$('json').addEventListener('click', () => save('decision-brief.json', JSON.stringify(latest, null, 2), 'application/json'));
$('load').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    fill(parsed.intake || parsed);
    update();
  } catch {
    $('errors').textContent = 'That file is not an intake in JSON.';
    $('errors').hidden = false;
  }
  $('file').value = '';
});
fill(START);
update();
