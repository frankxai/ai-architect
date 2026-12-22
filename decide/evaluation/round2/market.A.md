**Don't build an agent team. Test an off-the-shelf research tool first, and build only a small script if that falls short.**

**Is it worth it?**
Four two-week cycles are about 8 working weeks, or roughly €20,000 of salary a year. If automation halves that, you free about €10,000 of the lead's time. That justifies a few developer days, but not a multi-agent system you have to maintain. The bigger gain may be a better memo, since the lead gets more time to think.

**What to build, if the test falls short**
- One research prompt and memo template, run once per market, five runs in parallel.
- Each run gets last quarter's memo and reports **what changed**, with a source link and date for every claim.
- The lead checks the claims and writes the cross-market conclusions.
- No orchestrator and no agents talking to each other.

Allow 3–5 developer days, about €2,000–3,000 at an assumed €600 a day, plus about a day per quarter of upkeep.

**Model**
Start with Claude Sonnet 5.6. Run one market on Opus 5.6 as well, and switch only if the lead sees a clear difference.

**Running cost**
My assumptions are 1.5 million input and 50,000 output tokens per memo, at $3 and $15 per million, plus search fees. That is about $6 a memo, or **about $10 a month** on average. With reruns and testing, expect under $50. Check current prices; developer upkeep will cost far more than the model.

**Safety limits**
- Public sources only. No logins, paywall workarounds or collecting personal data.
- No confidential strategy or internal figures in prompts or searches unless your data terms allow it.
- Treat web pages as untrusted, since they can contain instructions aimed at the model. Give it search and read access only: no email, internal drives or code execution.
- Cap searches and tokens per run, and set a $50 monthly spending limit.
- Nothing goes to the board until the lead has opened the sources behind key claims.
- Mark unverified or conflicting information instead of filling gaps.

**Next steps**
1. Ask the lead where the two weeks go: finding information, checking it, interviews or writing. If it is mostly interviews or judgement, stop here.
2. This week, pick one market and run last quarter's question through a research tool you can get now.
3. Have the lead compare it with their own memo: missed points, wrong claims, and time needed to make it board-ready.
4. Proceed if it saves at least half the time on that market with no serious errors surviving their check.
5. Before the next board meeting, run all five alongside the lead's usual process for the important claims, and log hours.
6. Build the script only if copying, formatting or quarter-to-quarter comparison is still a real burden.
