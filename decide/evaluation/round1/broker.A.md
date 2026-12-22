**Build a small internal comparison assistant that drafts and an adviser decides.** Don't build a chatbot, fine-tune a model or auto-send advice. Skip vector search at first: retrieving snippets can silently drop an exclusion.

**What to build**
1. **Policy library:** for each insurer document version, the model reads the whole text and extracts cover, exclusions, conditions, limits and definitions. An adviser verifies it once, and it's reused across clients.
2. **Client layer:** per renewal, extract the policy schedule, endorsements and client-specific clauses, which can override standard wording.
3. **Comparison and draft:** a side-by-side table, changes since last year, gaps against the client's needs, and a draft recommendation in Dutch.

**Model**
Claude Opus 5.6 through AWS Bedrock with EU-only inference (Google Vertex AI's EU option is the alternative). Confirm that this model is available that way before committing. Don't assume Anthropic's direct API offers EU residency.

**Monthly cost (estimate)**
Assuming about 4.5 documents per renewal, 400k input and 60k output tokens, and list prices of $5/$25 per million (verify these), that is about $3.50 per renewal, or **$280 for 80**. Budget **$300–700** for model use including reruns, plus perhaps €100–300 for hosting. Library reuse should lower this. Build and maintenance time will be the main cost.

You spend roughly 320 adviser hours a month now. I'd target 1–1.5 hours per renewal, but the pilot has to prove it.

**Safety limits**
- Every finding carries a page reference and exact quote; code checks that the quote exists.
- A fixed exclusion checklist per product line, plus a second pass hunting for anything outside it.
- "Not found" is shown as **unverified**, never as "covered".
- Unreadable pages, missing annexes or wrong versions block the draft.
- A named adviser checks exclusions against the source and signs off.
- The model has no ability to email clients or change records.
- EU storage, logs and backups; data processing agreement; minimal client data; DPIA, especially if health or claims data appears.

**Next steps**
1. Pick one product line.
2. Take 20 past renewals. Have two advisers independently list every material exclusion, then reconcile.
3. Test a bare-bones script against that list before building any interface.
4. Agree the pass bar up front: no missed critical exclusions, and better recall than your current manual process. Zero misses in a test doesn't prove zero risk: even 0 out of 300 only suggests a miss rate below about 1%.
5. Run alongside the manual process for a month, with advisers doing their own comparison first.
6. Have compliance confirm your AFM duty-of-care, record-keeping and client disclosure obligations.

Also ask your current broker software supplier whether they already offer this with page-level citations and EU processing. If so, test it against the same 20 cases before building.
