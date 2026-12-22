// Monthly model cost from sourced price rows, with the arithmetic shown.
// Pure: runs in Node and in a browser. A missing input yields "unknown", never a guess.

export const MODELS = {
  'claude-haiku-5-5': 'Claude Haiku 5.5',
  'claude-sonnet-5-6': 'Claude Sonnet 5.6',
  'claude-opus-5-6': 'Claude Opus 5.6',
  'claude-fable-5-2': 'Claude Fable 5.2',
};
export const PRICE_MAX_AGE_DAYS = 90; // same limit as scripts/check-roi.mjs

export const FORMULA = 'monthly model cost = runs per month x passes x (input tokens / 1,000,000 x input price + output tokens / 1,000,000 x output price)';
export const PER_ACCEPTED_FORMULA = 'cost per accepted result = (model cost per run + review minutes / 60 x reviewer cost per hour) / acceptance rate';

export const known = (v) => v !== null && v !== undefined;
const money = (v) => Math.round(v * 10000) / 10000;

export function daysBetween(from, to) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}

/** How many model passes one run costs, and where that figure comes from. */
export function passes(shape, intake) {
  if (shape.kind === 'code') return { factor: 0, label: 'no model call', evidenceId: 'E02' };
  if (intake.tokens_measured_on === 'whole_run') {
    return { factor: 1, label: 'your tokens were measured on the whole run, so no multiplier is applied' };
  }
  const agentFactor = { factor: 4, evidenceId: 'E08', label: 'about 4x: Anthropic data for its own agents relative to chat, not measured on your workload' };
  const parallel = intake.parallel_subtasks >= 2 ? intake.parallel_subtasks : 1;
  if (shape.kind === 'single') return { factor: parallel, label: parallel > 1 ? `${parallel} parallel calls; assumes each uses your single-call tokens` : 'one model call' };
  if (shape.kind === 'checker' && !shape.agentic) return { factor: parallel + 1, label: `${parallel} call(s) to do the work and one to check it; assumes each uses your single-call tokens` };
  if (shape.kind === 'agent') return agentFactor;
  if (shape.kind === 'checker') return { factor: 5, evidenceId: 'E08', label: `${agentFactor.label}; plus one checking call, assumed the size of your single call` };
  const extra = shape.checker ? 1 : 0;
  return { factor: 15 + extra, evidenceId: 'E08', label: `about 15x: Anthropic data for its research system relative to chat, not measured on your workload${extra ? '; plus one checking call' : ''}` };
}

/** Price per 1M tokens for a model, or the reason there is none. */
export function priceFor(prices, model, promptTokens, today) {
  const pick = (direction) => prices.rows.find((r) => r.model === model && r.direction === direction
    && (r.max_prompt_tokens === undefined || promptTokens <= r.max_prompt_tokens)
    && (r.min_prompt_tokens === undefined || promptTokens >= r.min_prompt_tokens));
  const input = pick('input');
  const output = pick('output');
  if (!input || !output) return { error: 'no price row' };
  const oldest = [input.retrieved_at, output.retrieved_at].sort()[0];
  if (daysBetween(oldest, today) > PRICE_MAX_AGE_DAYS) return { error: `price row is stale (retrieved ${oldest}); re-read it before using it` };
  return { input: input.unit_price, output: output.unit_price, retrieved_at: oldest, source_url: input.source_url };
}

/** Cost of one model for this intake. Returns null fields only as the string "unknown". */
export function costFor({ intake, shape, model, prices, today, batch }) {
  const missing = [];
  if (!known(intake.runs_per_month)) missing.push('runs_per_month');
  if (!known(intake.input_tokens_per_run)) missing.push('input_tokens_per_run');
  if (!known(intake.output_tokens_per_run)) missing.push('output_tokens_per_run');
  if (missing.length) return { model, status: 'unknown', missing };
  const mult = passes(shape, intake);
  // Haiku 5.5 is priced by the prompt length of one request.
  const promptTokens = intake.input_tokens_per_run;
  const price = priceFor(prices, model, promptTokens, today);
  if (price.error) return { model, status: 'unpriced', reason: price.error };
  const geo = intake.residency === 'us' ? 1.1 : 1;
  const perRun = (intake.input_tokens_per_run * price.input + intake.output_tokens_per_run * price.output) / 1e6 * mult.factor * geo;
  const base = perRun * intake.runs_per_month;
  const rate = intake.acceptance_rate;
  const low = batch ? base * 0.5 : base;
  const high = known(rate) ? base / rate : base;
  const geoText = geo === 1 ? '' : ' x 1.1 (US-only inference)';
  // The mode the brief recommends is what budget and value checks use.
  const modeFactor = batch ? 0.5 : 1;
  return {
    model,
    status: 'priced',
    mode_factor: modeFactor,
    per_run_usd: money(perRun),
    monthly_usd: { low: money(low), base: money(base), high: money(high), recommended: money(base * modeFactor) },
    band: {
      low: batch ? 'batch price, 50% off list (E32)' : 'same as base: batch is not available to this design',
      base: 'list price',
      high: known(rate) ? `every rejected run repeated until accepted: base / acceptance rate ${rate}` : 'same as base: no acceptance rate given',
    },
    arithmetic: `${intake.runs_per_month} runs x ${mult.factor} x (${intake.input_tokens_per_run} / 1e6 x $${price.input} + ${intake.output_tokens_per_run} / 1e6 x $${price.output})${geoText} = $${money(base)}`,
    price,
    passes: mult,
  };
}

/** Cost per accepted result, break-even value and monthly net for the chosen model. */
export function perAccepted(intake, cost) {
  const missing = [];
  if (cost && cost.status !== 'priced') missing.push(...(cost.missing || ['a current price row']));
  if (!known(intake.acceptance_rate)) missing.push('acceptance_rate');
  const minutes = intake.review_minutes_per_run;
  if (!known(minutes)) missing.push('review_minutes_per_run');
  else if (minutes > 0 && !known(intake.review_cost_per_hour_usd)) missing.push('review_cost_per_hour_usd');
  if (missing.length) return { status: 'unknown', missing, formula: PER_ACCEPTED_FORMULA };
  const modelCost = cost ? cost.per_run_usd * cost.mode_factor : 0;
  const review = minutes > 0 ? (minutes / 60) * intake.review_cost_per_hour_usd : 0;
  const value = (modelCost + review) / intake.acceptance_rate;
  const out = {
    status: 'known',
    usd: money(value),
    break_even_value_usd: money(value),
    arithmetic: `($${money(modelCost)} + $${money(review)}) / ${intake.acceptance_rate} = $${money(value)}`,
  };
  if (known(intake.value_per_accepted_usd) && known(intake.runs_per_month)) {
    out.monthly_net_usd = money(intake.runs_per_month * (intake.acceptance_rate * intake.value_per_accepted_usd - modelCost - review));
  }
  return out;
}
