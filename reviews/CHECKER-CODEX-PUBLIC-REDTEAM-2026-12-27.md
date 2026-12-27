# Public portfolio red-team review | Codex W4-B

**27 December 2026 · Revision 1 · Independent checker · Hold for repair**

**63/100. I would invite the candidate to a technical working session. I would hold the portfolio back from customers and the hiring panel.** An architect can lead a useful discovery workshop with this material. A finance lead can also move one control, multiply the displayed inputs and get a different answer. A CISO can find client identifiers in the source of every page. Those two observations outweigh the volume of material.

The [Amsterdam Large Enterprise posting](https://jobs.ashbyhq.com/openai/36fdedc4-7ffc-44b4-bac7-71cc194e4c35) calls for technical ownership through adoption and measured impact. The weights below come from the review brief. This is a hiring simulation, with no evidence of an official OpenAI scoring scheme or a population distribution that could establish a percentile. The sample falls short of exceptional production and team-enablement proof.

| Dimension | Score | Evidence driving the decision |
| --- | ---: | --- |
| Technical account planning | 11/15 | Clear commercial and technical split, useful discovery questions, exit criteria and expansion triggers. Nine selector combinations reduce to three industry plans with three introductory notes. No worked portfolio-level resource decision. |
| Nine-layer enterprise architecture | 11/15 | All 153 layer records have summaries, platform fit, components and failure modes. TC-01 explicitly leaves the network write-path test open. I cannot trace a live denial, recovery or production outcome through this system. |
| Official API, Agents SDK, Codex and MCP accuracy | 10/15 | Good Responses, read-only MCP, SDK and Codex role separation. Missing retention-dependent trace design and a reproducible request, refusal and tool-approval record. |
| Executive and CISO credibility | 9/15 | 23 objections with owners or actions, human review and exit plans. Overstated compliance, ambiguous institutional affiliation and unfinished data-control decisions weaken the presentation. |
| Provenance and evaluation | 8/15 | BBVA and Dutch account boundaries hold. The Starlight limitations are candid. Several evidence chains and model calculations do not hold up to reproduction. |
| Visual editorial craft and utility | 7/15 | Strong interactive coverage. Broken destinations, input precision, focus loss and misleading controls affect a workshop. Pixel quality remains unverified. |
| Enablement reusability | 7/10 | 68 tier variants, 19 consistent repository references and 32 exercises. Generated instructions introduce double negatives. No independent team completion receipt. |
| **Total** | **63/100** | **One P0, eight P1s. Do not release this revision.** |

## Revision under review

Codex W4-B authored this review independently. The assignment identifies OpenCode GLM-5.3 and DeepSeek V4.1 Flash as makers. Attribution comes from the assignment. No portal edits, staging, deployment or browser tests were performed. The delegated file falls under the coordinating Antigravity lane. Routing guard and explicit-file check passed in the assigned worktree of [frankxai/ai-architect](https://github.com/frankxai/ai-architect), branch `agent/antigravity/applied-ai-architect-2027-studio`, worktree `ai-architect-godmode-20261227`. Root `AGENTS.md` SHA-256 `43A67F8047C9830E25AF03A0BA2A03615F3F705F008B5A64DF798227BF048AFB`. No deeper review instructions were present.

Base commit `6284bba65663d3b63d8955f3a3ab689cb5787350` excludes the untracked build. The reviewed 58-file tree SHA-256 is `7240ef89fea14ca40d0e6bc01e569cb37a795c2c0597a412bedda818c62bd29e`. Hash sorted repository-relative paths with forward slashes, each followed by NUL, raw bytes and NUL. The five roots are those in the verification command below. Paths and line numbers refer to this snapshot.

| Key | File | SHA-256 prefix | Data assignment | fmt / buildAgentsMd / renderWorkspace |
| --- | --- | --- | ---: | --- |
| S | `portals/public/studio-hub/index.html` | `66b41bd459fd2b06` | 1432 | 1925 / 1971 / 2446 |
| C | `portals/public/customer-zero/index.html` | `79a8bfc0c4754aeb` | 1474 | 2213 / 2259 / 2734 |
| A | `portals/public/amsterdam-enterprise/index.html` | `70b71fe6c8ea58f1` | 1541 TAP | launcher |
| H | `portals/public/amsterdam-enterprise/high-tech.html` | `37c79df512148ec2` | 1717 | 2347 / 2393 / 2868 |
| T | `portals/public/amsterdam-enterprise/telecom.html` | `862b9090d6061170` | 1731 | 2228 / 2274 / 2749 |
| F | `portals/public/amsterdam-enterprise/financial-services.html` | `33861ab006138708` | 1819 | 2340 / 2386 / 2861 |

Below, **D** means `data/amsterdam-enterprise.json`, **P** means `data/public-flagships.json`, **JS** means `portals/shared/portal-core.js` and **CSS** means `portals/shared/portal-core.css`. The table maps shared functions to their actual inline copies.

## P0 | Privacy boundary

**P0-01 · The zero-leak check failed.** CSS lines 53–55 contain three private theme keys. `scripts/build-portals.mjs:40–45` copies them into S:93–95, C:92–94, A:91–93, H:82–84, T:82–84 and F:82–84. All 18 selectors are readable in source despite being inactive. Two are distinctive client abbreviations. The third is a surname also used legitimately in the candidate byline. This is a source disclosure in the build. There is no evidence here of a live client-record breach. This public report deliberately omits the keys.

**Fix and retest.** Restrict public builds to the two public themes actually selected at line 2. Keep private themes out of public inputs. Regenerate all six pages and any embedded copies before distribution. At `scripts/verify-all.mjs:27–39,49,70–81`, enforce a public theme allowlist, fail missing roots and scan Python and filenames as well. Test that an extra dummy theme fails without printing its value. Require zero unexpected keys in final bytes and verify that the author credit remains intact.

**Coverage.** I enumerated all files including hidden entries under the five requested roots, checked paths and text against the verifier patterns plus abbreviated identifiers, personal contacts, local paths and hosts, key formats and private document links. I checked `codex-squads/case_reader.py`, skipped by the supplied extension filter, and confirmed the decoded HTML at `chatgpt-sites-dossier/worker.mjs:56` equals `chatgpt-sites-dossier/index.html` byte for byte. The author byline at lines 6 and 448, synthetic email placeholder C:1946 and loopback example P:4620 are expected. No additional actionable contact, credential or private path match surfaced. Pattern checks cannot certify absence of all confidential information.

## P1 | Fix before distribution

### P1-01 · Six value models disagree with their published assumptions

JS:315–345 and 367–408 combine dataset labels with a custom function that takes precedence over the stored result. Five differences change the method or metric. One changes the time unit. In CZ-04 the same card pairs a monthly label with an annual number. P:5559 also specifies €64,000 of annual review effort, which exceeds the displayed modeled benefit of €32,640.

| Case and source | Before | After | Why |
| --- | --- | --- | --- |
| UC-01 S:1783–1802, P:441–443 | €55,037 | €51,840 under the documented formula | The displayed planner count affects only subtext. Restore planners × weeks × 10 hours × rework × 50% × plans × hourly rate. |
| UC-02 S:1803–1820, P:1427–1429 | €44,928 | €10,080 | Apply 50% to rework alone. The code also reduces baseline work. |
| UC-03 S:1821–1838, P:2414–2416 | €52,224 avoided | Show €61,440 exposed separately | The 85% prevention assumption converts exposure into avoided rework. |
| CZ-01 C:2074–2091, P:4547–4549 | €162,000 | €90,000 | Code assumes 90% recovery against the stated 50%. |
| CZ-02 C:2092–2109, P:5559–5561 | €32,640 avoided | Show €38,400 exposed separately | State and vary the 85% prevention assumption. Include the review cost in any net decision. |
| CZ-04 C:2128–2145, P:7608–7611 | €268,200 per year | €22,350 per month | Keep the unit consistent across labels, calculations, print and fallback. |

Choose one versioned formula per metric. Generate the displayed label, defaults, fallback, chart and explanation from it. Retest the 51 vectors below and vary each input individually. Separate released capacity from cash savings. To claim ROI, implement the costs, adoption and conversion fractions in `methodology-v4/04-quantified-roi.md:17–48`, or call this a gross capacity estimate and leave net ROI open.

### P1-02 · Display precision changes the inputs a buyer sees

JS:65–76,330,378 rounds nearly every unit before display. Calculations use the original decimals. TC-02 shows €1 times 3,150,000 minutes next to €2,835,000. FS-02 shows €5 per contact while the math uses €4.50.

| Before | After | Why |
| --- | --- | --- |
| UC-04 1 hrs, TC-01 3 hrs, TC-02 €1, FS-02 €5 | 0.5 h, 2.5 h, €0.90, €4.50 | P:3342, D:4427,5449,9023. Preserve precision implied by step and currency. Also correct D:5462 and 9046. |

Test the nine fractional-step inputs across eight cases, including quarter hours and half percentages. Confirm adjacent values never display the same label.

### P1-03 · Public navigation fails at the advertised destinations

Two GET passes returned HTTP 404 for all six canonical URLs at S/C/A/H/T/F:10. S:1124–1125,1182–1187,1412–1413 and T:1195–1196 send readers to these hosts. The failing routes are the roots of `ai-architect-studio-hub.frankxai.workers.dev` and `starlight-customer-zero.frankxai.workers.dev`, plus `/`, `/high-tech`, `/telecom` and `/financial-services` at `amsterdam-enterprise-ai.frankxai.workers.dev`. These may be planned deployments. They cannot currently serve as evidence. T:1390 and D:4096 also link to a 404 at ENISA's `/topics/cybersecurity-policy/nis-directive-new`.

Use reachable approved destinations or supply a self-contained review bundle with working relative links. Replace the stale ENISA URL with the [directive](https://eur-lex.europa.eu/eli/dir/2022/2555/en). Retest all routes for correct page identity and status. Deployment remains outside this review.

### P1-04 · Downloaded guardrails negate themselves

JS:111–125 prepends `MUST NOT:` to 86 clauses already starting with “No”. One example becomes “MUST NOT: No autonomous refund…” in the FS-02 Markdown. See P:271, D:4331,8917,9914. JSON at JS:139–153 keeps the original prohibition. This creates ambiguity for a second team importing the Markdown.

Render each complete sentence unchanged under a guardrails heading. Compare the ordered Markdown rules with JSON across all 68 pairs. Require consistent human authority for refunds, deployment, network changes and external sends. Include a short instruction for renaming the prefixed download at JS:687 to `AGENTS.md` in a fresh pack directory, after review.

### P1-05 · A compliance claim precedes the applicability decision

D:109,7791,9847 calls FS-03 compliant while D:10244–10248 still requires mapping. D:4093–4096 and T:1389 treat telecom as uniformly essential. [NIS2 articles 2–4](https://eur-lex.europa.eu/eli/dir/2022/2555/en) distinguish scope and entity classification. [DORA article 1(2)](https://eur-lex.europa.eu/eli/reg/2022/2554/oj) specifies the sector-specific relationship for relevant financial entities. A combined checklist alone cannot establish compliance.

Retitle FS-03 as a proposed evidence workflow. Record entity, service, jurisdiction, applicable provisions, control owner and outstanding test. For D:7685–7690 distinguish credit scoring from the financial fraud detection exception in [AI Act Annex III 5(b)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3). Separate the customer’s EU-only rule at D:7675–7680 from GDPR obligations and identify the [article 35](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) impact-assessment trigger. Require legal and CISO disposition before changing OPEN to accepted.

### P1-06 · The proposed audit trail depends on the retention setting

D:4149,4611,4648 asks for zero-retention confirmation while relying on Agents SDK traces for evidence. D:8156 says coverage is confirmed per contract in a hypothetical case, while D:7680 still requests confirmation. [OpenAI's Python SDK tracing guide](https://openai.github.io/openai-agents-python/tracing/) says tracing is unavailable for ZDR organizations. [API data controls](https://developers.openai.com/api/docs/guides/your-data/) separately cover application state and retention by remote MCP servers.

Provide two tested configurations. For ZDR, demonstrate an approved customer-side audit event containing only permitted metadata and a correlation ID. For ordinary tracing, show redaction, access, retention and deletion. Include a sanitized Responses request with the [MCP tool allowlist and approval policy](https://developers.openai.com/api/docs/guides/tools-connectors-mcp/), a refused call, a timeout and the observed audit event. Keep tenant claims OPEN until there is evidence for that tenant. D:4651–4655 correctly identifies the missing write-path test.

### P1-07 · Measured and passed claims exceed what a reader can verify

- D:573–604 labels detailed manufacturing and routing assertions measured while linking corporate homepages. D:4018–4052,4638–4642 attributes the one-minute result jointly to MINDR and RAN Guardian. [Google Cloud's published account](https://cloud.google.com/transform/101-real-world-generative-ai-use-cases-from-industry-leaders) supports MINDR for major-event management. The supplied category page does not establish a second agent's timing or the separate SAP energy claim. D:7630–7658 similarly relies on a newsroom and category index. Cite each specific publication, scope, date and metric or downgrade the unsupported portion to OPEN.
- P:4341–4359,4450,4699–4706 and C:1148–1166 present perfect retrieval and 34/34 risk results. The cited repository landing page and the public pack do not establish the exact corpus, held-out split, run revision, scorers or per-case results. The limitation on answer quality at P:4450 is appropriate. Provide a sanitized run receipt with those fields, failure examples and repeatable command, or label these as internal historical reports pending replication.
- C:1182,1366–1379 and P:4199–4234 describe old observations as current and omit the denominator. The 282 drafts were among 402 verified, as P:5538 and 5735 explain. They represent 58.75% of 480, or 70.15% of 402. Restore that denominator, date the gate-receipt count and replace “today” with the actual observation date. Keep the 0/27 checkout and 5/27 capture limits visible.

Retest with a reader following each claim to its exact source without private access. A document review PASS and an observed production test need separate labels. JS:455–470 currently uses the measured badge style for any PASS.

### P1-08 · The planning tool promises navigation and loses keyboard context

| Before | After | Why |
| --- | --- | --- |
| A:1603–1606 renders use-case IDs as spans. A:1623 promises that each opens a dossier. | Link every ID to a recognized case parameter. Select the corresponding case on load and on history changes. | All nine simulated plans contain only one anchor, to the industry page. JS:163–173 starts on the first case. Test a non-first case in every industry. |
| JS:605–650 replaces the focused tab on every arrow key. JS:665–681 does the same for layer and tier controls. A:1609–1643 replaces the selector. | Preserve controls or restore focus to the selected replacement, associate tabs and panels, and prevent default arrow scrolling. | A keyboard user must be able to traverse all stages and change case without restarting navigation. Verify repeated arrows and rapid changes on a rendered build. |

## P2 | Improvements for the next revision

| ID and location | Before | After | Why |
| --- | --- | --- | --- |
| 01 · A:1541,1566–1632, D:133,742–750 | The maturity selector changes only introductory advice. | Work one clearly fictional account through a quantified target, sponsor, technical owner, comparator, stop date, adoption cohort and next review. Explain which other pilot loses capacity. | A panel can then judge a consequential prioritization decision. |
| 02 · A:7–17,1223–1225,1484 | The hero reads like an OpenAI operating document. Interview talking points appear in the executive flow. | Add the independent work-sample byline from `chatgpt-sites-dossier/index.html:625` to screen and print. Separate candidate notes. | Clarifies authorship and audience. |
| 03 · D:1167,1319,4611,8229–8234, `methodology-v4/06-official-docs-tech-review.md:31–33` | “OpenAI Evals” alternates between shorthand and an explicit open-source reference. | Identify the pinned local runner and scorer. Keep the [hosted service retirement](https://developers.openai.com/api/docs/guides/evals/) distinct from the open-source repository. | The methodology correctly records the shutdown. No hosted API execution was observed. |
| 04 · JS:213, S:2605, C:2893, H:2223, T:2104, F:2216, CSS:426–429,853–859 | Explicit smooth scrolling can bypass the CSS reduced-motion rule. Hover movement is unconditional. | Use CSS-controlled scrolling and restrict hover movement to fine pointers with hover. Test immediate reversal and repeated target activation. | Protects reduced-motion and touch users. |
| 05 · JS:178–186,697–707 | Changing a filter refreshes the grid alone. The visible dossier may be excluded by that filter. | Retain a matching selection or choose the first result and refresh the workspace. Expose a clear empty state and button selection semantics. | Prevents copying a brief from a hidden selection. |
| 06 · S:7,1143, C:7,1140, H/T/F:1184, F:1294 | Title case and dense headings recur. The copy scanner also flags code and placeholder punctuation. | Use sentence case for prose and actions. Review visible warnings separately from code tokens. | Improves scanning without damaging product names. |
| 07 · JS:139–153,530–545, `codex-squads/README.md:15–54` | The JSON download describes a roster. The separate repository contains the skill, reader, MCP setup and exercises. | Link a versioned matching pack with its setup, four exercises and expected output. Have a second team run it from a clean directory and record time and errors. | A generated manifest alone cannot establish team readiness. |
| 08 · C:1964,1976–1980,2004–2010 | A labeled demo changes to a green “captured” result and describes a store. | Use synthetic input and explicitly state that the simulated result stayed in the page. | The widget provides no receipt for an actual submission. |
| 09 · C:2110–2126, P:6584–6586 | CZ-03 credits all recoverable tasks while the second bar leaves 10% stalled. | Apply one recovery rate to both chart and benefit, or specify different populations. | At defaults 18 tasks/day are credited but roughly two remain stalled. |

## Reproduction and positive evidence

**Node VM.** I evaluated inline scripts with a small document stub, exposed the existing closure functions in memory and exercised all eight stages for all 17 cases. All 136 stage renders returned markup. All 17 stage-three mounts produced nonempty content without exceptions. The five embedded case objects matched the datasets by JSON serialization. All nine TAP combinations produced markup. This checks initial rendering and calculations. It cannot certify pointer events, keyboard behavior, chart layout, real file saving or tool calls.

**ROI vectors.** Values are euro headlines, rounded as displayed, with every input at its minimum, default or maximum simultaneously. Independent calculations used the dataset assumptions, including the underlying €0.90 and €4.50 rates. All 51 results were finite with bar percentages in range. 33 agree with the documented metric and period. The other 18 belong to the six cases in P1-01.

| Case | VM min | VM default | VM max | Dataset-based min / default / max if different |
| --- | ---: | ---: | ---: | --- |
| UC-01 | 439 | 55,037 | 2,517,120 | 25 / 51,840 / 17,280,000 |
| UC-02 | 216 | 44,928 | 2,116,800 | 10 / 10,080 / 648,000 |
| UC-03 | 43 | 52,224 | 25,500,000 | 50 / 61,440 / 30,000,000 exposure |
| UC-04 | 100 | 28,800 | 1,123,200 | Same |
| CZ-01 | 750 | 162,000 | 14,782,500 | 417 / 90,000 / 8,212,500 |
| CZ-02 | 21 | 32,640 | 15,300,000 | 25 / 38,400 / 18,000,000 exposure |
| CZ-03 | 42 | 45,000 | 13,140,000 | Same, with chart caveat |
| CZ-04 | 14 | 268,200 | 269,460,000 | 1 / 22,350 / 22,455,000 monthly |
| HT-01 | 4,800 | 1,214,400 | 78,000,000 | Same |
| HT-02 | 390 | 1,614,600 | 374,400,000 | Same |
| HT-03 | 2,400 | 862,155 | 52,000,000 | Same |
| TC-01 | 1,500 | 1,795,500 | 115,200,000 | Same |
| TC-02 | 8,640 | 2,835,000 | 378,000,000 | Same |
| TC-03 | 720 | 162,000 | 19,800,000 | Same |
| FS-01 | 840 | 421,200 | 86,400,000 | Same |
| FS-02 | 2,400 | 2,203,200 | 324,000,000 | Same |
| FS-03 | 4,800 | 3,174,000 | 263,250,000 | Same |

**Evidence that held up.** D:7380,7450–7467,8079 correctly uses 100,000+ for [BBVA](https://openai.com/index/bbva/) and leaves 120,000 unconfirmed. D:517,629–641,2832,3033 keeps ASML and Philips internal savings OPEN. [Deutsche Telekom](https://openai.com/index/deutsche-telekom/) supports the monthly user scale at D:5487. C:1366–1379 names material operational limitations. Keep these distinctions.

**Squads.** The 17 × 4 Markdown/JSON pairs generated in memory had the expected 1/7/12/24 agents, guardrails and integration requirements. All 19 distinct repository URLs and counts matched `codex-squads/github-official-sources.json:1–end`. Public GitHub repository API reads returned 19/19. Twelve counts matched exactly. Seven moved upward by 1–5 stars since the snapshot. For example, [Codex](https://api.github.com/repos/openai/codex) returned 140,164 versus 140,159 stored. Treat these as dated observations. All eight smoke files contain four cases with assertions. No paid inference or end-to-end Codex onboarding was run.

**Links.** Of 70 static local references across six pages, 63 resolved locally and seven root links depend on hosting at separate origins (S:1118,1123,1177,1411 and C:1117,1123,1455). The GET check covered 64 normalized URL targets across page links and dataset URL fields, including the 19 GitHub API substitutions. Seven returned 404, four returned 403 (xAI, two ISO pages and TelcoTitans), and the Commission data-protection page returned 429. Access-limited responses remain unresolved. HTTP success alone does not establish source relevance.

**Design limits.** Humanizer and Emil design engineering were read and applied to the review. CSS:141–146,474–496,603–616,837–868 supplies a bounded desktop layout, a 960px collapse, 680px phone rules, horizontal overflow handling, reduced motion and print styles. A 375px viewport takes both narrow rules. A 1440px viewport takes the desktop defaults. Focus-visible styling exists on all six pages. CSS:253–268,422–429,598 uses interruptible transitions, including a width animation. No browser was launched by instruction. Actual focus, touch targets, interrupted transitions, cropping, fonts, print and contrast still need rendered checks. The automatic design hook reported incomplete coverage. No visual approval is implied.

**Requested checks.** Both exited 0. The Python summary below is verbatim. The 235 individual warning records are omitted. They comprise 230 W1 em-dash matches, three W3 stock-word matches (C:1877,1887,1888) and two W8 punctuation matches (C:1637, S:1626).

```text
node scripts/verify-all.mjs --public portals/public data methodology-v4 codex-squads chatgpt-sites-dossier
verify-all (public): scanned 58 files (7 HTML, 21 inline JS blocks)
PASS: 0 errors.

python <design-repo>/scripts/verify_anti_slop.py -Path portals/public
verify_anti_slop  files=6  blocks=0  warns=235
RESULT: PASS with warnings (review the copy tells)
```

The Python command ran with the requested absolute path. Its local directory is redacted here. The seventh HTML is the executive dossier. A positive syntax result cannot settle the privacy, arithmetic or destination checks.

**Decision for the next revision.** First isolate the public assets. Then fix the six calculations, precision and downloads before rehearsing one complete account decision. A strong retest would have another team reproduce a TC-01 read-only pilot from the pack, compare it with manual incident triage and explain who stops expansion when evidence fails. Keep this revision and compare the next frozen build against each finding.
