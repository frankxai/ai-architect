# Architecture decision brief

Job: Research each new market across five independent angles and write a memo

Generated 2026-12-22 by rules, without a model. These are starting decisions to test, not proof.

## Summary

- Model and how it runs: Claude Opus 5.6, Claude Agent SDK in a process you operate, first-party API (confidence medium)
- Agent team: agent team (confidence medium)
- Context and memory: prompt only, plus a notes file (confidence high)
- Procedures and connectors: tools built into the agent, plus one written procedure (confidence high)
- Evaluation: automatic checks in code; a model grades only what code cannot judge (confidence high)
- Deployment: a process that keeps running until the job is done (confidence high)
- Operating economics: pays for itself (confidence medium)

## Model and how it runs

Choice: Claude Opus 5.6, Claude Agent SDK in a process you operate, first-party API

Confidence: medium. Reason: rests on an assumption listed here.

### Because

- Open-ended work starts on the model Anthropic recommends for most workloads. [steps known in advance: no; E27]
- The agent loop runs where you control it. [steps known in advance: no; E22]

### Alternatives

- Claude Managed Agents: in beta, and your team can run the loop itself (E24)
- Claude Fable 5.2: only if Opus 5.6 at higher effort still fails your real cases (E28)

### Assumptions

- This is a starting candidate. Confirm it on your own real cases before relying on it.
- Only Anthropic models are recommended, because only their pages were re-read for this version.

### What would change it (one input at a time, over tested values)

- steps known in advance from no to yes: Claude Haiku 5.5, direct API calls from your code, first-party API
- the rule can be written as code from no to yes: no model, your own code
- where data must stay from anywhere to the US: Claude Opus 5.6, Claude Agent SDK in a process you operate, first-party API with US-only inference
- where data must stay from anywhere to the EU: Claude Opus 5.6, Claude Agent SDK in a process you operate, Amazon Bedrock, regional endpoint
- where data must stay from anywhere to another region: Claude Opus 5.6, Claude Agent SDK in a process you operate, region to be confirmed
- the vendor may keep nothing from no to yes: Claude Sonnet 5.6, Claude Agent SDK in a process you operate, first-party API
- coding skill on the team from software engineering to none: Claude Opus 5.6, Claude Managed Agents (beta), first-party API
- monthly model budget in USD from unknown to 1: Claude Opus 5.6, Claude Agent SDK in a process you operate, first-party API (no model fits the budget)
- monthly model budget in USD from unknown to 10: Claude Haiku 5.5, Claude Agent SDK in a process you operate, first-party API

## Agent team

Choice: agent team

Confidence: medium. Reason: rests on an assumption listed here.

### Because

- Independent directions can run at the same time. [independent subtasks: 5; E10]
- The value per result covers the extra tokens. [value of one accepted result in USD: 50; E09]

### Alternatives

- one agent with tools: would work through independent directions one after another

### Assumptions

- The subtasks do not depend on each other or need one shared context (E11).
- Measure one agent on your 20 real cases first and keep the team only if it does better.

### What would change it (one input at a time, over tested values)

- harm from a wrong result from low to moderate: agent team, then a check of the result
- harm from a wrong result from low to severe: agent team, then a check of the result, with human approval
- what it changes or sends from nothing to changes that cannot be undone: agent team, with human approval
- input tokens per run from 20000 to 485001: one agent with tools
- steps known in advance from no to yes: several model calls side by side, run by your code
- the rule can be written as code from no to yes: plain code
- independent subtasks from 5 to 1: one agent with tools
- monthly model budget in USD from unknown to 1: one agent with tools
- value of one accepted result in USD from 50 to 10.1428: one agent with tools
- real cases with a known answer from 20 to 19: one agent with tools
- share of results accepted from 0.7 to 0.1419: one agent with tools
- review minutes per run from 5 to 32.9001: one agent with tools
- reviewer cost per hour in USD from 60 to 394.8005: one agent with tools

## Context and memory

Choice: prompt only, plus a notes file

Confidence: high. Reason: every input it uses is stated and its evidence is in date. It is still a starting decision until tested.

### Because

- The instructions and examples in the prompt are the context. [pages of reference material: 0; E03]
- A multi-step run writes its state to notes outside the context window. [steps known in advance: no; E14]

### Alternatives

- retrieval index: there is no reference material

### What would change it (one input at a time, over tested values)

- steps known in advance from no to yes: prompt only
- the rule can be written as code from no to yes: no model context
- pages of reference material from 0 to 1: whole knowledge base in the prompt, plus a notes file
- pages of reference material from 0 to 501: the agent looks up pages when it needs them, plus a notes file

## Procedures and connectors

Choice: tools built into the agent, plus one written procedure

