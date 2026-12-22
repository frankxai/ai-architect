**Don't buy the AI agent for this.** Both of your rules can be written as ordinary code, so you need a nightly scheduled job, not an agent. **Model: none.**

**Check this first:** the 2–4am rule needs interval readings (hourly at least, ideally every 15 minutes). If "40,000 readings" means one total per meter per night, you can't run that rule, and neither can the supplier.

**What to build**
- **Load:** pull readings into your existing database. Reject duplicates and record gaps. Missing data is never zero.
- **Constant flow:** flag when every interval from 2 to 4am shows flow. Start by requiring three nights in a row.
- **High use:** flag when the daily total exceeds three times the household's median over the past 28 days. Set a minimum volume so tiny users don't trigger it, and don't score homes with too little history.
- **Output:** a ranked list with a usage chart for staff, who record the outcome: leak, not a leak (with reason) or unknown.

Expect false flags from irrigation, pool filling, night-time users and returning holidaymakers. A sustained leak can also raise the median until the high-use rule stops firing, so keep cases open until someone closes them.

**Monthly cost**
- Model: $0
- Hosting: my estimate is under $50, possibly nothing extra on existing servers
- Real costs: your engineer's time (roughly 2–4 weeks to a pilot, then some upkeep) and staff follow-up

**Safety limits**
- No automatic shut-offs, billing changes or customer messages. A person decides.
- Cap the daily list at what crews can handle.
- Restrict access and set a retention period, since usage patterns show when people are home.
- Alert if the job fails or many readings are missing, and hold results if the data looks wrong.
- Keep an off switch and the ability to rerun any night.

**What to do next**
1. Confirm the reading interval and meter resolution.
2. Run the rules over past data and compare with known leaks and complaints.
3. Write tests for gaps, clock changes, meter replacements and new occupants.
4. Pilot in one district for a month. Track how many flags are real leaks and how many known leaks were missed, then tune the thresholds.

**Before declining the supplier,** ask what the fee covers. A product could be worth it if it handles meter integration and case management, or if your engineer can't maintain this. Ask them to run on your historical data and beat your simple rules on real leaks found and false flags. If they can't, don't pay.

I assumed a wrong flag costs a wasted visit or a delayed repair, not a safety emergency, and that your engineer can own this after launch. If either is wrong, revisit the plan.
