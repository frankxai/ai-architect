**Build a small assistant that drafts changes for a person to approve. Don't let it update payroll on its own.** A misread bonus or leaving date means wrong pay and corrections.

**First (one week):** ask your payroll vendor (DATEV, if that's you) what import interfaces and client self-service portals it already offers. Clients entering changes in a standard form may remove much of the problem.

**What to build for the rest**
1. Reads a dedicated payroll mailbox, including PDF and Excel attachments.
2. Extracts client, employee, change type, amount and effective date.
3. Checks these against payroll master data.
4. Shows each proposal beside the source text for one-click approval or correction.
5. Sends approved changes through the official import or API.

**Model:** Claude Sonnet 5.6, run in an EU region through AWS Bedrock or Google Vertex AI. Confirm it is offered in your region. Test the cheaper Haiku 5.5 on the same emails.

**Rough cost** (planning assumptions, not quotes)

| Item | Estimate |
|---|---|
| Build, 20–35 developer days | €15,000–35,000 once |
| Model usage, 700 emails | under €100/month |
| Hosting and logging | €50–150/month |
| Developer maintenance | €300–800/month |

If it saves 4 minutes per email, that is about 47 hours a month.

**Safety limits**
- Nothing enters payroll without human approval.
- Bank details: never taken from email alone; confirm by phone on a known number.
- Unknown senders, or senders asking about another client's staff, are blocked.
- Unclear, conflicting or unusually large changes are flagged, never guessed.
- Email text is treated as data, not instructions. The assistant cannot send mail or run payroll.
- Log who approved what, and set deletion periods.

**Legal, before any real data**
- Sign a data processing agreement (GDPR Art. 28) with each provider, and check your client contracts allow these subprocessors.
- Sick days are health data (Art. 9). Extract only dates, never diagnoses.
- Expect to need a data protection impact assessment.
- If you are a tax advisory firm, professional secrecy (§203 StGB, §62a StBerG) adds duties for outside providers, including the developer.

**Next steps**
1. Ask your payroll vendor about imports and portals.
2. Have your data protection officer or a lawyer review the plan.
3. Count one month of emails by change type and time the retyping.
4. Hire a developer with payroll-interface experience for a 5-day trial on 100 past emails, once step 2 clears it.
5. Go ahead only if extraction is accurate enough that checking is clearly faster than typing. Agree that threshold beforehand.
6. Run alongside your current process for one payroll cycle, starting with five clients.
