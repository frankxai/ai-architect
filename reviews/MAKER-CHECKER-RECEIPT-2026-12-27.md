# Applied AI Architect Amsterdam · Independent review by Codex · Rev 2

27 December 2026 · W4-REV2 · Codex GPT-6.3 Astra · **77/100 · Hold sign-off**

The six public pages match the requested revision. A workshop facilitator can now reproduce all 51 headline calculations and open every case from the account planner. **The deployed MCP interface differs from the code tested at that revision on all three hosts.** Resolve that discrepancy before presenting the service as a reproducible deployment. The scores below cover the public sample only.

[Reviewed commit 73bfb993e378c8e52db5c06644865da41d3c81e4](https://github.com/frankxai/ai-architect/commit/73bfb993e378c8e52db5c06644865da41d3c81e4) · [Rev 1 and its test vectors](CHECKER-CODEX-PUBLIC-REDTEAM-2026-12-27.md) · [Amsterdam Large Enterprise role](https://jobs.ashbyhq.com/openai/36fdedc4-7ffc-44b4-bac7-71cc194e4c35)

## Hiring simulation

I kept the seven dimensions and weights from Rev 1. They belong to the review brief. OpenAI has not supplied or endorsed this scorecard.

| Dimension | Rev 1 | Rev 2 | Evidence and deduction |
|---|---:|---:|---|
| Technical account planning | 11/15 | 11/15 | All nine plans link to cases. Maturity changes the opening advice. No worked decision shows which pilot gives up capacity. |
| Nine-layer enterprise architecture | 11/15 | 12/15 | All 153 layer controls responded. The retention split is explicit. TC-01 still lacks observed denial and recovery on the network write path. |
| Official API, Agents SDK, Codex and MCP accuracy | 10/15 | 10/15 | Both MCP methods respond. Live schemas diverge from local tests. No paired tenant audit samples or approval, refusal and timeout replay. |
| Executive and CISO credibility | 9/15 | 13/15 | Clearer authorship, human gates and scope decisions. Institution-specific approval and evidence remain open. |
| Provenance and evaluation | 8/15 | 12/15 | Arithmetic and denominators reproduce. Secondary claims, historical evaluation runs and one observation date remain unresolved. |
| Visual editorial craft and utility | 7/15 | 11/15 | Accurate labels, usable links and restored focus in simulation. Filter state can diverge. Rendered layouts and touch remain unverified. |
| Enablement reusability | 7/10 | 8/10 | 68 matching pairs and a rename instruction. No independent clean-directory completion record. |
| **Total** | **63/100** | **77/100** | **Hold. No deployment, publication or customer approval is granted.** |

## Live evidence and new finding

**P1-09 · Worker contract mismatch.** From 04:50 UTC on 27 December, I requested the [Studio hub](https://ai-architect-studio-hub.frankxai.workers.dev/), [Customer Zero](https://starlight-customer-zero.frankxai.workers.dev/), [Amsterdam](https://amsterdam-enterprise-ai.frankxai.workers.dev/), [high tech](https://amsterdam-enterprise-ai.frankxai.workers.dev/high-tech), [telecom](https://amsterdam-enterprise-ai.frankxai.workers.dev/telecom) and [financial services](https://amsterdam-enterprise-ai.frankxai.workers.dev/financial-services). All six returned HTTP 200 and matched the local HTML exactly. All nine distinct planner destinations using `.html?uc=` also returned 200 and the intended page.

On each of the three origins, GET `/llms.txt`, `/.well-known/agent-card.json` and `/health` returned 200. POST `/api/mcp` returned 200 for JSON-RPC 2.0 `tools/list` and `tools/call` with `get_portal_summary` and empty arguments. Each list named the four expected tools. Each summary identified the right Worker. All 21 base requests returned `X-Source-Commit: 73bfb993e378c8e52db5c06644865da41d3c81e4`. All three health bodies also reported that revision and read-only status.

I sent the same requests to the checked-in Worker modules through their fetch handlers. **All 15 metadata and MCP bodies differed.** The live health bodies add a source commit. The cards and text indexes are shorter. The differences that affect consumers are reproducible against [the Worker tests](../workers/test-workers.mjs#L229).

| Before | After | Why |
|---|---|---|
| Local tool descriptors carry titles and read-only, destructive, idempotent and open-world hints. All 12 live descriptors omit titles and annotations. | Identify the active build and test each public descriptor against the intended schema. | The local assertions at lines 239–240 cannot pass against these live lists. Missing hints alone establish no write capability. |
| Local summaries include headlineStats, links and provenance.rules. Live summaries expose routes, provenanceRule and portals instead. | Reconcile the contract or version it, then repeat the same requests against all three origins. | A consumer following lines 252–262 cannot read the expected fields. A matching header establishes the reported revision only. |

`node workers/test-workers.mjs` passed **89/89 locally**. I made no deployment changes. Preserve the deployment freeze pending Frank's decision.

## Rev 1 findings

| Finding | Rev 2 disposition | Reproduction or remaining work |
|---|---|---|
| P0-01 | Closed for the six roots | 66 files, 7 HTML, 21 inline scripts, zero verifier errors. A separate all-extension scan including escaped quotes found 36 theme occurrences, only studio and amsterdam. All six embedded Worker pages and the decoded dossier matched their source HTML. The verifier skips JSONC content, so retain the extra scan. |
| P1-01 | Headline arithmetic closed | All 51 vectors and 152 one-input endpoint checks matched. The 85% prevention assumption remains fixed. No net ROI or adoption claim is established. |
| P1-02 | Closed | Nine fractional controls produced 293 labels with no duplicates within any control. Initial markup and bound controls showed UC-04 `0.5 hrs`, TC-01 `2.5 hrs`, TC-02 `€0.90`, FS-02 `€4.50`. |
| P1-03 | Public routes repaired | Six correct pages. No obsolete ENISA slug in the six roots. Telecom links to [the requested directive URL](https://eur-lex.europa.eu/eli/dir/2022/2555/en). Direct GET gave 202 with an empty body, so reader access there remains unconfirmed. See P1-09 for service parity. |
| P1-04 | Closed | Generated Markdown and JSON in memory for 17 cases × tiers 1, 7, 12 and 24. Zero occurrences of `MUST NOT: No ` in 68 Markdown outputs. Ordered guardrails matched all JSON counterparts and every roster size matched its tier. |
| P1-05 | Wording repaired | FS-03 is proposed and OPEN. Legal and CISO must record entity, service, jurisdiction, applicable provisions, owner and test. Preserve the natural-person qualification for credit scoring and assess the intended use before assigning risk. |
| P1-06 | Design repaired, operating proof open | Mode A uses customer-side metadata and correlation IDs with SDK tracing unavailable under ZDR. Mode B uses standard tracing with redaction, role-based access and retention/deletion schedules. Obtain tenant evidence, a sanitized request with allowlist and tool approval, a refusal, a timeout and the corresponding events. Check remote MCP retention separately. |
| P1-07 | Partial | See evidence notes below. Document passes now use DOC PASS. The historical metrics still need replication and one date. |
| P1-08 | Links and simulated focus pass | Nine combinations produced 114 anchors for nine distinct cases. All nine selected the correct dossier on load and responded to a changed case in simulated history. Browser focus and history with filters need follow-up. |
| P2-01 | Open | Work one fictional account through a benchmark, target, sponsor, technical owner, adoption cohort, stop date and next review. Name the displaced pilot. |
| P2-02 | Partial | All six pages disclose independent authorship. Amsterdam includes a print byline but still mixes interview notes and executive content. Verify print rendering. |
| P2-03 | Open | The methodology references a hosted migration guide. Pin the local runner and scorer in the actual cases that still say “OpenAI Evals”. |
| P2-04 | Source repaired, rendering open | All six pages include reduced-motion CSS and fine-pointer hover rules. No explicit smooth-scroll override found. Verify touch and rapid reversals, including the bar-width transition. |
| P2-05 | Partial | All 15 ordinary filter selections kept a matching case. In Telecom select P1, then simulate popstate to TC-02. The workspace shows TC-02 while the grid still lists TC-03. Reconcile history and filters, clear an empty workspace and use aria-pressed on selection buttons. |
| P2-06 | Open | Title-case headings and dense labels remain. Review visible copy separately from source strings. |
| P2-07 | Open | Link the matching versioned starter pack and have another team run its four exercises from a clean directory. Record elapsed time, errors and expected outputs. |
| P2-08 | Notice verified | With synthetic input the CZ-04 skip path showed “captured (simulated)” and explicitly said the result stayed in the browser without transmission or storage. The editable work-email field still permits real input. Prefer a synthetic fixture. |
| P2-09 | Closed | CZ-03 uses the same recovery fraction for value and bars at all three points. Default is 18 of 60 tasks per day, 30%, 90 minutes per day. |

## Calculation record

I ran the five inline calculator sets in Node 24.16.0 VM contexts with a minimal document stub. The embedded datasets matched the two source JSON files. I compared the euro headlines with independently evaluated products of the documented inputs, rounded once to whole euros. Every bar percentage was finite and within 0–100. The stored default amounts matched. Each row moves all inputs together. Values are annual except CZ-04.

| Case | Minimum € | Default € | Maximum € |
|---|---:|---:|---:|
| UC-01 | 25 | 51,840 | 17,280,000 |
| UC-02 | 10 | 10,080 | 648,000 |
| UC-03 exposure | 50 | 61,440 | 30,000,000 |
| UC-04 | 100 | 28,800 | 1,123,200 |
| CZ-01 | 417 | 90,000 | 8,212,500 |
| CZ-02 exposure | 25 | 38,400 | 18,000,000 |
| CZ-03 | 42 | 45,000 | 13,140,000 |
| CZ-04 per month | 1 | 22,350 | 22,455,000 |
| HT-01 | 4,800 | 1,214,400 | 78,000,000 |
| HT-02 | 390 | 1,614,600 | 374,400,000 |
| HT-03 | 2,400 | 862,155 | 52,000,000 |
| TC-01 | 1,500 | 1,795,500 | 115,200,000 |
| TC-02 | 8,640 | 2,835,000 | 378,000,000 |
| TC-03 | 720 | 162,000 | 19,800,000 |
| FS-01 | 840 | 421,200 | 86,400,000 |
| FS-02 | 2,400 | 2,203,200 | 324,000,000 |
| FS-03 | 4,800 | 3,174,000 | 263,250,000 |

UC-01 counts planners and ten hours per planner-week. UC-01 and UC-02 recover half of rework only. CZ-01 recovers half of rediscovery time. At 85% prevention, UC-03 shows €52,224 avoided against €36,000 review effort. CZ-02 shows €32,640 avoided against €64,000 review effort, **a €31,360 annual shortfall** before other costs. CZ-04 measures modeled demand.

## Evidence and limits

[Amsterdam data](../data/amsterdam-enterprise.json) lines 4105, 7693–7704, 9864–9866 and 10261–10262 distinguish [NIS2 articles 2–4](https://eur-lex.europa.eu/eli/dir/2022/2555/oj/eng) from the [DORA article 1(2) sector-specific relationship](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?uri=OJ%3AC%3A2023%3A328%3AFULL#page=12) for covered financial entities. [AI Act Annex III 5(b)](https://ai-act-service-desk.ec.europa.eu/en/ai-act/annex-3) distinguishes natural-person creditworthiness from financial fraud detection. The EU-only customer preference is separate from the [GDPR article 35](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) impact assessment for likely high-risk processing. Lines 4537, 4626, 4662–4663 and 10219 describe the two modes. Compare [SDK tracing](https://openai.github.io/openai-agents-python/tracing/) and [API data controls](https://developers.openai.com/api/docs/guides/your-data/).

SpaceX/xAI engineering details, RAN Guardian timing, SAP energy savings and financial-sector announcement claims now carry OPEN qualifications. Obtain primary publications before quoting them. The portal-wide “official public sources only” language still overstates that evidence. [Customer Zero](../portals/public/customer-zero/index.html#L1154) labels Eval-50 and 34/34 as internal historical reports pending replication. Obtain corpus, split, revision, scorers, failures and per-case results. The [28 November PR observation](../data/public-flagships.json#L4222) correctly gives **282 / 402 verified (70.15%)**, also 58.75% of 480 open. The 9 December limits remain 0/27 checkout and 5/27 capture. Lines 1333 and 1372 still describe historical gaps as current and leave 0/26 gate receipts undated.

The VM recorded focus restoration for 272 left/right key events, 153 layer activations, 68 tier selections, 17 case selections and both selector types across all nine plans. It checked arrow cancellation and active panel labels. Humanizer informed the prose. Emil Design Engineering informed focus, touch, reduced-motion and interruption checks. Browser admission was held at 1.5 GB free against an 8.5 GB opening threshold. Actual keyboard focus, touch targets, interrupted motion, 375/1440 px layout, contrast, overflow and print remain visually unverified.

## Private review summary

W4-A by Gemini 4 Neon supplied the original ratings. W4-FIX-PRIVATE reported the repairs. These are historical scores with no post-fix rescore.

| Portal | W4-A score | P0 / P1 / P2 | Sliders / widgets | Reported P1 fixes |
|---|---:|---:|---:|---:|
| Private Portal 1 (Solar/ERP) | 94/100 | 0 / 1 / 4 | 14 / 5 | 1/1 |
| Private Portal 2 (Property Ops) | 86/100 | 0 / 3 / 2 | 13 / 5 | 3/3 |
| Private Portal 3 (Boutique Hospitality) | 88/100 | 0 / 3 / 3 | 15 / 4 | 3/3 |
| **Total** | — | **0 / 7 / 9** | **42 / 14** | **7/7** |

The repair report records 264/264 offline SHA-256 vectors and zero private verification errors. I inspected the original scorecard and independently reran the private verifier on three HTML files, seven inline scripts, zero errors. I did not repeat the vector suite or rescore private workflows. The nine P2 items have no consolidated closure evidence.

## Review provenance

Codex independently reviewed W4-FIX-PUBLIC and W4-FINISH-PUBLIC. The coordinating Antigravity lane delegated this receipt only. The assigned worktree was `ai-architect-godmode-20261227`, repository `frankxai/ai-architect`, branch `agent/antigravity/applied-ai-architect-2027-studio`. Routing guard and explicit-file check passed. The general lane check identified the coordinator's reservation. The owner-scoped check found no competing owner for this file. Root `AGENTS.md` SHA-256 `43A67F8047C9830E25AF03A0BA2A03615F3F705F008B5A64DF798227BF048AFB`. No deeper review instructions were present.

```text
node scripts/verify-all.mjs --public portals/public data methodology-v4 codex-squads chatgpt-sites-dossier workers
node workers/test-workers.mjs
node scripts/verify-all.mjs --public reviews/MAKER-CHECKER-RECEIPT-2026-12-27.md
```
