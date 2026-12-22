**Build it, but don't let it write to payroll on its own.** It should read each email and propose changes; a person approves them; ordinary code then imports them. A wrong entry means wrong pay, tax or social insurance, and emails from outside can contain instructions that mislead an AI.

**Check before building**
- Does your payroll software (DATEV, for example) or a ready-made product already handle this intake? Buying beats owning code without a developer.
- Is there a supported import or API? If not, have the tool produce an import file or checklist. Avoid screen-clicking bots.
- Could clients use a standard form? That removes much of the problem without AI.

**What to build**
1. Collect emails and attachments from one mailbox.
2. The model extracts client, employee, change type, amount and effective date.
3. A second model pass checks this against the email.
4. Code validates employee IDs, dates and amounts.
5. A reviewer sees the source beside the proposed change and approves it.

**Model:** Claude Opus 5.6 through Amazon Bedrock in an EU region (confirm availability). Test a cheaper model later against the same examples.

**Monthly model cost: about $80.** This assumes 700 emails, two passes, 5,000 input and 1,000 output tokens per pass, $5/$25 per million input/output tokens, plus 10% for regional hosting. The prices are my unverified assumption, and large attachments could multiply the cost.

Other costs, roughly estimated: €10,000–35,000 to build, plus hosting and maintenance. Review at 2 minutes per email is about 23 hours a month.

**Safety limits**
- No automatic writes, payments or outgoing emails.
- Bank detail changes are confirmed by phone using a known number.
- Unknown senders, unmatched employees, unclear dates and unusual amounts are flagged.
- Keep an audit log, block duplicates and set a spending cap.
- Minimise stored data and set deletion periods.

**Germany:** Before real data goes in, involve your data protection officer or a lawyer. You need processing agreements (GDPR Art. 28), client authorisation for subprocessors and probably an impact assessment. Sick days are health data (Art. 9). If professional secrecy applies (§203 StGB), check that too.

**Next steps**
1. This week: time the current work and confirm the import route.
2. Label 100–200 past emails with the correct changes, including awkward ones, in an approved environment.
3. Hire a developer for a two-week trial that cannot write to payroll.
4. Set pass marks beforehand, for example no missed changes unflagged and at least 95% of fields correct.
5. Run one full payroll cycle in parallel with 5–10 clients, then decide.

Is your firm a tax advisory practice, and which payroll software do you use? Both could change this plan.
