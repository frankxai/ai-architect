**Don't build automatic rejection.** GDPR Article 22 restricts solely automated decisions with significant effects, and a rubber-stamp click doesn't count as human review.

**Buy before you build.** Recruitment AI that filters or evaluates candidates is "high-risk" under the EU AI Act, with obligations currently due from 2 December 2027. If you build it, you take on the provider's duties as well as the user's, which is a lot for one coder. First ask your applicant tracking system (ATS) vendor what they offer and how they meet those duties.

**If you still build**

- Recruiter writes job-related criteria for each vacancy.
- AI marks each criterion met, not met or unclear, quoting the CV.
- Code orders the list. A recruiter reviews it, including low matches, and decides.
- Rejection emails use a fixed template, sent only after that decision.

**Model:** Claude Sonnet 5.6. Test the cheaper Haiku 5.5 on the same CVs and switch if it performs as well.

**Monthly cost (rough)**

I assumed 4,000 input and 800 output tokens per assessment, at $3/$15 per million. Check current pricing.

| Volume | Model fees |
|---|---|
| Each CV against 1 vacancy (2,000 assessments) | about $50 |
| Each CV against 10 vacancies (20,000) | about $480 |

Hosting, testing, legal advice and your coder's time are extra and will probably cost more than the model.

**Safety limits**

- No automatic rejection or hidden score cut-off.
- Remove name, photo, age or date of birth, address, gender and nationality before scoring. This reduces bias but doesn't eliminate it.
- Never infer personality or emotion.
- Treat CV text as untrusted: the model gets no tools and cannot send email.
- Unreadable or unusual CVs go to a person.
- Tell candidates AI is used, and offer human review.
- Set retention and deletion periods, access controls, decision logs and a spending cap.
- Sign a data processing agreement and confirm where data is processed. Require EU processing if your assessment calls for it.
- Check outcomes monthly for disparities, particularly across the nine grounds in the Employment Equality Acts, where you lawfully have the data.

**Next steps**

1. Ask your ATS vendor, and compare one or two others.
2. Get a solicitor or data protection adviser to start a Data Protection Impact Assessment before using real CVs, and to confirm your AI Act position.
3. Write criteria for three typical vacancies.
4. With that cleared, test on about 200 past CVs, comparing the AI with two recruiters working independently. Past hiring decisions may carry bias, so don't treat them as the right answer.
5. Look hardest at good candidates the AI ranked low. Agree a pass mark before testing.
6. Run alongside your current process before relying on it.
