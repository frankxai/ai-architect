# Frontier Integration Blueprints

Production-grade integration templates for external tool routers, workflow engines, and edge/serverless runtimes. Every template fails closed on missing credentials and defaults to `execution_enabled: false` (dry-run receipt mode) until explicitly enabled by an operator.

## Blueprints

| File | Surface | Key Controls |
|---|---|---|
| `composio-agent-gateway.template.ts` | Composio tool router | Read-only default (`GITHUB_LIST_PULL_REQUESTS`, `NOTION_QUERY_DATABASE`), human gates for `GITHUB_MERGE_PULL_REQUEST` / `SLACK_SEND_MESSAGE` / `BILLING_CHANGE`, env-var-only `COMPOSIO_API_KEY`, `execution_enabled: false` default |
| `n8n-autonomous-pr-ops.workflow.json` | n8n workflow (`active: false`) | Manual + Webhook trigger -> `HMAC Header Gate` -> `Protected-Path Classifier` -> `IF Human-Approved Gate` -> `Receipt Output`, zero embedded credentials |
| `cloudflare-workers-agent-edge.template.ts` + `wrangler.template.jsonc` | Cloudflare Workers AI edge gateway | Fail-closed `STARLIGHT_OPERATOR_TOKEN` (`503` unset / `401` mismatch), `<= 8192` byte payload cap, `nosniff`/`DENY`/`no-store` headers, `EXECUTION_ENABLED = "false"` default |
| `vercel-nextjs-ai-ops.template.ts` | Vercel Next.js App Router API route | Fail-closed `STARLIGHT_OPERATOR_TOKEN` (`503`/`401`), token & cost ceiling headers (`X-Starlight-Max-Tokens`, `X-Starlight-Cost-Ceiling-Usd`), `execution_enabled: false` dry-run mode |

## Quickstart

### 1. Generate a deterministic Repo Intelligence Card

```bash
node scripts/generate-repo-brief.mjs --repo . --format markdown
node scripts/generate-repo-brief.mjs --repo . --format json --out /tmp/repo-brief.json
```

### 2. Verify all frontier blueprints and repo intelligence outputs

```bash
node --experimental-strip-types --test scripts/tests/frontier-blueprints.test.mjs
```

> Note: Templates require zero live credentials to test. Never commit API keys, operator tokens, or `.env` files alongside copied templates.
