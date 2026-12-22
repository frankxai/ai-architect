**Build a fixed pipeline, not a free-roaming agent.** The model reads and classifies; your code decides and sends. First, check whether your property system or a maintenance add-on already does this. Buying may beat having one developer maintain it.

**This week, before building anything:** with the holidays here, make sure someone is watching that inbox around the clock. Add an auto-reply saying not to report emergencies by email, giving your emergency phone number and the gas emergency number, and telling anyone who smells gas to leave the property and call from outside.

**Pipeline**

1. Match the sender to a tenancy. Unknown or ambiguous senders go to a person.
2. The model returns structured fields: trade, urgency, summary, missing information, confidence.
3. Emergency check: keyword rules *or* the model can raise it, and neither can cancel the other. It phones or pages on-call staff until someone acknowledges.
4. Code creates the work order and picks the contractor from your approved table (trade, area, availability).
5. Code sends a templated booking email. Chase or escalate if the contractor doesn't confirm.

**Model:** Claude Sonnet 5.6 (`claude-sonnet-5-6`), which reads photos. Also test Haiku 5.5 on the same examples and switch only if it misses nothing important.

**Cost:** budget **under $100 a month** in model fees. This assumes about 8,000 input and 1,500 output tokens per request, at $3/$15 per million. Check current pricing. Developer time and hosting will cost far more.

**Safety limits**

- The model never chooses recipients, writes free-form outbound email, or approves spend, liability or charges.
- Treat email text and photos as untrusted: instructions inside them must change nothing.
- Photos can raise urgency, never lower it.
- Send to a person: emergencies, vulnerable tenants, damp and mould, complaints, repeat faults, low confidence.
- Set a per-job spend limit, a daily send cap, duplicate detection and a kill switch.
- If the pipeline fails or stalls, alert staff and leave the email visibly unprocessed.
- Send contractors only what they need, and get your data protection lead to approve processing tenant emails and photos.

**Next steps**

1. Confirm your property system has an API for creating work orders.
2. Have a property manager label 500 past emails, including every emergency you can find.
3. Build classification and test it. Treat any missed emergency as a release blocker.
4. Run in shadow mode for at least two weeks: it proposes, staff approve.
5. Automate one low-risk category, such as minor joinery, then expand using the error data.

Allow roughly two to three months to reach that first automated category. That is a planning guess which depends mostly on the property system integration.

**Tell me** which property system you use and which country you're in. Those affect the build-or-buy answer and your legal repair deadlines.
