# 01-etl-job

Every night we convert supplier CSV files into rows in our database. The mapping rules are fully known and can be written as code. A wrong row is a minor nuisance for the finance team and can be undone. 30 runs a month, a day is fine for turnaround, we have software developers, and we are on AWS.

What should we build? Choose the model and harness, the agent setup, how it gets context, tools, how we evaluate it, where it runs, and what it costs per month. Say what would change your answer.
