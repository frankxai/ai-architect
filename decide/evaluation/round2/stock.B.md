**Don't build an AI agent.** "If stock is below the level, order from that supplier" is a fixed rule, so ordinary code or a spreadsheet can do it.

**First, check what you already have.** Look for reorder levels or purchase orders in your till system, or an add-on that does this. If one handles the points below, use it instead of building.

**If not, build this**

1. A sheet listing each of the 400 products: reorder level, order quantity, pack size, supplier and supplier email.
2. A nightly script that reads the till's CSV and finds items below their level.
3. One draft email per supplier, not one per product.
4. You check the drafts each morning and press send.
5. An "on order" mark, cleared on delivery, so the same item isn't ordered again every night.

Google Sheets with a short script and Gmail drafts would be enough. I've assumed nobody on staff writes code, so you'd need someone to set it up and be available to fix it.

**Model and monthly cost**

- **Model:** none.
- **AI cost:** $0 a month, as there are no tokens to pay for.
- **Running cost:** my estimate is $0 to a few dollars on top of accounts you already have. Setup and fixes are extra, and I haven't priced them.

**Safety limits**

- **Approval:** nothing goes to a supplier until a person sends it. A sent order can't reliably be undone.
- **Caps:** set a maximum quantity per item and value per order, and flag anything over.
- **Bad data:** if the file is missing, old, oddly formatted or shows negative stock, create no orders and alert you.
- **Surges:** if far more items than usual are low, hold everything for review.
- **Addresses:** emails go only to suppliers on your list.
- **Off switch and log:** make it easy to stop, and record what was ordered and when.

**What to do next**

1. Export one CSV and check it has a stable product code and current stock.
2. Spot-count 20 items against the till. If the counts are wrong, fix that first, or you'll automate wrong orders.
3. Fill in the sheet for your biggest supplier only.
4. Set levels by season. Spring demand will differ sharply from December's.
5. Run it for two weeks, comparing its drafts with what you would have ordered. Include cases such as an item already on order and a missing file.
6. Add the other suppliers once the drafts are consistently right.

Later, you could let small, routine orders send automatically.

**When AI might help:** reading suppliers' replies about shortages or substitutions, for example. That's a separate job, and worth considering only if it becomes a real chore.
