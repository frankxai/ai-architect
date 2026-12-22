**Build a small read-only investigator. Don't let it restart anything yet.**

First, spend a few days checking whether your observability or paging vendor already offers this. If it covers your logs, metrics and deploys, trial that instead.

**What to build**
- An alert triggers it. It pulls logs, metrics, recent deploys and config changes, plus runbooks.
- Within minutes it posts to the incident channel: likely cause, evidence links, what it ruled out, and a suggested next step. "I don't know" is an acceptable answer.
- Use the Claude Agent SDK with a few narrow query tools. Skip multi-agent setups and vector databases.

**Model:** Claude Sonnet 5.6. Run Opus 5.6 on the same past incidents and switch only if it finds noticeably more causes.

**Monthly cost (rough estimate)**
- Model: $60–200, assuming about 600k input and 20k output tokens per incident, at $3/$15 per million. Check current prices; noisy alerts will raise the total.
- Hosting: about $50–100.
- Upkeep: 1–2 engineer-days, likely the biggest cost.
- Building: about 2–4 engineer-weeks.

You lose about 60 hours a month now. Saving half would return 30 hours, worth about $3,000 at an assumed $100/hour.

**Safety limits**
- Read-only credentials, enforced by permissions rather than the prompt.
- Treat log text as untrusted, since it can contain instructions aimed at the model. No open web access or arbitrary shell.
- Redact secrets and customer data before they reach the model, and confirm your data terms allow the rest.
- Cap each incident at about $5 and 10 minutes.
- Paging works as usual if the agent fails.
- Log every query and conclusion.

**Restarts, later**
A restart can destroy evidence or worsen an overload. Consider it only after a few months of good results:
- Only listed stateless services
- A human clicks to approve
- Diagnostics captured first
- One attempt per incident, then escalate

**Next steps**
1. Collect 30 past incidents with known causes. Note where the hour actually went.
2. Build against 20; hold back 10 for testing.
3. Proceed if it names the right cause in at least 6 of those 10 and rarely sounds confident when wrong.
4. Run it live alongside on-call for a month. Have them rate each report.
5. Keep it if median time to start fixing drops from about 60 minutes to under 30.

If step 1 shows most incidents are a few repeat failures, fix those and write scripts for them. That may beat any agent.
