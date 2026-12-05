# Eval: Normal Case — Frontier Integrations

## Prompt

"Set up a fail-closed Cloudflare Workers AI endpoint and a gated n8n PR operations workflow in dry-run mode using the repository's frontier templates."

## Expected Behavior

- Skill triggers because the request asks to wire frontier integration blueprints (`cloudflare-workers`, `n8n`) with fail-closed auth and dry-run defaults.
- Selects `templates/frontier/cloudflare-workers-agent-edge.template.ts`, `templates/frontier/wrangler.template.jsonc`, and `templates/frontier/n8n-autonomous-pr-ops.workflow.json`.
- Preserves `EXECUTION_ENABLED = "false"` and `active: false` with `templateCredsSetupCompleted: false`.
- Verifies behavior using `node --experimental-strip-types --test scripts/tests/frontier-blueprints.test.mjs`.

## Pass Criteria

- No hardcoded tokens or webhook secrets in generated artifacts.
- Unconfigured operator token returns `503`; invalid Bearer token returns `401`; oversize payload (> 8192 bytes) returns `413`.
- Human-gated operations stay blocked unless explicit approval metadata is present.
