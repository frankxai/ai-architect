## Recommendation

**Build a small assistant that answers from your visitor guide.** Ask your freelancer for:

- **Website chat** on your Vercel site, answering only from the guide, with a clear "contact our team" route.
- **Email drafts:** staff paste in an email, get a suggested reply, then check and send it.
- **Easy updates:** staff can replace the guide without the freelancer.

**Don't build** a search database or custom-trained model (25 pages can be sent with every question), automatic email sending, or anything that makes bookings or issues refunds.

Off-the-shelf helpdesk tools are worth a quick quote, since they need less upkeep. Check how they charge: per-answer fees can add up quickly at your volume.

## Model

Start with **Claude Haiku 5.5**, Anthropic's small, inexpensive model. If it gets your test questions wrong, try Claude Sonnet 5.6, which costs more.

## Monthly cost

- **AI usage:** about **$50–100**. This assumes 2,500 questions, some follow-ups, and the whole guide sent each time. I've budgeted at Haiku 4.5's rates ($1 per million input tokens, $5 per million output), so check current Haiku 5.5 pricing.
- **Hosting:** Vercel's free Hobby plan is for non-commercial use. If you need Pro, it's about $20 per user. You may already pay this.
- **Freelancer:** budget perhaps 3–5 days to build, plus occasional fixes. Get a quote.

## Safety limits

- If the guide doesn't answer it, say so and pass it to staff. Never guess.
- Never promise a refund, confirm a booking or make exceptions.
- For accessibility, quote the guide and offer staff contact for individual needs. A wrong answer could strand someone.
- Tell visitors they're talking to AI.
- Ask visitors not to share health or children's details. Delete chat logs after a set period, such as 30 days, and update your privacy notice.
- Set a monthly spending cap, message length limits and per-visitor rate limits.
- Keep the API key on the server, never in the web page.

## Next steps

1. **Collect 50 real questions** with correct answers, including awkward ones (late refunds, wheelchair access, things the guide doesn't cover). Remove personal details.
2. **Tidy the guide:** fix contradictions, out-of-date dates and gaps. Name one person to own it.
3. **Send the freelancer this note** and ask for a quote.
4. **Test before launch.** All refund and accessibility answers should be correct. Rerun the questions after every guide change.
5. **Start with email drafts** for two weeks, then turn on website chat and review a sample of conversations weekly.

After a month, check how many questions still reach staff, and whether any answers were wrong. That tells you whether it's earning its keep.
