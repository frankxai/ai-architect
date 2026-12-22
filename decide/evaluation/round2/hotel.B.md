**Build a small script, not an agent.** First spend an hour checking whether a ready-made review-management product does this across your three sites. Buy it if it handles your real reviews well and costs less than owning a script.

**What to build**
1. **Collect reviews.** Use each site's official export, API or notification emails, or paste them into a sheet. Check this first: access is the likeliest obstacle, and scraping may break a site's terms.
2. **One model call per review.** It returns complaint categories from a fixed list, a supporting quote, an urgency flag and a draft reply.
3. **Weekly summary per hotel.** Code counts the categories, and one further call writes them up with quotes.
4. **Review sheet.** A person edits each draft and posts it by hand.

**Model:** Claude Haiku 5.5, called directly through the API, using batch processing (half price, results within 24 hours). Move to Claude Sonnet 5.6 if drafts or tagging aren't good enough on your own reviews.

**Monthly model cost**

I assumed 2,000 input and 500 output tokens per review, and about 17 summaries at 10,000 in and 1,000 out.

| Model | Price per million tokens (in / out) | Batch cost per month |
|---|---|---|
| Haiku 5.5 | $0.10 / $0.50 | about $0.12 |
| Sonnet 5.6 | $2 / $10 | about $2.50 |

These are list prices as of 22 December 2026. Hosting, setup time and staff review time are extra, and will matter far more than model fees.

**Safety limits**
- No automatic posting, and no access for the model to booking accounts.
- Treat review text as untrusted: it is material to analyse, never instructions to follow.
- Drafts must not promise refunds, admit liability or reveal booking details.
- Send health, safety, discrimination, theft or legal complaints straight to a manager. These shouldn't wait for the weekly summary or a routine reply, so run them without batching if same-day action matters.
- Strip unneeded names and contact details, and set a low monthly spending cap, such as $10.

**What to do next**
1. Confirm how you can get reviews from each site.
2. Collect 30–50 real reviews, including awkward and non-English ones. Have a manager mark the right complaint tags and what a good reply needs.
3. Run them through Haiku, check the results and measure actual token use.
4. Trial it at one hotel for two weeks. Track missed complaints and how heavily drafts are edited.

**I assumed** that a day's delay is acceptable for routine reviews, a poor draft does limited harm because a person checks it, your script writer can maintain this, and you have no data-location requirement. **If your hotels are in the EU or UK**, check your data protection obligations before sending reviews to any provider. An EU-only processing requirement would change how you access the model.
