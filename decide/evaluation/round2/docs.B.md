**Build a small document-lookup assistant that shows its source. Don't build an agent or fine-tune a model.** First, give an off-the-shelf manual-search product the same test questions (below), and buy it if it does as well.

**What to build**
- A mobile web page with sign-in, where the engineer picks the pump model and serial number.
- Search over the manuals on AWS that returns only current pages for that machine. Superseded bulletins are removed at each weekly update.
- One model call that answers from those pages and cites document, revision and page.
- A second check before display.

**Model:** Claude Opus 5.6, as a starting choice until your tests confirm it. The price below is Anthropic's direct API. If you need to go through Amazon Bedrock, check availability and price there.

**Monthly cost: about $360 in model fees.** This assumes 3,000 questions, two model passes, and 10,000 input plus 1,000 output tokens per pass, at $4 and $20 per million tokens. The token sizes are my guess. At 2,000/500 it is $108; at 50,000/3,000 it is $1,560. Search, hosting and maintenance are extra and not estimated.

**Safety limits**
- Torque values, pressures and sequences are **copied exactly from the source**, never calculated or converted by the model. Code rejects any number not found in the cited page.
- The source page is one tap away. The engineer confirms the value there before acting. This replaces office approval of each answer, which would be too slow at the machine.
- If the model or serial is unclear, documents conflict, or nothing relevant is found, it says so and **gives no value**.
- Urgent or dangerous situations go straight to a named person by phone.
- Log every question, answer and source. Provide a "this is wrong" button and an off switch.

The main risk is a correctly quoted number from the **wrong page**: another variant, fastener or revision. The number check won't catch that, so test it specifically.

**Next steps**
1. Collect 50 real questions with correct answers from senior engineers. Include look-alike variants, superseded bulletins, tables and unanswerable questions.
2. Check that text extraction preserves tables and units. Scanned pages are a likely weak point.
3. Prototype the search and measure whether the right page is retrieved, and actual token counts.
4. Set the pass mark before testing. I suggest zero wrong safety values, while remembering that 50 passes don't prove it will never err.
5. Pilot with five engineers, then expand. Name an owner for the weekly updates.

**Check these:** Is signal poor at sites? If so, you need offline access to the manuals. I also assumed the documents are internal rather than regulated, with no data-location or retention requirements.
