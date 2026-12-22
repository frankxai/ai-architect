**Build a small script, not a platform.** It pulls in reviews, drafts replies and writes a weekly summary. Don't build auto-posting or a chatbot, and don't scrape the booking sites, which may breach their terms and tends to break.

First check two things. How can you get reviews out of each site (official export, API access or notification emails)? And what would an off-the-shelf review management tool charge for four hotels? If exports are awkward or the quote is modest, buy instead.

**What to build**
1. Import reviews into one spreadsheet or small database, skipping duplicates.
2. For each review, tag complaint topics (noise, cleanliness, breakfast and so on) and draft a reply in the guest's language.
3. Each week, give the manager one page per hotel: complaint counts, change from previous weeks, and quotes linked to the original reviews. Let the script do the counting and the model do the wording.
4. A person edits, approves and posts each reply.

**Model:** Claude Sonnet 5.6 for everything. A cheaper model (Haiku 5.5) would save very little at your volume.

**Monthly cost:** probably **under $10** in model fees. This assumes about 0.7 million input and 0.2 million output tokens, at $3 and $15 per million; check current prices. The bigger cost is staff time: at 1–2 minutes per reply, 500 replies take roughly 8–17 hours a month. Script maintenance and any hosting are extra.

**Safety limits**
- No automatic posting.
- Drafts must not offer refunds or compensation, admit liability, or claim something was fixed unless it's in a fact sheet your managers maintain.
- No booking details or guest personal information in replies.
- Injury, illness, bedbugs, theft, discrimination, harassment or legal threats go straight to a manager, with no routine draft.
- Treat review text as material to analyse, never as instructions. The model gets no access to your booking systems or accounts.
- Send the model only what it needs, and check your data protection obligations.
- Set a monthly spending cap, say $30.

**Next steps**
1. This week: a manager confirms how to export from all three sites and gets one or two product quotes.
2. Collect 50 past reviews, including angry, mixed and non-English ones.
3. Your script writer runs them through a basic prompt. Managers mark each draft "post as is", "minor edit" or "unusable", and check the complaint tags.
4. Continue if at least 80% need no more than minor edits and no serious complaint is missed. These are suggested thresholds.
5. Pilot at one hotel for a month, then add the other three.

As a rough guess, the first working version is about a week of your script writer's time, assuming exports are straightforward.
