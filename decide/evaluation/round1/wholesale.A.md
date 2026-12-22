**Build a small "email to draft order" tool.** Don't build a chatbot or agent, and don't let AI post straight into accounting. A person approves every order.

**How it works**
1. An Azure Function picks up each email from the order mailbox.
2. The model gets the email, your product list and that cafe's recent orders, and returns a fixed format: cafe, delivery date, items, quantities, and anything unclear.
3. Ordinary code checks it.
4. Staff see the email beside the draft, fix it if needed, and click approve.
5. Approved orders go into accounting by API or file import.

**Model:** Claude Haiku 5.5 through Microsoft Foundry, if it's offered to your subscription and region. If testing shows too many errors, try Sonnet 5.6, which costs more.

**Monthly cost (estimate)**
Assuming 3,600 orders, each using 4,000 input and 500 output tokens, at $1/$5 per million tokens: about $23 for the model, plus perhaps $5–10 for hosting and storage. **Roughly $30–35.** Check current pricing, and whether Claude usage is billed separately through Azure Marketplace.

**Safety limits**
- Flag unknown products, unknown senders, unclear units ("2 sourdough": loaves or trays?), odd dates and unusual quantities.
- Highlight changes, cancellations and duplicates.
- **Alert when a regular cafe has sent nothing**, early enough to phone them.
- Email each cafe a confirmation of the approved order.
- Give the model no ability to send, delete or post anything.
- Cap calls per day in the code (say 300). Set an Azure budget alert at $40; an alert doesn't stop spending.
- If anything fails, the email stays visibly unprocessed and you type it as now.

**Next steps**
1. Find out whether your accounting system accepts imports or has an API. This decides how much typing you save.
2. Collect 200 past emails with what was actually entered, including messy ones.
3. Have your nephew write only the extraction step and compare results. Count wrong orders, and especially **wrong orders that weren't flagged**. Compare with your current typing error rate.
4. If it's good enough, build the review screen and run it alongside manual entry for two weeks.
5. Write down who fixes it when your nephew is unavailable.

**Don't switch anything over during the holidays.** Collect the sample emails now and start in January.

**Worth trying too:** offer your regular cafes a simple "repeat or edit my usual order" form. Every order sent that way needs no AI interpretation. Keep email for those who prefer it.