Confidence: high. Reason: every input it uses is stated and its evidence is in date. It is still a starting decision until tested.

### Because

- Give the agent a few tools that do not overlap. [systems to read or write: 1; E15]
- Put the procedure in a skill. [systems to read or write: 1; E17]

### Alternatives

- MCP server: one system used by one agent needs no shared protocol

### What would change it (one input at a time, over tested values)

- steps known in advance from no to yes: code calls the systems
- the rule can be written as code from no to yes: none
- systems to read or write from 1 to 2: shared connectors (MCP servers) loaded when needed, plus one written procedure
- systems to read or write from 1 to 0: one written procedure (a skill), no connectors

## Evaluation

Choice: automatic checks in code; a model grades only what code cannot judge

Confidence: high. Reason: every input it uses is stated and its evidence is in date. It is still a starting decision until tested.

### Because

- Run the labelled cases on every change. [real cases with a known answer: 20; E20]

### Alternatives

- model grader for everything: slower, costs tokens and can vary between runs

### What would change it (one input at a time, over tested values)

- harm from a wrong result from low to severe: automatic checks in code; a model grades only what code cannot judge, with human review of samples
- the rule can be written as code from no to yes: code tests with expected outputs
- real cases with a known answer from 20 to 19: collect real failures first

## Deployment

Choice: a process that keeps running until the job is done

Confidence: high. Reason: every input it uses is stated and its evidence is in date. It is still a starting decision until tested.

### Because

- The agent loop needs a process that can outlive one web request. [steps known in advance: no; E22]

Where: Cloudflare.

Closest catalog pattern: catalog/patterns/grounded-research-desk.json

Deploy template: templates/deploy/durable-worker. A dry-run lab with an in-memory queue. Jobs are lost on restart; it shows the shape and is not production code.

### Alternatives

- a function that ends with the web request: a run of unknown length can outlast the request

### What would change it (one input at a time, over tested values)

- steps known in advance from no to yes: a service that responds to each request
- the rule can be written as code from no to yes: scheduled job or function
- coding skill on the team from software engineering to none: hosted agent sessions (Claude Managed Agents, beta)

## Operating economics

Choice: pays for itself

Confidence: medium. Reason: rests on an assumption listed here.

### Because

- Monthly cost uses list price and 15 pass(es) per run: about 15x: Anthropic data for its research system relative to chat, not measured on your workload. [runs per month: 200; E08]

- Model cost per month, USD: low 420, base 420, high 600
- Arithmetic: 200 runs x 15 x (20000 / 1e6 x $4 + 3000 / 1e6 x $20) = $420
- low: same as base: batch is not available to this design
- base: list price
- high: every rejected run repeated until accepted: base / acceptance rate 0.7
- Price rows read 2026-12-22: https://platform.claude.com/docs/en/about-claude/pricing
- Cost per accepted result: $10.1429. ($2.1 + $5) / 0.7 = $10.1429
- Break-even value per accepted result: $10.1429
- Monthly value minus model and review cost: $5580
- List price. Claude Haiku 5.5: $0.1 in, $0.5 out per million tokens (read 2026-12-22; prompts over 100,000 tokens cost more)
- List price. Claude Sonnet 5.6: $2 in, $10 out per million tokens (read 2026-12-22)
- List price. Claude Opus 5.6: $4 in, $20 out per million tokens (read 2026-12-22)
- List price. Claude Fable 5.2: $8 in, $40 out per million tokens (read 2026-12-22)
- Not compared, price row out of date: GPT-5.6 Terra
- Not compared, price row out of date: GPT-5.6 Luna
- Not compared, price row out of date: Gemini 3.5 Flash

### Alternatives

- Claude Haiku 5.5: $10.5 a month: not the chosen starting model; compare on your own cases
- Claude Sonnet 5.6: $210 a month: not the chosen starting model; compare on your own cases
- Claude Fable 5.2: $840 a month: not the chosen starting model; compare on your own cases

### Assumptions

- about 15x: Anthropic data for its research system relative to chat, not measured on your workload
- No prompt caching is assumed, so a cached design costs less. Review time and hosting are not in the model budget.

### What would change it (one input at a time, over tested values)

- the rule can be written as code from no to yes: no model cost
- monthly model budget in USD from unknown to 1: priced, over budget
- value of one accepted result in USD from 50 to 7.9428: costs more than the stated value
- share of results accepted from 0.7 to 0.1111: costs more than the stated value
- review minutes per run from 5 to 34.4401: costs more than the stated value
- reviewer cost per hour in USD from 60 to 413.2805: costs more than the stated value

## Buy a finished product instead

Compare this with building before you start. No product is named or priced here.

### What to look for

