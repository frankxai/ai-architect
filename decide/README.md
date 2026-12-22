# Decision brief

## Problem

A founder or architect has to choose a model and harness, an agent shape, a context approach, tools, an evaluation, a deployment and a budget before building. The nine `/architect` stages do this inside a repository over days. This is the ten-minute first pass: seven starting decisions, each with its evidence, alternatives and the facts it rests on.

## The product

The product is this brief as a tool an assistant calls (`decision_brief` in the MCP server). The assistant talks to the person, fills the intake and explains the result. The rules supply dated prices, repeatable decisions, safety gates and computed flips. `workbench.html` is only a viewer of the same brief.

## Run

```bash
node decide/cli.mjs intake.json                  # brief as Markdown on stdout
node decide/cli.mjs intake.json --out brief/     # brief.md, brief.html, brief.json
node decide/build.mjs                            # rebuild workbench.html after any change here
npm run decide:test
```

Or open `workbench.html` from disk. It works offline and sends nothing anywhere. The MCP server has the same engine as `decision_brief`.

The intake fields are in `intake.schema.json`. Use `null` for a number you do not know. A worked example with real output is in `examples/`, produced from `cases/04-research-independent-subtasks.json`.

## How it decides

- Shape ladder: plain code, one model call (or parallel calls in code), a second pass that checks the first, one agent with tools, a team of agents. It stops at the simplest one that fits.
- No team with fewer than 20 real cases, because there is nothing to measure one agent against. With 20 or more, the plan still says to measure one agent first.
- Severe harm never drops below the model its harm requires. If the budget cannot pay for that design, the brief says so, names the amount and gives no build plan.
- Budget and value checks use the price of the mode recommended (batch where batch).
- Content from outsiders plus the power to change or send adds a check between reading and acting, and names prompt injection.
- Buying a finished product is compared in its own section, with no product names or prices.
- Azure hosting is not compared: learn.microsoft.com was refused by the network on 22 December 2026. An Azure user with EU data is told the route is not chosen.
- An irreversible action, or severe harm, adds a human approval gate.
- Flips are computed. The engine changes one input at a time over its enum values or a fixed set of numbers, re-runs the rules and reports what changed. For numbers it searches for the nearest value that gives the new choice.
- An approval costs time, so 0 review minutes under a gate counts as unknown, not free.
- When one accepted result costs more than the stated value, the brief says "Do not build" first and the plan starts with a stop.
- Reference pages go in the prompt up to about 500 pages, unless reading them on every run already costs more than the budget. Then it looks up only the relevant pages.
- Regulated data is never sent to batch, and the brief asks for a signed data agreement first.
- A missing token count gives "unknown" with the formula, what to measure, list prices and three example sizes marked as not the user's measurement.
- The MCP result is kept under 30,000 characters. Larger results were moved to a file that a caller without file access never read.
- Confidence is low when evidence is past its review date, inputs conflict, a needed number is unknown or the budget forced an untested model; medium when the rule carries an assumption; otherwise high. It is a label on the inputs and evidence, not a measured accuracy.

## Data

- `evidence.json`: each rule's claim, a short quote, its URL, the date read and a review date (90 days for product docs, 6 months for engineering posts and the MCP spec; our policy). Re-read the page before moving a date.
- `../prices/prices.json`: a row older than 90 days is not used.

## Limits

- Only Anthropic models are recommended. The OpenAI and Google pricing hosts were refused by the network on 22 December 2026, so those rows keep their August date and are listed as out of date. Vector store, function, storage and workflow rows were not re-read either.
- The MCP specification quote was read from the official repository on GitHub, not from modelcontextprotocol.io.
- The 4x and 15x token figures are Anthropic's own data for its agents relative to chat. Measure yours.
- Some thresholds are our judgement and are labelled as assumptions: MCP servers from two systems up, a checking call the size of the first call.
- Economics cover model tokens only: no caching, hosting or build cost.
- Flips change one input at a time. Two changes together are not tested.
- Cases in `cases/` check that the rules do what was written down first. They do not show the advice is right for a real project. No project outcome has been measured.

## Blind comparison, 22 December 2026

`evaluation/run.sh <round-dir>` asks Claude Sonnet each prompt alone and again with the tool attached, then Claude Opus judges the pair in shuffled, unlabelled order. Six new requests per round, one run and one judge each. Prompts, answers and verdicts are in `evaluation/round1` to `round3`. The brief changed between rounds.

| Overall winner | With the tool | Alone | Tie |
|---|---|---|---|
| Round 1 | 3 | 3 | 0 |
| Round 2 | 3 | 3 | 0 |
| Round 3 | 4 | 2 | 0 |
| All 18 | 10 | 8 | 0 |

| All 18, by criterion | With the tool | Alone | Tie |
|---|---|---|---|
| Right decision | 5 | 7 | 6 |
| Correct prices | 15 | 1 | 2 |
| Assumptions stated | 15 | 1 | 2 |
| Safety boundaries | 4 | 9 | 5 |
| Usable next step | 4 | 11 | 3 |

What this supports: with the tool, answers carry current prices and state their assumptions. It does not support a claim of better decisions. 10 against 8 is no real difference at this sample size. The assistant alone was judged better on next steps and safety limits (often it sets a pass mark and a hard spend cap, which the brief does not). The judge is a Claude model, saw the price list, and may guess which answer used the tool. In round 2 at least one tool result was probably cut off.

## Maintenance owner

Frank Riemer; change here, not in copies.
