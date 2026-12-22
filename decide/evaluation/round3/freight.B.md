**Build a small extraction pipeline with clerk review. Don't build an agent, a search index or a custom-trained model.**

## What to build

1. A file lands in Cloud Storage.
2. **Claude Sonnet 5.6** extracts the fields into a fixed format, returning "unreadable" or "missing" rather than guessing.
3. Code checks the result: required fields, totals and weights, date and HS code formats, container check digits, matches to existing shipments.
4. A second model pass compares the fields with the document.
5. A clerk sees the document beside the fields, with doubts highlighted, and approves.
6. Code writes approved data to your system.

## Monthly model cost

About **$120**, assuming 4,000 documents, two passes, and 10,000 input and 1,000 output tokens per pass. I haven't measured your documents. The batch price is $1 per million input tokens and $5 output (half of $2 and $10).

- Across lighter to much heavier documents: about $36–$520.
- Batches can take up to 24 hours. If "a few hours" is a firm limit, use standard calls: about **$240**.
- Cloud hosting, development and clerk review time are extra. One minute of review per document is about 67 hours a month.

## Safety limits

- A clerk approves every document at first. Relax this only for fields that prove accurate, and keep spot checks.
- Nothing is filed with customs or sent externally without a person.
- Treat document text as data: the model gets no tools and cannot write to your system.
- Keep the original, extracted values, corrections and approver.
- These documents contain personal data. Confirm storage location and retention terms. I priced Anthropic's own API; if data must stay within Google Cloud, check model availability and pricing on Vertex AI.
- Set a spending alert and keep manual keying as the fallback.

## Next steps

1. Collect 50 real documents, including bad scans, handwriting and past errors, with verified answers.
2. Measure clerks' current error rate and keying time.
3. Test the model on those documents, recording accuracy per field and actual token use.
4. Run the same set through **Google Document AI** or a freight document product. Buy if it is as accurate and cheaper once developer upkeep is counted.
5. Run alongside manual keying before switching over.

**My assumptions:** harm is moderate, records can be corrected, and there is no data residency rule. If a single error can cause serious loss, test **Claude Opus 5.6** too (about double the model cost).