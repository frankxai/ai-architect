**Build a small one, but first spend an hour checking whether your accounting system or an ordering app already does this.** A fixed order form for cafes could remove the need for AI altogether.

**What to build** (a script on Azure, e.g. Azure Functions):
1. Pick up each order email.
2. The model turns it into a list: cafe, delivery date, products, quantities, plus anything it's unsure about.
3. Ordinary code checks that list.
4. A person approves it on a simple screen showing the original email alongside.
5. Code creates the order in your accounting system.

No agents, framework or search database.

**Model:** start with **Claude Haiku 5.5**. Test **Claude Sonnet 5.6** on the same emails, and switch only if it is clearly more accurate and fits your budget.

**Cost:** I assumed 3,600 orders a month, about 3,000 tokens in (email plus product list) and 500 out per call.
- Haiku fits within $50, even with a second model call to check each order.
- Sonnet with that second call goes over $50.
- I'd do the checking in code, which halves the model calls.

I don't have a reliable dollar figure to quote. Your nephew should measure 20 real emails and multiply by the current list prices. Azure hosting is extra and unpriced here. Calling Anthropic directly means a separate bill; I haven't checked buying Claude through Azure.

**Safety limits**
- The model has no access to email sending or accounting. It only returns the list.
- Code accepts only known cafes and products, matched to the sender, with sensible dates and quantities.
- Flag unusual quantities, "the usual", changes, cancellations and duplicates.
- A person approves **every** order at first. At 30 seconds each, that is about an hour a day. Relax this only for order types with a proven record.
- **Chase missing orders:** before 6pm, list regular cafes you haven't heard from. After 6pm, check every email became an order or was rejected by a person.
- Treat email text as data, never as instructions.
- Set a monthly spending cap and alert, and keep retyping by hand as the fallback.
- Emails contain personal details, so check the provider's data terms.

**Next steps**
1. Save 50 real emails with the correct order for each, including the messy ones.
2. Confirm your accounting system can accept orders from a script. This could decide the whole project.
3. Have your nephew run both models on those emails and count wrong or missed lines.
4. Run it alongside manual typing for two weeks and compare.
5. Switch over once someone other than your nephew knows how to turn it off and carry on by hand.
