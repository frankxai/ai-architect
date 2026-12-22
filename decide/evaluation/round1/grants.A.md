**Don't build the agent team, and don't let AI score applications.** The checks are a short, fixed sequence, so parallel agents add cost and failure points without helping when results can wait overnight. Scores would also tend to steer officers' judgement and are hard to defend to a rejected applicant.

**Build one overnight pipeline:**

1. Ordinary code looks up the charity register (registration, status, filing dates).
2. One AI call per application reads the budget, annual report and register result, then drafts your two-page assessment with page references and a list of gaps or inconsistencies.
3. Code checks the budget arithmetic.
4. The programme officer verifies, edits, judges and signs.

**Model:** Claude Sonnet 5.6, through the batch API (cheaper, with results usually well within overnight).

**Cost:** roughly **$10–25 a month averaged over the year** in model fees, though spending will bunch around your two rounds. This assumes about 80,000 input and 5,000 output tokens per application, at $3 and $15 per million tokens with a 50% batch discount, plus room for testing and reruns. These prices are my assumption, so check the current price list. Long or scanned reports could cost more. Building, hosting and maintenance are extra and will probably matter more.

The real value is officer time. You spend about 1,800 hours a year now. If checking and finishing a draft takes one hour instead of three, you save about 1,200. That one-hour figure needs testing.

**Safety limits**

- No scoring, ranking, rejecting or sending anything to applicants.
- Treat applicant documents as untrusted: they may contain text written to sway the AI. Give the model no tools, web access or ability to change records.
- Every factual claim cites its source. Missing information is marked "not found", never filled in.
- Before using real files, settle data protection: a processing agreement, storage location, retention period and a notice to applicants.
- Set a monthly spending cap.
- Each round, spot-check some drafts against the originals, including whether small or unusual charities are described less fairly.

**Next steps**

1. Pick 30 past applications, including weak, unusual and scanned ones.
2. Generate drafts and have officers compare them with the originals and the earlier human assessments.
3. Record errors, missed concerns and minutes spent reviewing.
4. Agree the pass mark beforehand, for example: no serious factual errors and review under 75 minutes.
5. If it passes, run it alongside the normal process for one round before relying on it.

Which country's charity register do you use? That determines whether step 1 can be automated easily. If it can't, officers can keep doing that check by hand.
