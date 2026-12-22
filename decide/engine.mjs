// The decision engine. Pure and deterministic: no model, no network, no node: imports.
// decide(intake, { schema, evidence, prices, today }) returns seven decisions with computed flips.

import { validateIntake } from './validate.mjs';
import { MODELS, FORMULA, costFor, perAccepted, priceFor, known } from './economics.mjs';

export const DECISIONS = ['model_harness', 'agent_team', 'context_memory', 'skills_mcp', 'evaluation', 'deployment', 'economics'];
export const TITLES = {
  model_harness: 'Model and how it runs',
  agent_team: 'Agent team',
  context_memory: 'Context and memory',
  skills_mcp: 'Procedures and connectors',
  evaluation: 'Evaluation',
  deployment: 'Deployment',
  economics: 'Operating economics',
};
const PAGE_LIMIT = 500; // E12: about 200,000 tokens
const EXAMPLES_MIN = 20; // E19
const CHECKED = 'two passes: one does the work, a second checks it';
const LOOKUP = 'look up only the relevant pages for each run';
const AGENT_LOOKUP = 'the agent looks up pages when it needs them';
const PER_REQUEST = 'a service that responds to each request';
const TOKENS_PER_PAGE = 400; // E12: about 200,000 tokens is about 500 pages
const CONTEXT_WINDOW = 1000000; // E42
const ZERO_RETENTION_EXCLUDED = ['claude-opus-5-6', 'claude-fable-5-2']; // E35
// Field names and values in the words a customer reads.
const FIELD_WORDS = {
  job: 'the job', 'harm.who': 'who is harmed', 'harm.severity': 'harm from a wrong result', side_effects: 'what it changes or sends',
  runs_per_month: 'runs per month', input_tokens_per_run: 'input tokens per run', output_tokens_per_run: 'output tokens per run',
  tokens_measured_on: 'what the tokens were measured on', steps_known: 'steps known in advance', rules_expressible_in_code: 'the rule can be written as code',
  parallel_subtasks: 'independent subtasks', knowledge_pages: 'pages of reference material', knowledge_change: 'how often the material changes',
  latency: 'how long the requester can wait', data_sensitivity: 'most sensitive data', residency: 'where data must stay',
  zero_retention_required: 'the vendor may keep nothing', team_skills: 'coding skill on the team', existing_cloud: 'cloud in use',
  external_systems: 'systems to read or write', budget_per_month_usd: 'monthly model budget in USD', value_per_accepted_usd: 'value of one accepted result in USD',
  labelled_examples: 'real cases with a known answer', acceptance_rate: 'share of results accepted', review_minutes_per_run: 'review minutes per run',
  review_cost_per_hour_usd: 'reviewer cost per hour in USD', reads_outsider_content: 'reads content written by outsiders',
};
const VALUE_WORDS = {
  side_effects: { none: 'nothing', reversible: 'changes that can be undone', irreversible: 'changes that cannot be undone' },
  latency: { interactive: 'someone is waiting', minutes: 'a few minutes', within_24h: 'up to a day' },
  tokens_measured_on: { single_call: 'one model call', whole_run: 'the whole run' },
  team_skills: { none: 'none', scripting: 'scripts', software: 'software engineering' },
  residency: { any: 'anywhere', us: 'the US', eu: 'the EU', other: 'another region' },
  existing_cloud: { gcp: 'Google Cloud', aws: 'AWS', azure: 'Azure', vercel: 'Vercel', cloudflare: 'Cloudflare', railway: 'Railway' },
};
export const fieldWords = (name) => FIELD_WORDS[name] || name;
export function valueWords(name, value) {
  if (value === null || value === undefined || value === 'unknown') return 'unknown';
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return VALUE_WORDS[name]?.[value] ?? String(value);
}
// Turns "field = value" or "field, field = value" into words.
function plainInput(text) {
  const [names, raw] = text.split(' = ');
  const words = names.split(', ').map(fieldWords).join(', ');
  if (raw === undefined) return words;
  const value = raw === 'true' ? true : raw === 'false' ? false : raw;
  return `${words}: ${valueWords(names, value)}`;
}
const why = (evidenceId, input, rule) => ({ rule, input: plainInput(input), evidenceId });
const alt = (option, whyNot) => ({ option, whyNot });

function findContradictions(i, result) {
  const out = [];
  if (i.rules_expressible_in_code && !i.steps_known) out.push({ inputs: ['rules_expressible_in_code', 'steps_known'], text: 'You say the rule can be written as code and also that the steps are not known in advance. The brief follows the code answer; check which one is true.' });
  if (i.rules_expressible_in_code && i.team_skills === 'none') out.push({ inputs: ['rules_expressible_in_code', 'team_skills'], text: 'The design is plain code and nobody on the team writes code. Someone has to own it.' });
  if (!i.rules_expressible_in_code && i.team_skills === 'none' && !result.decisions.model_harness.harness.startsWith('Claude Managed Agents')) out.push({ inputs: ['team_skills'], text: 'This design needs someone to write and run code, and nobody on the team does. Look for a ready-made product first, or name who will build and own it.' });
  if (result.gates.length && i.review_minutes_per_run === 0) out.push({ inputs: ['review_minutes_per_run', 'side_effects', 'harm.severity'], text: 'A person must approve each result, but you gave 0 review minutes per run. Time a real approval. Until then the cost per accepted result is unknown.' });
  if (i.side_effects !== 'none' && i.external_systems === 0) out.push({ inputs: ['side_effects', 'external_systems'], text: 'It changes something but connects to no system.' });
  if (i.side_effects === 'irreversible' && i.harm.severity === 'none') out.push({ inputs: ['side_effects', 'harm.severity'], text: 'An action cannot be undone, yet a wrong result harms nobody. Check the severity.' });
  const kbTokens = i.knowledge_pages * TOKENS_PER_PAGE;
  if (!i.rules_expressible_in_code && i.tokens_measured_on === 'single_call' && i.input_tokens_per_run !== null && result.decisions.context_memory.choice.startsWith('whole knowledge base') && i.input_tokens_per_run < kbTokens / 2) {
    out.push({ inputs: ['input_tokens_per_run', 'knowledge_pages'], text: `The brief puts all ${i.knowledge_pages} pages in the prompt, about ${kbTokens} tokens (E12), but you gave ${i.input_tokens_per_run} input tokens per run. Re-measure with the material included, or the cost is too low.` });
  }
  if (i.tokens_measured_on === 'single_call' && i.input_tokens_per_run > CONTEXT_WINDOW) {
    out.push({ inputs: ['input_tokens_per_run', 'tokens_measured_on'], text: `One call cannot take ${i.input_tokens_per_run} input tokens; the current models stop at 1M (E42). Was this measured on the whole run?` });
  }
  return out;
}

