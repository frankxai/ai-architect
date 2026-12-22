I have the cost figures, so here is the recommendation.

**Build a narrow pipeline, not an autonomous agent.** First spend a day checking whether your property system or an add-on already does this; buy it if it passes the tests below.

**Flow**
1. **On arrival, before any AI:** send an auto-reply with the gas emergency number and "don't wait for email" advice. Keyword rules (gas, smell, ceiling, flood, sparks) page an on-call person, 24/7.
2. **First model pass:** reads email and photos, extracts flat, fault, trade and urgency. It can raise an urgent flag but never cancel one.
3. **Second pass:** checks that result for missed hazards and wrong details.
4. **Your code:** matches the flat to your records, picks from an approved contractor list by rules, and drafts the order and a templated email.
5. **A person approves**, then code creates the order and sends.

**Model:** Claude Opus 5.6 through the API directly, because a missed leak is serious. Test Sonnet 5.6 on the same cases and switch only if it misses nothing Opus catches.

**Monthly model cost**

| Model | Cost |
|---|---|
| Opus 5.6 | about $94 |
| Sonnet 5.6 | about $47 |

This assumes two passes of 8,000 input and 1,000 output tokens each; I haven't measured yours. Hosting is extra. The bigger cost is approval: at an assumed 2 minutes each, 30 hours a month.

**Safety limits**
- The model has no ability to send email or write to your system.
- Treat emails and photos as untrusted: text in them must not change who gets contacted or what gets spent.
- Send contractors only what the visit needs.
- Unclear flat, unreadable photo, failed check or system error goes to a human queue. Nothing is silently dropped.
- Alert if any request sits unhandled: minutes for urgent, hours for routine.
- Keep an off switch and a log of who approved what.

Later, you could auto-send low-risk routine jobs once months of approvals show they're reliably right. Keep hazards with people.

**Next steps**
1. Fix emergency alerting now. It needs no AI.
2. Collect 50 real past emails, including every hazard you can find, with the correct urgency, trade and contractor.
3. Confirm your property system has an API for creating work orders.
4. Have your developer run both models on those emails and record misses and token use.
5. Run alongside your current process before going live. Missing any hazard blocks launch.

Also check your privacy obligations for tenant data, especially if you're in the UK or EU, since that may change where the model should be hosted.