- It runs your own real cases before you pay, and gets them right often enough.
- It says so when it cannot finish a case, instead of guessing.
- It connects to the systems you need (1) with permissions you can limit.
- You can export your data and switch it off.

### What would make it win

- It gets your real cases right at least as often as a small prototype of your own.
- Its monthly price is below a build: about $420 a month in model cost, plus your time to build, check and maintain it.
- Nobody on your team has time to own a build after it ships.

## Inputs that changed no choice

reads content written by outsiders, runs per month, output tokens per run, what the tokens were measured on, how often the material changes, how long the requester can wait, most sensitive data, cloud in use. They can still change the cost figures.

## Implementation plan

The /architect commands run in order and stop at a failed check. Mark a stage you do not need as SKIPPED with a reason.

- 1. /architect-frame: Write the job, who is harmed by a wrong result and what counts as accepted. Check: One sentence names an accepted result that two people would judge the same way.
- 2. /architect-discover: Collect real inputs, their token counts and the failures you already see. Check: At least 20 real cases are saved with the expected result.
- 3. /architect-decide: Record Claude Opus 5.6, Claude Agent SDK in a process you operate, first-party API as the starting choice, with its alternatives and what would change it. Check: Each decision names its evidence and an owner.
- 4. /architect-cost: Replace assumptions with measured tokens and prices. Check: node scripts/check-roi.mjs docs/architecture passes.
- 5. /architect-prove: Build the tests before the system: automatic checks in code; a model grades only what code cannot judge. Check: The tests fail on a deliberately wrong output.
- 6. Build the smallest shape: agent team. Measure one agent first and add the team only if it does better. Read catalog pattern grounded-research-desk. Start from templates/deploy/durable-worker. Check: One real input runs end to end and passes the tests.
- 7. /architect-operate: Deploy as: a process that keeps running until the job is done on Cloudflare. Set alerts and a way to switch it off. Check: You can switch it off and replay one failed run.
- 8. /architect-verify: Have someone who did not build it run the tests and the failure cases. Check: A dated receipt records the result.

## Evidence

- E03: A single well-fed model call is enough for many applications. "optimizing single LLM calls with retrieval and in-context examples is usually enough" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/building-effective-agents
- E08: In Anthropic data, agents used about 4x and multi-agent systems about 15x the tokens of chat. "agents typically use about 4× more tokens than chat interactions, and multi-agent systems use about 15× more tokens than chats" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/multi-agent-research-system
- E09: Multi-agent systems need tasks valuable enough to pay for the extra tokens. "multi-agent systems require tasks where the value of the task is high enough to pay for the increased performance" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/multi-agent-research-system
- E10: Multi-agent research excels at breadth-first queries with independent directions. "excel especially for breadth-first queries that involve pursuing multiple independent directions simultaneously" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/multi-agent-research-system
- E14: Agents keep long-running state in notes outside the context window. "the agent regularly writes notes persisted to memory outside of the context window" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/effective-context-engineering-for-ai-agents
- E15: Too many or overlapping tools distract agents. "Too many tools or overlapping tools can also distract agents from pursuing efficient strategies." Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/writing-tools-for-agents
- E17: A skill is loaded in levels, so a written procedure costs little context until used. "This metadata is the first level of progressive disclosure" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills
- E20: Prefer deterministic graders, use model graders only where needed, and add human checks. "We recommend choosing deterministic graders where possible, LLM graders where necessary or for additional flexibility, and using human graders judiciously" Read 2026-12-22, review by 2027-06-22. https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- E22: The Agent SDK runs the agent loop in a process you operate. "in a process you operate" Read 2026-12-22, review by 2027-03-22. https://code.claude.com/docs/en/agent-sdk/overview.md
- E24: Claude Managed Agents is in beta. "Claude Managed Agents is in beta." Read 2026-12-22, review by 2027-03-22. https://platform.claude.com/docs/en/managed-agents/overview.md
- E27: Anthropic suggests starting with Opus 5.6 for most workloads. "for most workloads" Read 2026-12-22, review by 2027-03-22. https://platform.claude.com/docs/en/models/overview.md
- E28: Fable 5.2 is for demanding work, or when evals on Opus 5.6 still fall short. "or when your evals on Claude Opus 5.6 at higher effort still fall short" Read 2026-12-22, review by 2027-03-22. https://platform.claude.com/docs/en/models/overview.md

## What this brief cannot know

- Whether any model is good enough at your task. Only a test on your own cases can show that.
- Your real token use, acceptance rate or review time beyond what you typed.
- Price changes after the price rows were read, or what a cloud platform or your contract charges.
- Whether the design meets a law or contract. Ask someone qualified.
- What happens when two inputs change at once. Flips vary one input at a time over a fixed set of values.