function gatesFor(i) {
  const gates = [];
  if (i.side_effects === 'irreversible') gates.push(why('E21', 'side_effects = irreversible', 'A person approves each irreversible action before it happens.'));
  if (i.harm.severity === 'severe') gates.push(why('E07', 'harm.severity = severe', 'A person approves the result before it is used.'));
  return gates;
}

// Outside content plus the power to change or send something is the prompt injection case.
function risksFor(i, shape) {
  if (shape.kind === 'code' || !i.reads_outsider_content || i.side_effects === 'none') return [];
  return [{
    text: 'Prompt injection: emails, web pages and uploads from outsiders can carry instructions aimed at the model, and this system can change or send things.',
    gate: 'Put a check between reading and acting. The step that reads outside content cannot act on its own: code allows only listed actions with checked values, or a person approves each one.',
    evidenceId: 'E46',
  }];
}

function preferredModel(i) {
  let id;
  let because;
  if (!i.steps_known) {
    id = 'claude-opus-5-6';
    because = why('E27', 'steps_known = false', 'Open-ended work starts on the model Anthropic recommends for most workloads.');
  } else if (i.harm.severity === 'severe') {
    id = 'claude-opus-5-6';
    because = why('E27', 'harm.severity = severe', 'Severe harm starts on the model Anthropic recommends for most workloads.');
  } else if (i.harm.severity === 'moderate') {
    id = 'claude-sonnet-5-6';
    because = why('E26', 'harm.severity = moderate', 'Known steps and moderate harm start on the balanced model.');
  } else {
    id = 'claude-haiku-5-5';
    because = why('E25', `harm.severity = ${i.harm.severity}`, 'Known steps and low harm start on the low-cost model.');
  }
  const reasons = [because];
  const excluded = [];
  if (i.zero_retention_required && ZERO_RETENTION_EXCLUDED.includes(id)) {
    excluded.push(alt(MODELS[id], 'requires 30-day data retention unless your organisation qualifies otherwise (E35)'));
    reasons[0] = { ...because, rule: `This would start on ${MODELS[id]}, but see the next reason.` };
    id = 'claude-sonnet-5-6';
    reasons.push(why('E35', 'zero_retention_required = true', 'Models that require 30-day retention are excluded.'));
  }
  return { id, reasons, excluded };
}

function teamWorthIt(i, model, prices, today, checker) {
  // Without enough real cases there is no way to measure one agent against the team.
  if (i.labelled_examples < EXAMPLES_MIN) return false;
  const cost = costFor({ intake: i, shape: { kind: 'team', checker }, model, prices, today, batch: false });
  if (cost.status !== 'priced' || !known(i.value_per_accepted_usd)) return false;
  // Over budget even on the cheapest model this harm level allows: a smaller design comes first.
  const cheapest = i.harm.severity === 'severe' ? cost : costFor({ intake: i, shape: { kind: 'team', checker }, model: 'claude-haiku-5-5', prices, today, batch: false });
  if (known(i.budget_per_month_usd) && cheapest.monthly_usd?.recommended > i.budget_per_month_usd) return false;
  const full = perAccepted(i, cost);
  const needed = full.status === 'known' ? full.usd : cost.per_run_usd / (i.acceptance_rate || 1);
  return i.value_per_accepted_usd >= needed;
}

function chooseShape(i, model, prices, today) {
  const harmful = i.harm.severity === 'moderate' || i.harm.severity === 'severe';
  if (i.rules_expressible_in_code) return { kind: 'code', agentic: false };
  if (i.steps_known) return harmful ? { kind: 'checker', agentic: false } : { kind: 'single', agentic: false };
  if (i.parallel_subtasks >= 2 && teamWorthIt(i, model, prices, today, harmful)) return { kind: 'team', agentic: true, checker: harmful };
  return harmful ? { kind: 'checker', agentic: true } : { kind: 'agent', agentic: true };
}

function noTeam(i) {
  if (i.parallel_subtasks < 2) return alt('agent team', 'there are no independent subtasks to run in parallel');
  if (i.labelled_examples < EXAMPLES_MIN) return alt('agent team', `not yet: measure one agent on at least ${EXAMPLES_MIN} real cases first. It would have to be true that one agent misses your bar, the ${i.parallel_subtasks} subtasks do not depend on each other, and one accepted result is worth more than about 15 times the tokens cost (E09)`);
  return alt('agent team', 'the value per accepted result is unknown or does not cover the team, or the team is over budget (E09)');
}

