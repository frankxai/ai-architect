# Example Run: Frontier Integrations

## Scenario

An engineering team wants to add a Cloudflare Workers AI triage endpoint and a Composio pull-request reader to an existing repository while keeping all mutations behind human approval.

## Steps Executed

1. Inspect `templates/frontier/README.md` and select `cloudflare-workers-agent-edge.template.ts`, `wrangler.template.jsonc`, and `composio-agent-gateway.template.ts`.
2. Confirm `wrangler.template.jsonc` sets `"EXECUTION_ENABLED": "false"` and stores `STARLIGHT_OPERATOR_TOKEN` only via `wrangler secret put`.
3. Verify `composio-agent-gateway.template.ts` routes `GITHUB_LIST_PULL_REQUESTS` as `dry_run_allowed` when `COMPOSIO_API_KEY` is supplied via env, and blocks `GITHUB_MERGE_PULL_REQUEST` with `403 blocked_human_gate` when `humanApproval` is absent.
4. Run the verification suite:

```bash
node --experimental-strip-types --test scripts/tests/frontier-blueprints.test.mjs
```

## Expected Outcome

- Missing `STARLIGHT_OPERATOR_TOKEN` returns HTTP `503` with `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `X-Frame-Options: DENY`.
- Valid token + payload under `8192` bytes returns HTTP `200` with `execution_enabled: false` and `mode: "dry_run"`.
- Zero secret strings appear in staged files.
