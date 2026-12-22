**Build a quote drafter, not an autonomous agent. A person approves every quote.** First spend a day or two checking whether solar design software (such as Aurora Solar or OpenSolar) already does this. If one handles your real enquiries well, buy it.

## What to build
1. **Model reads the bill** and extracts annual usage, tariff and billing period.
2. **Model reviews the photos** and notes roof type, obstructions, shading and missing views.
3. **Person confirms panel count and layout.** Don't rely on the model to measure a roof from photos.
4. **Code calculates the price** from your spreadsheet. The model never does the pricing.
5. **Code checks the result, then a second model pass** compares it with the bill and photos.
6. **Your estimator edits and approves**, then sends it.

## Model and cost
**Claude Sonnet 5.6**, called directly through the API. It costs $2 per million input tokens and $10 per million output tokens.

I assumed 20,000 input and 2,000 output tokens per pass, with two passes. That is about $0.12 a quote, or **about $30 a month** for 250. Measure real enquiries, as photo size and count change this. The figure excludes hosting, any roof-imagery service, developer time and review time.

If review takes 10 minutes instead of 45, you save about 146 hours a month. That 10 minutes is my guess, so time it.

## Safety limits
- Nothing goes to a customer without approval.
- Unreadable bill, missing roof view or uncertain reading: flag it, don't guess.
- Treat uploads as untrusted. The model gets no ability to send, edit prices or access other customers.
- Quotes are subject to a site survey, including roof structure and electrics.
- Bills and photos are personal data: restrict access, set a deletion date and update your privacy notice.
- Set a monthly spend alert (say $100) and keep a manual fallback.

## Next steps
1. Collect 30 past enquiries with their final quotes, including awkward roofs and poor photos, and any corrections made after site visits.
2. Agree what "good enough" means, for example: usage extracted correctly, panel count within an agreed margin, price matching the spreadsheet.
3. Have your developer prototype steps 1, 2 and 4 and run those 30 cases. Record tokens, errors and review time.
4. Try the bought product on the same cases and compare.
5. If it passes, run it alongside your current process for two weeks before relying on it.

I also assumed a wrong quote causes moderate harm, such as lost margin or an awkward correction, rather than anything severe. Tell me if that's wrong.