function teamDecision(i, shape, gates, risks) {
  const d = { because: [], alternatives: [], assumptions: [], uses: ['rules_expressible_in_code', 'steps_known', 'harm.severity', 'side_effects', 'reads_outsider_content'] };
  let choice;
  if (shape.kind === 'code') {
    choice = 'plain code';
    d.summary = 'You do not need an agent, or a model. Write the rule as code.';
    d.because.push(why('E02', 'rules_expressible_in_code = true', 'When code can state the rule, no agentic system is needed.'));
    d.alternatives.push(alt('single model call', 'adds cost and a failure mode to a rule you can already write'), alt('one agent with tools', 'the path does not need to be decided at run time'));
  } else if (shape.kind === 'single' && i.parallel_subtasks >= 2) {
    choice = 'several model calls side by side, run by your code';
    d.summary = 'You do not need an agent. Your code runs the independent calls side by side and joins the results.';
    d.uses.push('parallel_subtasks');
    d.because.push(why('E41', `parallel_subtasks = ${i.parallel_subtasks}`, 'Independent subtasks can run at the same time.'), why('E05', 'steps_known = true', 'Known steps belong in predefined code.'));
    d.alternatives.push(alt('agent team', 'the steps are known, so there is nothing to delegate at run time'), alt('single model call', 'you say there are independent subtasks'));
  } else if (shape.kind === 'single') {
    choice = 'single model call';
    d.summary = 'You do not need an agent. One model call, inside code you control.';
    d.because.push(why('E03', 'steps_known = true', 'One call with the right context is usually enough.'), why('E05', 'steps_known = true', 'Known steps belong in predefined code.'));
    d.alternatives.push(alt('plain code', 'you say the rule cannot be written as code'), alt('one agent with tools', 'the steps are known, so there is nothing for an agent to plan'), alt(CHECKED, `harm is ${i.harm.severity}`));
  } else if (shape.kind === 'checker') {
    choice = CHECKED;
    d.because.push(why('E06', `harm.severity = ${i.harm.severity}`, 'A second pass checks the first against written criteria before it is used.'));
    if (shape.agentic) d.because.push(why('E04', 'steps_known = false', 'An agent does the work because the number of steps cannot be predicted.'), why('E07', 'steps_known = false', 'Agent errors compound, so the result is checked.'));
    else d.because.push(why('E05', 'steps_known = true', 'Both passes run in predefined code. No agent is needed.'));
    d.assumptions.push('You can write down what the second pass checks for. Check in code first and use a model only for what code cannot judge.');
    d.alternatives.push(alt(shape.agentic ? 'one agent with tools' : 'single model call', `harm is ${i.harm.severity}, so one unchecked pass is not enough`), shape.agentic ? noTeam(i) : alt('agent team', 'the steps are known, so there is nothing to delegate at run time'));
  } else if (shape.kind === 'agent') {
    choice = 'one agent with tools';
    d.because.push(why('E04', 'steps_known = false', 'The number of steps cannot be predicted.'), why('E01', 'parallel_subtasks', 'One agent is the simplest shape that can choose its own steps.'));
    d.alternatives.push(alt('single model call', 'the steps are not known in advance'), alt(CHECKED, `harm is ${i.harm.severity}`), noTeam(i));
  } else {
    choice = shape.checker ? 'agent team, then a check of the result' : 'agent team';
    d.because.push(why('E10', `parallel_subtasks = ${i.parallel_subtasks}`, 'Independent directions can run at the same time.'), why('E09', `value_per_accepted_usd = ${i.value_per_accepted_usd}`, 'The value per result covers the extra tokens.'));
    if (shape.checker) d.because.push(why('E06', `harm.severity = ${i.harm.severity}`, 'The combined result is checked before use.'));
    d.assumptions.push('The subtasks do not depend on each other or need one shared context (E11).', `Measure one agent on your ${i.labelled_examples} real cases first and keep the team only if it does better.`);
    d.alternatives.push(alt('one agent with tools', 'would work through independent directions one after another'));
  }
  if (i.parallel_subtasks >= 2 && shape.agentic) d.uses.push('parallel_subtasks', 'value_per_accepted_usd', 'input_tokens_per_run', 'output_tokens_per_run');
  const name = shape.kind === 'team' ? 'agent team' : choice;
  if (gates.length) {
    d.because.push(...gates);
    d.assumptions.push('Requiring approval here is our rule. The cited sources support it but do not require it for your case.');
    choice += ', with human approval';
  }
  if (risks.length) {
    d.because.push(why('E46', 'reads_outsider_content = true', 'Outside content can carry instructions aimed at the model.'), why('E47', 'reads_outsider_content = true', 'Put a check between reading and acting.'));
    if (!gates.length) choice += ', with a check between reading and acting';
  }
  return { ...d, choice, shape: name };
}

function routeFor(i) {
  if (i.residency === 'eu' && i.existing_cloud === 'azure') {
    return {
      id: 'route to be confirmed',
      label: 'EU hosting route not chosen, because Azure hosting was not compared',
      because: [why('E30', 'residency = eu', 'The first-party API stores data at rest in the US only.')],
    };
  }
  if (i.residency === 'eu') {
    const vertex = i.existing_cloud === 'gcp';
    return {
      id: 'cloud platform regional endpoint',
      label: vertex ? 'Claude on Google Cloud, regional endpoint' : 'Amazon Bedrock, regional endpoint',
      because: [why('E30', 'residency = eu', 'The first-party API stores data at rest in the US only.'), why(vertex ? 'E39' : 'E29', 'residency = eu', 'A regional endpoint keeps routing in a chosen region.')],
    };
  }
  if (i.residency === 'other') return { id: 'unknown region', label: 'region to be confirmed', because: [why('E30', 'residency = other', 'The first-party API offers only global or US inference; confirm your region with a cloud platform.')] };
  if (i.residency === 'us') return { id: 'first-party API, US only', label: 'first-party API with US-only inference', because: [why('E31', 'residency = us', 'US-only inference is available at 1.1x the token price.')] };
  return { id: 'first-party API', label: 'first-party API', because: [] };
}

function harnessFor(i, shape, route) {
  if (shape.kind === 'code') return { name: 'your own code', because: why('E02', 'rules_expressible_in_code = true', 'No model, so there is no agent loop to run.'), alternatives: [] };
  if (!shape.agentic) {
    return { name: 'direct API calls from your code', because: why('E40', 'steps_known = true', 'Call the model API directly before adding a framework.'), alternatives: [alt('Claude Agent SDK', 'no agent loop is needed')] };
  }
  const hostedOk = i.latency !== 'interactive' && i.team_skills !== 'software' && !i.zero_retention_required && i.data_sensitivity !== 'regulated' && (route.id === 'first-party API' || route.id === 'first-party API, US only');
  if (hostedOk) {
    return { name: 'Claude Managed Agents (beta)', because: why('E23', `team_skills = ${i.team_skills}`, 'A hosted service saves building and running the agent loop yourself.'), beta: true, alternatives: [alt('Claude Agent SDK', 'you would operate the process yourself with limited engineering skill')] };
  }
  const reason = i.zero_retention_required ? 'not eligible for zero data retention (E36)'
    : i.latency === 'interactive' ? 'built for long-running and asynchronous work, and someone is waiting (E23)'
      : i.data_sensitivity === 'regulated' ? 'in beta, and your data is regulated (E24)'
        : i.team_skills === 'software' ? 'in beta, and your team can run the loop itself (E24)' : 'the data route you need is a regional cloud endpoint';
  return { name: 'Claude Agent SDK in a process you operate', because: why('E22', 'steps_known = false', 'The agent loop runs where you control it.'), alternatives: [alt('Claude Managed Agents', reason)] };
}

// Input cost of reading every page once per run at list price. Null when it cannot be computed.
function wholeBaseCost(i, model, prices, today, batch) {
  if (!model || !(i.knowledge_pages > 0) || i.knowledge_pages > PAGE_LIMIT) return null;
  const reading = { ...i, input_tokens_per_run: i.knowledge_pages * TOKENS_PER_PAGE, output_tokens_per_run: 0, parallel_subtasks: 0 };
  const cost = costFor({ intake: reading, shape: { kind: 'single' }, model, prices, today, batch });
  return cost.status === 'priced' ? cost.monthly_usd.recommended : null;
}

