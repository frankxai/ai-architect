**Build a drafting tool with a human approving every quote. Don't build an autonomous agent.** The steps are fixed, so ordinary code should run them.

**What to build**

1. An upload screen for address, bill and roof photos.
2. The model reads the bill and photos into set fields: annual or period usage, tariff, roof type, orientation, shading, obstructions and meter or supply details where visible. Each field shows its source, or "unknown".
3. Your code applies sizing rules and the spreadsheet prices. **The model never calculates or invents a price.**
4. The model drafts the covering text.
5. A staff member sees the photos, extracted fields and price side by side, edits, and approves.

Photos alone give unreliable roof measurements. Have your developer check whether Google's Solar API covers your area, as it can supply roof area, pitch and sun exposure from the address.

**Model**

Claude Sonnet 5.6 (`claude-sonnet-5-6`), through the API.

**Monthly cost**

Roughly **$30–60 in model fees** for 250 quotes. This assumes about 25,000 input and 3,000 output tokens per quote, at $3 and $15 per million, plus some reruns. Check current pricing. Hosting, mapping data and developer maintenance are extra.

The bigger figure is staff time. You spend about 190 hours a month now. If review takes 10 minutes, that falls to about 42 hours.

**Safety limits**

- Nothing goes to a customer without named staff approval.
- Missing or uncertain readings block the quote until someone fills them in.
- Code flags unusual results, such as very high usage, a system too big for the roof, or a price outside your normal range.
- Treat uploads as untrusted: the model gets no ability to send email, browse or change prices.
- Set a monthly spend cap and limit files and retries per enquiry.
- Bills contain personal data. Restrict access, set a deletion period, and check your privacy notice and supplier terms.
- Drafts must not certify structural or electrical suitability. That stays with your surveyor.

**Next steps**

1. Gather 50 past enquiries, including awkward ones, with the quotes you sent.
2. Write down the judgement calls your quoters make that aren't in the spreadsheet: panel count, inverter and battery choice, scaffolding, difficult roofs. This is likely the hardest part.
3. Have your developer test the reading step on those 50 before building any screens.
4. Agree a pass mark in advance, for example usage read correctly in at least 49 of 50, and every unreadable bill flagged.
5. If it passes, build the review screen and run it alongside manual quoting for two to four weeks.
6. Then switch over, and track edits per quote and review time.

I'd expect a few weeks of developer work for a first version, depending mostly on how tidy the spreadsheet and sizing rules are.
