**You don't need an AI agent.** "If stock is below the level, order from that supplier" is a fixed rule. A small script does it predictably, and you can see why every order happened.

**First, check your till system.** Many have reorder levels and purchase orders built in. If yours does, use that.

## What to build
If it doesn't, build a script that runs each morning:

1. Reads last night's CSV.
2. Compares it with a product sheet: supplier, reorder level, order quantity, pack size, lead time, active months.
3. Skips anything already on order.
4. Groups items into one draft order per supplier.
5. Sends you a summary to approve, then emails the suppliers.
6. Flags orders that are overdue.

**Which AI model:** none. AI could later help read suppliers' replies, but leave that until you find it's a real chore.

## Monthly cost

| Item | Estimate |
|---|---|
| Running on a shop PC that stays on | £0 extra |
| Or a small hosted server | £5–10 |
| Email from your existing account | usually £0 extra |
| AI | £0 |

Building it is a one-off cost: ask a local developer for a fixed quote, or I can help you write it. Allow something for fixes when your till's export changes.

## Safety limits
- **Approval:** nothing is sent without your OK, at least for the first few months.
- **No repeats:** an item stays "on order" until someone marks it received.
- **Caps:** maximum quantity per item, value per order and total spend per week. Anything over is held.
- **Bad data:** send nothing if the file is missing, old, incomplete or has unexpected columns. Hold negative stock figures and unusually large drops.
- **Addresses:** email only the suppliers listed in your sheet.
- **Off switch:** one obvious way to pause all ordering.
- **Seasons:** don't reorder discontinued or out-of-season lines.

## What to do next
1. Check the till's reorder features.
2. Export a CSV and confirm it has a product code and current stock quantity.
3. Spot-check 20 items against the shelves. **If the till is wrong, automation will order the wrong things.**
4. Fill in the product sheet, starting with your 50 most important items.
5. Run it for two or three weeks producing drafts only, and compare them with what you would have ordered.
6. Switch on sending, one supplier at a time.

January is a good time to set this up, before the spring rush. Review your reorder levels before then, as winter levels will probably be far too low for April.

If you send me the CSV's column headings and a few made-up rows, I can draft the script and the product sheet.