function contextDecision(i, shape, wholeBase, batch) {
  const priceName = batch ? 'batch price' : 'list price';
  const d = { because: [], alternatives: [], assumptions: [], uses: ['rules_expressible_in_code', 'knowledge_pages'] };
  if (shape.kind === 'code') {
    d.choice = 'no model context';
    d.because.push(why('E02', 'rules_expressible_in_code = true', 'No model reads anything.'));
    d.alternatives.push(alt('retrieval index', 'there is no model to feed'));
    return d;
  }
  if (!known(i.knowledge_pages)) {
    d.choice = 'unknown: measure the knowledge size';
    d.because.push(why('E12', 'knowledge_pages = unknown', 'Whether you need retrieval depends on the size of the material.'));
    d.alternatives.push(alt('build a retrieval index now', 'count the pages first'));
  } else if (i.knowledge_pages === 0) {
    d.choice = 'prompt only';
    d.because.push(why('E03', 'knowledge_pages = 0', 'The instructions and examples in the prompt are the context.'));
    d.alternatives.push(alt('retrieval index', 'there is no reference material'));
  } else if (wholeBase !== null && known(i.budget_per_month_usd) && wholeBase > i.budget_per_month_usd) {
    d.choice = shape.agentic ? AGENT_LOOKUP : LOOKUP;
    d.uses.push('runs_per_month', 'budget_per_month_usd');
    d.because.push(why('E45', `budget_per_month_usd = ${i.budget_per_month_usd}`, `Reading all ${i.knowledge_pages} pages on every run costs about $${wholeBase} a month at ${priceName}, over the budget.`), why('E13', `knowledge_pages = ${i.knowledge_pages}`, 'Keep references and load content when needed.'));
    d.alternatives.push(alt('whole knowledge base in the prompt', 'only if cached reads bring it under the budget; price that first (E37)'));
  } else if (i.knowledge_pages <= PAGE_LIMIT) {
    if (wholeBase !== null) d.assumptions.push(`Reading all ${i.knowledge_pages} pages on every run costs about $${wholeBase} a month at ${priceName}, before caching.`);
    d.choice = 'whole knowledge base in the prompt';
    d.because.push(why('E12', `knowledge_pages = ${i.knowledge_pages}`, `Under about ${PAGE_LIMIT} pages the material fits in the prompt. No vector database.`), why('E37', `knowledge_pages = ${i.knowledge_pages}`, 'Cache the material so it is not paid at full price on every run.'));
    d.alternatives.push(alt('vector database', 'adds a system to run and keep in sync for material that fits in the prompt'));
  } else {
    d.choice = shape.agentic ? AGENT_LOOKUP : LOOKUP;
    d.because.push(why('E12', `knowledge_pages = ${i.knowledge_pages}`, `Past about ${PAGE_LIMIT} pages, load only the passages a run needs.`), why('E13', `knowledge_pages = ${i.knowledge_pages}`, 'Keep references and load content when needed.'));
    d.alternatives.push(alt('whole knowledge base in the prompt', 'too large, and every extra token competes for attention'));
  }
  if (i.knowledge_change === 'realtime' && i.knowledge_pages !== 0) {
    d.choice += ', live facts by tool call';
    d.uses.push('knowledge_change');
    d.because.push(why('E13', 'knowledge_change = realtime', 'Fetch changing facts at run time instead of putting a copy in the prompt.'));
  }
  if (shape.agentic) {
    d.choice += ', plus a notes file';
    d.uses.push('steps_known');
    d.because.push(why('E14', 'steps_known = false', 'A multi-step run writes its state to notes outside the context window.'));
  }
  return d;
}

function skillsDecision(i, shape) {
  const d = { because: [], alternatives: [], assumptions: [], uses: ['rules_expressible_in_code', 'external_systems', 'steps_known'] };
  if (shape.kind === 'code') {
    d.choice = 'none';
    d.because.push(why('E02', 'rules_expressible_in_code = true', 'Code calls the systems itself.'));
    d.alternatives.push(alt('MCP server', 'nothing chooses tools at run time'));
  } else if (!shape.agentic) {
    d.choice = i.external_systems > 0 ? 'code calls the systems' : 'none';
    d.because.push(why('E05', `external_systems = ${i.external_systems}`, 'In a predefined path your code does the lookups and writes, so the model needs no tools.'));
    d.alternatives.push(alt('MCP server', 'the model does not decide which system to call'));
  } else if (i.external_systems === 0) {
    d.choice = 'one written procedure (a skill), no connectors';
    d.because.push(why('E17', 'external_systems = 0', 'Put the procedure in a skill, loaded only when needed.'), why('E18', 'external_systems = 0', 'Write it yourself or take it from a source you trust.'));
    d.alternatives.push(alt('MCP server', 'there is no system to connect to'));
  } else if (i.external_systems === 1) {
    d.choice = 'tools built into the agent, plus one written procedure';
    d.because.push(why('E15', 'external_systems = 1', 'Give the agent a few tools that do not overlap.'), why('E17', 'external_systems = 1', 'Put the procedure in a skill.'));
    d.alternatives.push(alt('MCP server', 'one system used by one agent needs no shared protocol'));
  } else {
    d.choice = 'shared connectors (MCP servers) loaded when needed, plus one written procedure';
    d.because.push(why('E15', `external_systems = ${i.external_systems}`, 'Keep each server small and names distinct.'), why('E16', `external_systems = ${i.external_systems}`, 'Load tool definitions when needed, not all up front.'));
    d.assumptions.push('From two systems up, separate MCP servers are worth running. That threshold is our judgement, not a published figure.');
    d.alternatives.push(alt('all tools defined inside the agent', 'harder to reuse and to limit per system'));
  }
  return d;
}

function evaluationDecision(i, shape) {
  const d = { because: [], alternatives: [], assumptions: [], uses: ['rules_expressible_in_code', 'labelled_examples', 'harm.severity'] };
  if (shape.kind === 'code') {
    d.choice = 'code tests with expected outputs';
    d.because.push(why('E20', 'rules_expressible_in_code = true', 'A deterministic check is enough for deterministic output.'));
    d.alternatives.push(alt('model grader', 'code can judge every result'));
  } else if (i.labelled_examples < EXAMPLES_MIN) {
    d.choice = 'collect real failures first';
    d.because.push(why('E19', `labelled_examples = ${i.labelled_examples}`, `Gather ${EXAMPLES_MIN} to 50 real cases before building past a prototype.`));
    d.alternatives.push(alt('ship and watch', 'you could not tell whether a change made it better or worse'), alt('generate synthetic cases only', 'they do not show how real inputs fail'));
  } else {
    d.choice = 'automatic checks in code; a model grades only what code cannot judge';
    d.because.push(why('E20', `labelled_examples = ${i.labelled_examples}`, 'Run the labelled cases on every change.'));
    d.alternatives.push(alt('model grader for everything', 'slower, costs tokens and can vary between runs'));
  }
  if (shape.kind !== 'code' && (i.harm.severity === 'severe' || i.side_effects === 'irreversible')) {
    d.assumptions.push('Collect the rare dangerous cases on purpose. A clean pass on a few dozen ordinary ones says little about them.');
  }
  if (i.harm.severity === 'severe') {
    d.choice += ', with human review of samples';
    d.because.push(why('E20', 'harm.severity = severe', 'A person reviews samples to calibrate the graders.'));
  }
  return d;
}

