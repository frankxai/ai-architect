**Don't build an agent team. Do automate the research, starting with a ready-made tool.** The steps are known, so five parallel runs of one script cover five markets. Nothing needs to coordinate them.

**Is it worth it?** Two weeks a quarter is about 8 weeks a year, or roughly €21,000 of salary. Saving half would free about €10,000 a year and four weeks of your lead's time. I've assumed a build takes one to two developer weeks (about €3,000–8,000) plus some upkeep.

**What to do**

1. **Now:** take 2–3 past memos and have an off-the-shelf "deep research" assistant redo those markets. Your lead marks what is wrong, missing or useful.
2. **If it's good enough,** buy it and stop there.
3. **If not** (weak sources, inconsistent format), build a small script:
   - one research run per market, with web search and a fixed memo template
   - a second pass that checks each claim against its cited source
   - your lead writes the cross-market judgement and recommendations

**Model:** Claude Sonnet 5.6, called directly through the API. Try Opus 5.6 if it misses things on your real examples.

**Monthly cost: about $2–3** to run the script (1.7 memos a month on average).
- Assumed per memo, both passes: 300,000 input tokens at $2 per million and 20,000 output tokens at $10 per million, so $0.80.
- I've added about $0.50 for web searches (50 at $10 per 1,000, a price from memory, so check it).
- These sizes are guesses. Even at ten times as much, it stays under $30. Your real costs are build and review time.

**Safety limits**
- Read-only: it cannot send, publish or change anything.
- Treat web pages as untrusted. They can contain false claims or hidden instructions.
- Keep confidential strategy and internal figures out of the research runs.
- Every factual claim needs a link, date and supporting quote. Code checks that the quote is on the page; anything unsupported is flagged.
- "Not found" is an acceptable answer. Estimates are labelled as estimates.
- Cap searches per market and set a $30 monthly spend limit.
- Your lead approves everything before it reaches the board.

**What would make it a success:** agree this before testing. For example: no invented facts, nothing major missing, and research plus checking takes under half today's time. Also time how your lead's two weeks are spent now. If most of it is interviews, internal data or thinking, the saving will be much smaller.

**Other assumptions I made:** moderate harm if a fact is wrong, mostly public web sources, no rule on where data is processed, and about four hours of review per memo.
