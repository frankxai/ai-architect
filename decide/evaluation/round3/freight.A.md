**Build** a small extraction pipeline with clerk review. **Don't build** your own OCR, train a model, create an agent, or post anything unchecked into your system.

**Pipeline**
1. Email or upload lands in Cloud Storage.
2. A Cloud Run job sends batches to the model on Vertex AI, requesting fixed JSON fields, the page and source text for each, and blank when unreadable.
3. Code validates the results.
4. A review screen shows the document beside the fields.
5. Approved records go into your system.

**Model:** Claude Sonnet 5.6, in batch mode since documents can wait. Test Claude Haiku 5.5 and a Gemini model on the same documents, and take the cheapest that meets your accuracy bar. Confirm model, batch and region availability first.

**Monthly cost (estimate)**

Assuming 3 pages per document, about 36M input and 6M output tokens:

| Item | USD |
|---|---|
| Model, batch (assuming $3/$15 per million tokens, halved) | about 100 |
| Storage, Cloud Run, database, logs | 20–80 |
| **Total** | **about 120–180** |

Check current prices. Longer documents or more model reasoning raise the bill. Your main costs will be developer time and clerk review.

**Safety limits**
- A clerk approves every document at first. Customs-critical fields (HS code, value, currency, weight, quantity, origin, consignee) stay human-checked.
- Check totals against line items, validate code formats, and match against booking or order data.
- Don't trust the model's own confidence score.
- Never let it invent or "correct" HS codes or missing values.
- Treat document text as untrusted: a PDF may contain instructions. Give the model no tools or system access.
- Flag duplicates, missing pages and unreadable scans for manual handling.
- Restrict access, set a retention period, and confirm data-location and customer contract requirements.
- Set budget alerts and keep an audit trail of original, extraction, edits and approver.

**Next steps**
1. Collect 200–300 representative documents, including bad scans, handwriting and every major layout and language.
2. Have clerks produce verified answers. Also measure their current error rate and minutes per document.
3. Run the model comparison, scoring **each field**, not just overall.
4. Agree the bar before seeing results: for critical fields, clerk plus model must make no more errors than today, in less time.
5. Run in parallel with current keying for 2–4 weeks, then switch over one document type at a time.

As a rough guess, two developers could reach the parallel run in 6–8 weeks, depending mostly on integration with your system.

**What I need from you:** which system receives the data, average pages per document, and the languages involved. The first could change the plan considerably: if it already offers document capture, try that before building.