function patternFor(i, shape) {
  if (shape.kind === 'team') return i.side_effects === 'none' ? 'grounded-research-desk' : 'agentic-operations-workflow';
  if (shape.agentic && i.side_effects !== 'none') return i.latency === 'interactive' ? 'support-resolution-agent' : 'agentic-operations-workflow';
  if (i.side_effects === 'none' && i.knowledge_pages > 0) return 'grounded-research-desk';
  if (i.side_effects !== 'none') return 'document-intake-pipeline';
  if (shape.agentic && i.external_systems >= 2) return 'enterprise-mcp-tool-hub';
  return null;
}

function templateFor(i, shape) {
  if (shape.kind === 'code') return null;
  if (shape.agentic) return { id: 'durable-worker', path: 'templates/deploy/durable-worker', note: 'A dry-run lab with an in-memory queue. Jobs are lost on restart; it shows the shape and is not production code.' };
  const byCloud = { vercel: 'vercel-ai-gateway', cloudflare: 'cloudflare-workers-ai', gcp: 'gcp-cloud-run-gemini' };
  const id = byCloud[i.existing_cloud];
  if (!id || !(i.knowledge_pages > 0) || i.side_effects !== 'none') return null;
  return { id, path: `templates/deploy/${id}`, note: 'Answers from a bundled demonstration corpus. Replace the corpus and set the model; the template default may differ from the model chosen here.' };
}

function deploymentDecision(i, shape, harness, batch) {
  const d = { because: [], alternatives: [], assumptions: [], uses: ['rules_expressible_in_code', 'steps_known', 'latency', 'existing_cloud'] };
  d.host = i.existing_cloud === 'none' ? 'a host you choose' : valueWords('existing_cloud', i.existing_cloud);
  if (shape.kind === 'code') {
    d.choice = 'scheduled job or function';
    d.because.push(why('E01', 'rules_expressible_in_code = true', 'Run the code where your other jobs already run.'));
    d.alternatives.push(alt('agent runtime', 'there is no agent'));
  } else if (batch) {
    d.choice = 'batch job';
    d.uses.push('zero_retention_required');
    d.because.push(why('E32', 'latency = within_24h', 'Work that can wait is half price through the Message Batches API.'), why('E33', 'latency = within_24h', 'A batch can take up to 24 hours.'));
    d.alternatives.push(alt(PER_REQUEST, 'pays list price for work nobody is waiting on'));
  } else if (harness.beta) {
    d.choice = 'hosted agent sessions (Claude Managed Agents, beta)';
    d.because.push(why('E23', `latency = ${i.latency}`, 'The hosted service runs the sessions.'), why('E24', `latency = ${i.latency}`, 'It is in beta; plan for behaviour changes.'));
    d.alternatives.push(alt('a process you run yourself', 'more to operate than your team has skills for'));
  } else if (shape.agentic) {
    d.choice = 'a process that keeps running until the job is done';
    d.because.push(why('E22', 'steps_known = false', 'The agent loop needs a process that can outlive one web request.'));
    d.alternatives.push(alt('a function that ends with the web request', 'a run of unknown length can outlast the request'));
  } else {
    d.choice = PER_REQUEST;
    d.because.push(why('E05', 'steps_known = true', 'A fixed path finishes inside one request or job.'));
    d.alternatives.push(alt('agent runtime', 'there is no agent'));
  }
  if (!batch && shape.kind !== 'code' && i.latency === 'within_24h' && i.zero_retention_required) {
    d.because.push(why('E34', 'zero_retention_required = true', 'Batch is ruled out because it stores data for up to 29 days.'));
    d.alternatives.push(alt('Message Batches API', 'stores request and response data for up to 29 days (E34)'));
  }
  if (!batch && shape.kind !== 'code' && !shape.agentic && i.latency === 'within_24h' && !i.zero_retention_required && i.data_sensitivity === 'regulated') {
    d.uses.push('data_sensitivity');
    d.because.push(why('E43', 'data_sensitivity = regulated', 'Batch is ruled out for regulated data because it stores requests and results.'));
    d.alternatives.push(alt('Message Batches API', 'half price, but not HIPAA eligible and stores data for up to 29 days (E43, E34)'));
  }
  d.pattern = patternFor(i, shape);
  d.template = templateFor(i, shape);
  return d;
}

function economicsDecision(i, shape, model, batch, prices, today, route) {
  const d = { because: [], alternatives: [], assumptions: [], formula: FORMULA, uses: ['rules_expressible_in_code', 'runs_per_month', 'input_tokens_per_run', 'output_tokens_per_run'] };
  if (shape.kind === 'code') {
    d.choice = 'no model cost';
    d.uses = ['rules_expressible_in_code'];
    d.because.push(why('E02', 'rules_expressible_in_code = true', 'Plain code has no token cost. Hosting cost is not estimated here.'));
    d.alternatives.push(alt('price a model anyway', 'the design has none'));
    d.cost = null;
    d.per_accepted = perAccepted(i, null);
    d.candidates = [];
    return d;
  }
  const candidates = Object.keys(MODELS).map((id) => {
    const c = costFor({ intake: i, shape, model: id, prices, today, batch });
    if (i.zero_retention_required && ZERO_RETENTION_EXCLUDED.includes(id)) return { ...c, excluded: 'requires 30-day retention (E35)' };
    return c;
  });
  const staleRows = [...new Set(prices.rows.filter((r) => r.model && !MODELS[r.model] && (Date.parse(today) - Date.parse(r.retrieved_at)) / 86400000 > 90).map((r) => r.item.split(' — ')[0]))];
  const cost = candidates.find((c) => c.model === model);
  d.candidates = candidates;
  d.runs_known = known(i.runs_per_month);
  d.list_prices = Object.keys(MODELS).map((id) => ({ model: id, ...priceFor(prices, id, 0, today) })).filter((p) => !p.error);
  d.not_priced = staleRows;
  d.cost = cost;
  d.per_accepted = perAccepted(i, cost);
  if (cost.status !== 'priced') {
    d.choice = 'unknown';
    d.because.push(why('E38', cost.missing ? `${cost.missing.join(', ')} = unknown` : 'price rows', cost.missing ? 'Token counting is free. Measure before estimating.' : cost.reason));
    d.measure = (cost.missing || []).map((m) => ({
      runs_per_month: 'Count runs over a normal month from logs or the ticket system.',
      input_tokens_per_run: 'Send 20 real inputs through the free token counting endpoint and record the count.',
      output_tokens_per_run: 'Run 20 real inputs and read the output token count from the API usage field.',
    })[m]);
    // Sizes chosen to show the spread, so the reader has arithmetic to check before measuring.
    const runs = d.runs_known ? i.runs_per_month : 1000;
    d.examples = [[2000, 500], [10000, 1000], [50000, 3000]].map(([input, output]) => {
      const sized = { ...i, runs_per_month: runs, input_tokens_per_run: input, output_tokens_per_run: output, tokens_measured_on: 'single_call' };
      const c = costFor({ intake: sized, shape, model, prices, today, batch });
      return c.status === 'priced' ? { model, runs, input_tokens: input, output_tokens: output, passes: c.passes.factor, monthly_usd: c.monthly_usd.recommended } : null;
    }).filter(Boolean);
    d.alternatives.push(alt('treat one example size as your estimate', 'a guessed token count would look like a measurement'));
    return d;
  }
  d.because.push(why(cost.passes.evidenceId || 'E45', `runs_per_month = ${i.runs_per_month}`, `Monthly cost uses ${batch ? 'the batch price, half of list price,' : 'list price'} and ${cost.passes.factor} pass(es) per run: ${cost.passes.label}.`));
  if (cost.passes.factor > 1) d.assumptions.push(cost.passes.label);
  d.assumptions.push('No prompt caching is assumed, so a cached design costs less. Review time and hosting are not in the model budget.');
  if (batch && i.data_sensitivity === 'personal') d.assumptions.push('This is priced as batch work, which stores requests and results for up to 29 days (E34). Check that your data rules allow it.');
  if (route.id === 'cloud platform regional endpoint' || route.id === 'route to be confirmed') d.assumptions.push('These are first-party list prices. Cloud platform regional prices were not checked.');
  const budget = i.budget_per_month_usd;
  const value = i.value_per_accepted_usd;
  if (known(budget)) d.uses.push('budget_per_month_usd');
  if (known(value)) d.uses.push('value_per_accepted_usd', 'acceptance_rate', 'review_minutes_per_run');
  if (known(value) && i.review_minutes_per_run > 0) d.uses.push('review_cost_per_hour_usd');
  if (known(budget) && cost.monthly_usd.recommended > budget) d.choice = 'priced, over budget';
  else if (known(value) && d.per_accepted.status === 'known') d.choice = value >= d.per_accepted.usd ? 'pays for itself' : 'costs more than the stated value';
  else if (known(budget)) d.choice = 'priced, within budget';
  else if (known(value)) d.choice = 'priced, value not testable yet';
  else d.choice = 'priced, no budget or value given';
  d.alternatives.push(...candidates.filter((c) => c.model !== model && c.status === 'priced').map((c) => alt(`${MODELS[c.model]}: $${c.monthly_usd.recommended} a month`, c.excluded || 'not the chosen starting model; compare on your own cases')));
  return d;
}

