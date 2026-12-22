**Recommendation:** build a **read-only investigator** and leave restarts out for now. First spend two weeks trialling the AI investigation feature from your observability or incident vendor (Datadog, PagerDuty and incident.io have offered these). Buy if it matches your own prototype and the price is reasonable; I haven't checked current features or pricing.

**What to build**
- An alert triggers one agent (Claude Agent SDK, running on infrastructure you control).
- It gets read-only access to logs, metrics and deploy history, plus a short written runbook.
- A second pass checks that each claim is backed by a log line, graph or commit.
- It posts to the incident channel: likely cause, evidence, confidence, what it couldn't check and a suggested fix. "I don't know" is an acceptable answer.

Skip multi-agent teams and search indexes until testing shows a need.

**Model:** Claude Opus 5.6. Try Sonnet 5.6 on the same tests; keep it if it's as accurate.

**Monthly model cost: about $130**

This assumes 60 incidents, with 500k input and 10k output tokens each in total, including the check. Opus 5.6 is $4 input and $20 output per million tokens, with no caching discount assumed.

| Tokens per incident (input / output) | Per month |
|---|---|
| 200k / 5k | $54 |
| 500k / 10k | $132 |
| 2M / 30k | $516 |

These sizes are guesses, so measure them. Hosting and engineering time are extra, and will likely matter more. The most you can recover is about 60 engineer-hours a month, if the whole hour disappears.

**Safety limits**
- Read-only credentials, enforced by the systems themselves.
- Treat log text as untrusted, since outsiders can plant instructions in it.
- Redact secrets and personal data before the model sees them.
- Cap time, tool calls and spend per incident.
- On-call can switch it off, and it never blocks normal paging.

**Restarts, later:** only after it has proven accurate. Allow named stateless services only, require a human click, limit to one restart per service per hour, and log everything. A restart can destroy diagnostic evidence, so capture that first.

**Next steps**
1. Name an owner.
2. Collect 20–50 past incidents with their confirmed causes, including only data available at alert time.
3. Set the pass bar now, for example: right cause in 60% of cases, and few confident wrong answers.
4. Run the vendor and a thin prototype on those cases.
5. Run the winner alongside on-call for a month and measure minutes saved.

**My assumptions:** wrong answers cause moderate harm, logs are internal data, there's no data residency requirement, and you connect three systems. If logs contain regulated data, revisit the design before sending anything.

**What observability, deploy and cloud tools do you use?** That decides which vendor to trial and how hard the build is.