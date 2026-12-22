**Build a small search-and-answer app (retrieval-augmented generation) on AWS. Don't train or fine-tune a model**: with weekly changes it would go stale and couldn't reliably show where an answer came from.

## What to build

- **Phone web app** with company sign-in. The engineer scans the nameplate or enters the serial number *before* asking.
- **Search** using Amazon Bedrock Knowledge Bases with OpenSearch, combining keyword and meaning-based search so part numbers match exactly.
- **Model:** Claude Sonnet 5.6 through Bedrock (confirm availability in your region). Test Haiku 5.5 later if cost or speed matters.
- **A verified table of torque values and other safety-critical settings**, keyed by model, serial range and revision. This is the most important piece and probably the most work.
- **Weekly update pipeline:** ingest, flag changed values, have a named person approve, then publish and retire superseded content.

## Monthly running cost (rough)

| Item | USD |
|---|---|
| Model (about 20k tokens in, 800 out per question, assuming $3/$15 per million) | 220 |
| Search database | 350 |
| Hosting, sign-in, logs, parsing, reranking | 100 |
| Retesting after updates | 50 |
| **Total** | **about 700; budget 1,000** |

Check current AWS prices. This excludes staff time, which will cost far more, especially the weekly review.

## Safety limits

1. **The model never writes a torque value.** The app inserts it from the verified table, beside an image of the source page and its revision.
2. No verified match for that serial number means **no value**, plus a route to a human expert.
3. No guessing, interpolating or model-done unit conversions.
4. Every answer cites its document; safety warnings appear with the procedure.
5. If an update is awaiting approval, block the affected values.
6. Log every question and answer, with a one-tap "this is wrong" button.

Also plan for **poor signal at the machine**: keep approved torque tables available offline, with their revision date and an expiry.

## Next steps

1. Name an engineering owner who signs off safety values.
2. Collect 200 real questions from field engineers, including trick cases: old serial numbers, superseded bulletins, missing information.
3. Check how messy the manuals are, particularly tables, scans and serial-number applicability.
4. Pilot one pump family with 5 engineers, checking answers against the manuals.
5. Expand only if there are **zero wrong safety values** in testing and the pilot. That is necessary but not proof of safety, so keep limits 1–6 permanently.

Before building, ask whether your document-management vendor already offers this with serial-number filtering and approval controls. If it does, buying may beat building.