// One evaluation of every rule, without flips.
function core(given, { prices, today }) {
  const gates = gatesFor(given);
  // An approval takes time, so 0 minutes under a gate is treated as not measured.
  const i = gates.length && given.review_minutes_per_run === 0 ? { ...given, review_minutes_per_run: null } : given;
  const preferred = preferredModel(i);
  const shape = chooseShape(i, preferred.id, prices, today);
  const route = shape.kind === 'code' ? { id: null, label: null, because: [] } : routeFor(i);
  const harness = harnessFor(i, shape, route);
  const batch = shape.kind !== 'code' && !shape.agentic && i.latency === 'within_24h' && !i.zero_retention_required && i.data_sensitivity !== 'regulated' && route.id.startsWith('first-party');

  let model = shape.kind === 'code' ? null : preferred.id;
  let steppedDown = null;
  let noneFits = false;
  let unsafeBudget = null;
  if (model && known(i.budget_per_month_usd)) {
    const ladder = ['claude-opus-5-6', 'claude-sonnet-5-6', 'claude-haiku-5-5'];
    noneFits = true;
    // Severe harm never drops below the model its harm requires.
    const allowed = i.harm.severity === 'severe' ? [model] : ladder.slice(ladder.indexOf(model));
    for (const id of allowed) {
      const c = costFor({ intake: i, shape, model: id, prices, today, batch });
      if (c.status !== 'priced') { noneFits = false; break; }
      if (i.harm.severity === 'severe' && c.monthly_usd.recommended > i.budget_per_month_usd) unsafeBudget = { needed: c.monthly_usd.recommended, model: MODELS[id] };
      if (c.monthly_usd.recommended <= i.budget_per_month_usd) {
        if (id !== model) steppedDown = MODELS[model];
        model = id;
        noneFits = false;
        break;
      }
    }
  }

  const risks = risksFor(i, shape);
  const team = teamDecision(i, shape, gates, risks);
  const mh = {
    model,
    harness: harness.name,
    route: route.id,
    choice: model ? `${MODELS[model]}, ${harness.name}, ${route.label}${unsafeBudget ? ' (budget does not cover a safe design)' : noneFits ? ' (no model fits the budget)' : ''}` : 'no model, your own code',
    because: model ? [...preferred.reasons, harness.because, ...route.because] : [harness.because],
    alternatives: model ? [...preferred.excluded, ...harness.alternatives] : [alt('any model', 'the rule can be written as code')],
    assumptions: model ? ['This is a starting candidate. Confirm it on your own real cases before relying on it.', 'Only Anthropic models are recommended, because only their pages were re-read for this version.', ...(i.existing_cloud === 'azure' ? ['Azure hosting was not compared. The official Microsoft page could not be opened when this was written.'] : []), ...(route.id === 'cloud platform regional endpoint' ? ['Retention and data terms on a cloud platform are set by that platform and your contract. Check them.'] : [])] : [],
    uses: model ? ['rules_expressible_in_code', 'steps_known', 'harm.severity', 'residency', 'zero_retention_required', 'latency', 'team_skills', 'budget_per_month_usd'] : ['rules_expressible_in_code'],
    stepped_down_from: steppedDown,
  };
  if (model && route.id === 'route to be confirmed') mh.alternatives.push(alt('a regional endpoint on another cloud (Amazon Bedrock or Google Cloud)', 'keeps data in the EU, but it is a second cloud to contract and run (E29, E39)'));
  if (model) {
    if (i.data_sensitivity === 'regulated') {
      mh.uses.push('data_sensitivity');
      mh.because.push(why('E44', 'data_sensitivity = regulated', 'Get a data agreement signed with the vendor or cloud platform before any regulated data is sent. For US health data that is a BAA.'));
    }
    if (steppedDown) {
      mh.because.push(why('E25', `budget_per_month_usd = ${i.budget_per_month_usd}`, `${steppedDown} is over budget at list price, so start lower and prove it passes.`));
      mh.alternatives.push(alt(steppedDown, 'over the stated monthly budget'));
    }
    if (model !== 'claude-fable-5-2') mh.alternatives.push(alt('Claude Fable 5.2', i.zero_retention_required ? 'requires 30-day data retention unless your organisation qualifies otherwise (E35)' : 'only if Opus 5.6 at higher effort still fails your real cases (E28)'));
  }

  const economics = economicsDecision(i, shape, model, batch, prices, today, route);
  if (unsafeBudget) economics.choice = 'budget does not cover a safe design';
  return {
    shape,
    gates,
    risks,
    unsafeBudget,
    decisions: {
      model_harness: mh,
      agent_team: team,
      context_memory: contextDecision(i, shape, wholeBaseCost(i, model, prices, today, batch), batch),
      skills_mcp: skillsDecision(i, shape),
      evaluation: evaluationDecision(i, shape),
      deployment: deploymentDecision(i, shape, harness, batch),
      economics,
    },
  };
}

