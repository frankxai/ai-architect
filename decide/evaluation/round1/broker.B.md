**Build a small comparison assistant that drafts for the adviser. It should never advise the client directly.** First spend a few days checking whether an insurance-specific product already does this on your own files, with EU hosting.

**What to build**
1. Extract text from each PDF, keeping page numbers. Flag poor scans.
2. For each policy, one model call lists cover, limits, exclusions, conditions and definitions, each with an exact quote and page.
3. Code confirms every quote exists in the source.
4. A second, independent call rereads each policy looking only for missed or narrowed cover, including endorsements and cross-references.
5. Compare against a client needs checklist and the expiring policy, then draft the recommendation.

No agents, vector database or fine-tuning.

**Model:** Claude Opus 5.6 through Amazon Bedrock in an EU region, using a regional endpoint. Confirm availability and data terms. Try a cheaper model only after testing.

**Monthly model cost:** roughly **$200–650**. I assumed 3–6 documents of about 50 pages, around 700 tokens per page, and two reads of each. This uses Anthropic's list prices; Bedrock EU pricing may differ. Hosting, build and review time are extra.

**Safety limits**
- An adviser approves every recommendation, and the system cannot send anything.
- The adviser checks every flagged exclusion against its page, and reads the schedule, endorsements and exclusion sections of the recommended policy.
- "Not found" must never appear as "covered".
- Block the draft if a document is missing, unreadable or cut off, or a quote fails verification.
- Treat PDF text as data, not instructions, and give the model no tools.
- Send only the client details needed; take extra care with health data. Keep storage and logs in the EU, with access control and a deletion period.
- Record model version, sources, edits and approver.

Verified quotes prove the text exists, not that nothing was missed. That remains your biggest risk.

**Next steps**
1. Collect 20–30 past renewals, including awkward ones.
2. Have senior advisers list the exclusions that matter in each.
3. Measure current review time and, if possible, what advisers miss today.
4. Prototype steps 1–4 only.
5. Test: any missed material exclusion blocks launch until fixed and retested on cases you held back.
6. Run alongside the manual process for a month.
7. Have compliance check GDPR, outsourcing and Dutch advice-duty obligations.

**Is it worth it?** You spend about 320 adviser hours a month now. If review takes 1.5 hours per renewal instead of four, you save about 200 hours. That 1.5 is my guess, so measure it in the parallel run.
