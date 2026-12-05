# Example Run: Repo Intelligence Map

## Scenario

An agent enters an unfamiliar repository at Turn 0 and needs an accurate inventory of test commands, CI workflows, deployment files, and protected paths without reading `.env` files.

## Steps Executed

1. Run the Markdown brief generator:

```bash
node scripts/generate-repo-brief.mjs --repo . --format markdown
```

2. Run the JSON card generator for machine-readable checks:

```bash
node scripts/generate-repo-brief.mjs --repo . --format json
```

## Expected Outcome

- Output lists `package.json` test scripts (`validate`, `parity`, `evals`, `kit:test`, etc.), `.github/workflows/ci.yml`, `templates/deploy/` configs, `skills/`, `templates/`, and `protected_paths`.
- `security_invariants` reports `read_only: true`, `symlinks_followed: false`, and `env_files_read: false`.
- Running the command twice produces identical `card_sha256` digests.
