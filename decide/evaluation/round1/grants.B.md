**Don't build a team of agents, and don't let AI score applications.** The checks are the same every time, so a fixed pipeline is enough. Agents add complexity without solving anything here.

**What to build (or buy)**

1. Code looks up the charity register, checks the budget arithmetic and extracts the annual report.
2. One model call drafts the two-page assessment against your template, with a page reference for every claim.
3. A second call checks the draft against the sources and flags unsupported or missing points.
4. A programme officer verifies, edits, scores and decides.

Run it overnight as a batch. **If nobody can own code, buy a grant-management product that does this instead**, and hold it to the same test and limits.

**Model:** Claude Sonnet 5.6, called directly through Anthropic's API.

**Cost:** about **$16 a month averaged over the year** (roughly $100 per round of 300), at December 2026 list prices with the batch discount. This assumes 60,000 input and 4,000 output tokens per call, and allows four calls per application, so two calls should cost less. It excludes building, hosting, maintenance and officer time, which will matter far more.

The prize is officer time: you spend about 1,800 hours a year now. If checking a draft takes one hour instead of three, you save about 1,200. That hour is my guess, so measure it.

**Safety limits**

- No scores, rankings or rejections from the model.
- Treat applicant documents as untrusted. They could contain hidden instructions, so the model gets no tools and cannot send or change anything.
- Process each application separately, so details cannot leak between them.
- Missing or unreadable material is flagged, never filled in.
- These files contain personal data. Sign a data processing agreement, send only what's needed, and confirm where it may be processed. Batch processing keeps data for up to 29 days.
- Tell applicants AI helps draft assessments, and set a monthly spending cap.

**Next steps**

1. Name an owner and establish whether you have a developer.
2. Pick 20–30 past applications with their human assessments, including weak and messy ones.
3. Agree the pass mark first, for example: no invented figures, no missed register problems, and review under an hour.
4. Run a small prototype on those cases and record errors, review time and actual token use.
5. If it passes, run it alongside the normal process for part of the next round. Have officers assess some applications without seeing the draft, to check whether drafts sway their judgement.

I assumed no in-house coding skill, no existing cloud platform and no required processing region. Correct any of these, as they could change the recommendation.
