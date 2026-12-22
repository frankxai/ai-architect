**Build a shortlisting assistant. Don't build automatic rejection.** GDPR Article 22 restricts decisions made solely by automated means that significantly affect people, and recruitment is a textbook case. The EU AI Act also classes CV screening as high-risk. I understand those duties now apply from December 2027, but confirm that with a solicitor.

**What to build**
1. Code receives the CV and removes details the score doesn't need (name, photo, date of birth, address, nationality).
2. The model checks it against written criteria for each vacancy, quoting CV evidence for each one.
3. A second model pass checks that evidence.
4. A recruiter sees a ranked list and decides. Rejection emails use fixed templates and go only after that approval.

Use plain code for hard requirements such as a required licence. No agent framework is needed.

**Model:** Claude Opus 5.6 through Amazon Bedrock on an EU regional endpoint. Test Sonnet 5.6 too, and switch if it does as well on your cases.

**Monthly model cost:** about **$240**, assuming 2,000 assessments, two passes each, 10,000 input and 1,000 output tokens per pass, at list prices of $4/$20 per million tokens. Sonnet 5.6 ($2/$10) would be about $120.

Scoring each CV against five vacancies means five times the cost. Hosting and staff time are extra, and Bedrock pricing may differ. At 3 minutes per CV, human review is about 100 hours a month.

**Safety limits**
- No rejection without a named person's approval. Low scorers must get a real review, not a bulk click.
- CVs are untrusted: hidden text may try to manipulate scores. The model gets no ability to send email or change records.
- Tell candidates AI is used, and give them a way to request reconsideration.
- Complete a data protection impact assessment before using real CVs.
- Set retention periods, restrict access and log every score and decision.
- Test monthly for bias across the grounds in the Employment Equality Acts.
- Set a spending alert and an off switch.

**Next steps**
1. Ask your applicant tracking system vendor what it already offers. Buying may beat building for one coder, but hold it to the same limits.
2. Write criteria for two or three vacancies.
3. With data protection sign-off, have two recruiters independently assess 50 past CVs. Where they disagree, fix the criteria.
4. Measure actual token use and compare both models against those assessments.
5. Run alongside your current process, with scores hidden from recruiters at first, and compare results before relying on it.

I assumed that wrong rejections are serious harm, data should stay in the EU, and you have no tested examples yet. How many vacancies is each CV scored against? That is the biggest unknown in the cost.