// ---- flips: re-run the rules while changing one input at a time ----

const NUMERIC = {
  runs_per_month: [0, 100, 1000, 10000, 100000, 1000000],
  input_tokens_per_run: [100, 1000, 10000, 100000, 500000],
  output_tokens_per_run: [50, 500, 5000, 50000],
  parallel_subtasks: [0, 1, 2, 3, 5, 10],
  knowledge_pages: [0, 40, 400, 1000, 10000],
  external_systems: [0, 1, 2, 5, 10],
  budget_per_month_usd: [1, 10, 100, 1000, 10000, 100000],
  value_per_accepted_usd: [0.01, 0.1, 1, 10, 100, 1000],
  labelled_examples: [0, 10, 20, 50, 200],
  acceptance_rate: [0.05, 0.25, 0.5, 0.75, 0.95, 1],
  review_minutes_per_run: [0, 1, 5, 30, 120],
  review_cost_per_hour_usd: [0, 20, 60, 200, 1000],
};

export function variedInputs(schema) {
  const out = [];
  for (const [key, spec] of Object.entries(schema.properties)) {
    if (key === 'job') continue;
    if (key === 'harm') out.push({ name: 'harm.severity', values: spec.properties.severity.enum });
    else if (spec.enum) out.push({ name: key, values: spec.enum });
    else if (spec.type === 'boolean') out.push({ name: key, values: [false, true] });
    else out.push({ name: key, values: NUMERIC[key] || [], numeric: true, integer: [].concat(spec.type).includes('integer') });
  }
  return out;
}

export const readInput = (i, name) => (name === 'harm.severity' ? i.harm.severity : i[name]);
export function withInput(i, name, value) {
  return name === 'harm.severity' ? { ...i, harm: { ...i.harm, severity: value } } : { ...i, [name]: value };
}

// Smallest step from the current value that still produces the new choice.
function boundary(from, to, integer, gives) {
  let same = from;
  let changed = to;
  for (let n = 0; n < 40; n += 1) {
    const mid = integer ? Math.floor((same + changed) / 2) : Math.round(((same + changed) / 2) * 10000) / 10000;
    if (mid === same || mid === changed) break;
    if (gives(mid)) changed = mid;
    else same = mid;
  }
  return changed;
}

function computeFlips(intake, base, schema, context) {
  const cache = new Map();
  const run = (i) => {
    const key = JSON.stringify(i);
    if (!cache.has(key)) cache.set(key, core(i, context).decisions);
    return cache.get(key);
  };
  const flips = Object.fromEntries(DECISIONS.map((d) => [d, []]));
  const inputs = variedInputs(schema);
  for (const input of inputs) {
    const from = readInput(intake, input.name) ?? null;
    const values = input.values.filter((v) => v !== from);
    // Numbers: walk outward from the current value so the nearest change is found first.
    const groups = input.numeric && from !== null
      ? [values.filter((v) => v > from), values.filter((v) => v < from).reverse()]
      : [values];
    for (const id of DECISIONS) {
      const current = base[id].choice;
      const seen = new Set([current]);
      for (const group of groups) {
        for (const value of group) {
          const choice = run(withInput(intake, input.name, value))[id].choice;
          if (seen.has(choice)) continue;
          seen.add(choice);
          const to = input.numeric && from !== null
            ? boundary(from, value, input.integer, (v) => run(withInput(intake, input.name, v))[id].choice === choice)
            : value;
          flips[id].push({ input: input.name, from, to, newChoice: run(withInput(intake, input.name, to))[id].choice });
        }
      }
    }
  }
  const used = new Set(DECISIONS.flatMap((d) => flips[d].map((f) => f.input)));
  return { flips, inert: inputs.map((x) => x.name).filter((n) => !used.has(n)) };
}

function confidenceFor(decision, intake, contradictions, stale) {
  const staleUsed = [...new Set(decision.because.map((b) => b.evidenceId).filter((id) => stale.has(id)))];
  if (staleUsed.length) return { level: 'low', reason: `rests on evidence past its review date (${staleUsed.join(', ')})` };
  const clash = contradictions.find((c) => c.inputs.some((n) => decision.uses.includes(n)));
  if (clash) return { level: 'low', reason: clash.inputs.length === 1 ? `check this input: ${fieldWords(clash.inputs[0])}` : `your inputs conflict: ${clash.inputs.map(fieldWords).join(' and ')}` };
  if (decision.stepped_down_from) return { level: 'low', reason: `the budget moved the choice below ${decision.stepped_down_from} and nothing has been tested` };
  const unknown = decision.uses.filter((n) => readInput(intake, n) === null && !['budget_per_month_usd'].includes(n));
  if (unknown.length) return { level: 'low', reason: `unknown: ${unknown.map(fieldWords).join(', ')}` };
  if (decision.assumptions.length) return { level: 'medium', reason: 'rests on an assumption listed here' };
  return { level: 'high', reason: 'every input it uses is stated and its evidence is in date. It is still a starting decision until tested' };
}

// Buying is compared on what to check, never on product names or prices we have not read.
function buyFor(i, result) {
  const cost = result.decisions.economics.cost;
  const lookFor = ['It runs your own real cases before you pay, and gets them right often enough.', 'It says so when it cannot finish a case, instead of guessing.'];
  if (result.gates.length) lookFor.push('It stops for a person to approve before the step that matters, and records who approved.');
  if (result.risks.length) lookFor.push('It shows how instructions hidden in outside content are kept from triggering actions.');
  if (i.data_sensitivity === 'personal' || i.data_sensitivity === 'regulated' || i.residency !== 'any' || i.zero_retention_required) lookFor.push('It meets your rules for this data in writing: where it is stored, how long it is kept and who can read it.');
  if (i.external_systems > 0) lookFor.push(`It connects to the systems you need (${i.external_systems}) with permissions you can limit.`);
  lookFor.push('You can export your data and switch it off.');
  const compare = result.shape.kind === 'code' ? 'Its price is below the time it takes to write and keep the rule yourself.'
    : cost?.status === 'priced' ? `Its monthly price is below a build: about $${cost.monthly_usd.recommended} a month in model cost, plus your time to build, check and maintain it.`
      : 'Its monthly price is below the model cost once you have measured tokens, plus your time to build, check and maintain it.';
  return {
    option: 'buy a finished product',
    look_for: lookFor,
    wins_if: [
      'It gets your real cases right at least as often as a small prototype of your own.',
      compare,
      i.team_skills === 'none' ? 'Nobody on your team writes code, so a build would have no owner.' : 'Nobody on your team has time to own a build after it ships.',
    ],
  };
}

