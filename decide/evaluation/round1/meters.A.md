**Don't buy the agent.** Both of your tests are fixed rules. A scheduled SQL or Python job applies them more cheaply, the same way every night, and you can explain every flag to a customer.

**First check:** the 2–4am test needs interval readings (at least hourly). If you get only one total per meter per day, you can run only the daily test.

**What to build**
1. Load the nightly readings into your existing database.
2. **Night flow:** flag if every interval from 2am to 4am is above the meter's noise level, on 3 consecutive nights.
3. **Spike:** flag if the daily total exceeds 3× the median of the previous 8 weeks *and* an absolute minimum (say 300 litres, to be tuned). Exclude flagged days from the baseline.
4. Treat missing, estimated or negative readings and meter swaps as data faults, not leaks. Handle daylight-saving nights.
5. Produce a ranked list for staff, by estimated water lost, with a small chart and a box to record the outcome.

Keep separate rules for industrial users, care homes, farms and others with normal night use.

**Model:** none for detection. Use letter templates for customer notices.

**Monthly cost:** likely under $100 in computing if you use existing infrastructure, since 40,000 meters is a small workload. The real cost is your engineer: my estimate is 2–4 weeks to build, then a few days a month to maintain and tune. Staff time to follow up flags applies whether you build or buy.

**Safety limits**
- No automatic valve closures, billing changes or customer messages. A person approves each action.
- Read-only access to meter and billing data, with no link to network control systems.
- Restrict who sees consumption data, since it reveals when homes are empty. Set a retention period.
- Alert the engineer if the job fails, data arrives incomplete or flag numbers jump or drop sharply. Silence must not look like "no leaks".
- Tell customers a flag is a possible leak, not a confirmed one.

**Next steps**
1. Confirm the reading interval.
2. Run the rules on 12 months of history and compare against known leaks and complaints.
3. Count flags per night. If staff can't handle them, tighten thresholds.
4. Pilot in one district for 4–6 weeks, recording true and false alarms.
5. Roll out, then review thresholds quarterly.

**Ask the supplier** what they detect that these rules miss, and for proof on your own historical data. They may offer things you'd otherwise lack, such as a customer portal, field workflow or support when your engineer is away. If so, judge it as a software purchase; "AI agent" alone doesn't justify thousands a month.
