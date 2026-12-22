**Don't build anything that tells an owner "it can wait."** A typed description can't show gum colour or breathing, owners miss signs, and no model is reliable enough for that call. Build an instant reply that can only **raise** urgency.

## What to build

1. **A fixed instant reply to every form and email** (no AI), for example:
   > We have not assessed your message. If your pet is struggling to breathe, has collapsed, is having a seizure, is bleeding heavily, has a swollen belly or is retching without bringing anything up, can't urinate, may have eaten something poisonous, or has been hit by a car, or **if you are worried at all**, ring [emergency number] now. Don't wait for an email.

   Your vets should edit and approve that list. Put it at the top of the web form too.

2. **An AI check behind it.** If it spots possible danger, it sends a second "ring now" message and texts your on-call vet. Otherwise it sends nothing more. It never diagnoses, reassures or advises treatment.

3. **A morning queue** of every message, flagged ones first, read by a person.

## Model and monthly cost

Use **Claude Opus 5.6**. At your volume, a stronger model costs very little extra.

| Item | Rough monthly cost |
|---|---|
| AI usage, 150 messages | under $10 |
| Automation service (Zapier or Make) | $20–50 |
| Text alerts | under $10 |

These are estimates from memory, so check current price pages. Expect a separate one-off fee for a freelancer to set it up, and some upkeep.

## Safety limits

- Unclear, very short, photo-only or non-English messages count as urgent.
- If the AI or automation fails, the fixed reply still goes out and staff are alerted. Have the fixed reply sent by your form and email system, independently of the AI.
- Send a test message weekly.
- Tell owners software screens messages, and check your data protection duties and your professional insurer's position.

## Next steps

1. **Price an out-of-hours veterinary phone triage service or emergency clinic referral.** If affordable, it is better than this, and you may not need the AI at all.
2. Put the fixed reply live this week. It needs no programmer.
3. If you still want the AI, collect at least 100 past messages, remove owner details, and have both vets mark each as urgent or not without seeing the AI's answer.
4. Have the freelancer run them through it. Any missed emergency means fix and retest, using some messages not used for fixing.
5. Run it silently for a month, alerting only your vets, before owners see its messages.

Passing these tests won't prove it never misses: even zero misses in 100 true emergencies is statistically consistent with about a 3% miss rate. That is why silence from the AI must never mean "safe."