// Said first, whatever else the brief recommends.
function stopReason(i, economics, unsafeBudget) {
  const unsafe = unsafeBudget && `The budget does not cover a safe design. A wrong result here does severe harm, so the model is not downgraded: ${unsafeBudget.model} needs about $${unsafeBudget.needed} a month in model cost and your budget is $${i.budget_per_month_usd}. Raise the budget to that, lower the volume, or do not build it.`;
  return [unsafe, lossReason(i, economics)].filter(Boolean).join(' ') || null;
}

function lossReason(i, economics) {
  const { status, usd } = economics.per_accepted;
  if (status !== 'known' || !known(i.value_per_accepted_usd) || i.value_per_accepted_usd >= usd) return null;
  return `Do not build this on these numbers. One accepted result costs $${usd} and you value it at $${i.value_per_accepted_usd}. Keep doing it by hand or look for a ready-made product, unless a figure you typed is wrong.`;
}

function planFor(i, result, stop) {
  const { shape, decisions, gates, risks } = result;
  if (result.unsafeBudget) return [];
  const dep = decisions.deployment;
  const step = (stage, action, check) => ({ stage, command: stage ? `/architect-${stage}` : null, action, check });
  const steps = stop ? [step(null, 'Stop. Compare with doing it by hand and re-check the value, acceptance rate and review time.', 'The value of one accepted result is above its cost. If not, do not go on.')] : [];
  steps.push(step('frame', 'Write the job, who is harmed by a wrong result and what counts as accepted.', 'One sentence names an accepted result that two people would judge the same way.'));
  if (gates.length && shape.kind !== 'code') steps.push(step('frame', 'Decide how an urgent or dangerous case reaches a person at once, by a plain rule as well as by the model, without waiting in the approval queue.', 'A test urgent case reaches a named person while the queue is full.'));
  if (shape.kind !== 'code') steps.push(step('discover', 'Collect real inputs, their token counts and the failures you already see.', `At least ${EXAMPLES_MIN} real cases are saved with the expected result.`));
  if (gates.length || i.side_effects !== 'none') steps.push(step('flow', 'Draw the path, including who approves, what happens on refusal and how to undo.', gates.length ? 'The approval step sits before the action, not after it.' : 'Every write has an undo or a correction path.'));
  if (shape.kind !== 'code') {
    steps.push(step('decide', `Record ${decisions.model_harness.choice} as the starting choice, with its alternatives and what would change it.`, 'Each decision names its evidence and an owner.'));
    steps.push(step('cost', 'Replace assumptions with measured tokens and prices.', 'node scripts/check-roi.mjs docs/architecture passes.'));
  }
  if (gates.length || risks.length || i.data_sensitivity === 'personal' || i.data_sensitivity === 'regulated') steps.push(step('secure', `Write the trust boundary: what the system may read, write and send.${risks.length ? ' Put the check between reading and acting here.' : ''}`, risks.length ? 'A planted instruction in an outside email, page or upload cannot trigger an action.' : gates.length ? 'The design names where approval is enforced, outside the model.' : 'The design names what data is out of scope and what blocks it.'));
  steps.push(step('prove', `Build the tests before the system: ${decisions.evaluation.choice}.`, 'The tests fail on a deliberately wrong output.'));
  steps.push(step(null, `Build the smallest shape: ${decisions.agent_team.choice}.${shape.kind === 'team' ? ' Measure one agent first and add the team only if it does better.' : ''}${dep.pattern ? ` Read catalog pattern ${dep.pattern}.` : ''}${dep.template ? ` Start from ${dep.template.path}.` : ''}`, gates.length ? 'One real input passes the tests, and another test shows the action cannot run without approval.' : 'One real input runs end to end and passes the tests.'));
  steps.push(step('operate', `Deploy as: ${dep.choice} on ${dep.host}. Set alerts and a way to switch it off.`, 'You can switch it off and replay one failed run.'));
  steps.push(step('verify', 'Have someone who did not build it run the tests and the failure cases.', 'A dated receipt records the result.'));
  return steps.map((s, n) => ({ step: n + 1, ...s }));
}

export function decide(intake, { schema, evidence, prices, today = new Date().toISOString().slice(0, 10), flips = true }) {
  // A date that does not parse would make every staleness check pass.
  const parsed = new Date(`${today}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== today) throw new Error('today must be a real date, YYYY-MM-DD');
  const errors = validateIntake(schema, intake);
  if (errors.length) throw new Error(`invalid intake: ${errors.join('; ')}`);
  const i = { tokens_measured_on: 'single_call', acceptance_rate: null, review_minutes_per_run: null, review_cost_per_hour_usd: null, ...intake };
  const context = { prices, today };
  const result = core(i, context);
  const contradictions = findContradictions(i, result);
  const stop = stopReason(i, result.decisions.economics, result.unsafeBudget);
  const stale = new Set(evidence.evidence.filter((e) => e.review_by < today).map((e) => e.id));
  const computed = flips ? computeFlips(i, result.decisions, schema, context) : { flips: {}, inert: [] };
  const cited = new Set();
  for (const id of DECISIONS) {
    const d = result.decisions[id];
    d.confidence = confidenceFor(d, i, contradictions, stale);
    d.flips = computed.flips[id] || [];
    delete d.uses;
    for (const b of d.because) cited.add(b.evidenceId);
    // Ids named inline in reasons are cited too.
    for (const text of d.alternatives.map((a) => a.whyNot)) for (const m of text.matchAll(/E\d+/g)) cited.add(m[0]);
  }
  return {
    schema: 'ai-architect.decision.v1',
    generated_on: today,
    intake: i,
    do_not_build: stop,
    contradictions,
    human_gates: result.gates,
    risks: result.risks,
    buy: buyFor(i, result),
    decisions: result.decisions,
    plan: planFor(i, result, stop),
    inputs_that_changed_nothing: computed.inert,
    evidence: evidence.evidence.filter((e) => cited.has(e.id)).map((e) => ({ ...e, stale: stale.has(e.id) })),
    cannot_know: [
      'Whether any model is good enough at your task. Only a test on your own cases can show that.',
      'Your real token use, acceptance rate or review time beyond what you typed.',
      'Price changes after the price rows were read, or what a cloud platform or your contract charges.',
      'Whether the design meets a law or contract. Ask someone qualified.',
      'What happens when two inputs change at once. Flips vary one input at a time over a fixed set of values.',
    ],
  };
}
