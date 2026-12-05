---
name: repo-intelligence-map
description: Generate a deterministic, read-only Turn-0 repository intelligence card (JSON or Markdown) covering scripts, dependencies, CI workflows, deploy configs, skills, templates, and protected paths. Do not use for reading .env files or secrets, mutating repo files, or following symbolic links outside the checkout.
---

# Repo Intelligence Map

Run `scripts/generate-repo-brief.mjs` to produce a deterministic `starlight.repo-intelligence-card.v1` JSON card or scannable Markdown brief for any target repository before planning or editing.

## Inputs

- `--repo <path>`: Target repository directory (defaults to `.`).
- `--format json|markdown`: Output format (defaults to `markdown`).
- `--out <path>`: Optional file destination for writing the generated brief; omit to stream to stdout.

## Outputs

- Structured `starlight.repo-intelligence-card.v1` JSON validated against `schemas/repo-intelligence-card.v1.schema.json`, or a Turn-0 Markdown brief containing:
  - Package metadata, sorted scripts, runtime/dev dependencies, and detected test commands.
  - Presence of `AGENTS.md`, `CLAUDE.md`, and `.claude-plugin/plugin.json`.
  - `.github/workflows/*.yml` workflows and deployment configs (`wrangler.*`, `vercel.json`, `railway.*`, `Dockerfile`).
  - Top-level `skills/` and `templates/` inventories and human-gated `protected_paths`.
  - Deterministic `card_sha256` digest and `security_invariants` counters.

## Dependencies & Boundaries

- Depends only on Node.js built-in modules (`node:fs`, `node:path`, `node:crypto`, `node:url`) and `schemas/repo-intelligence-card.v1.schema.json`.
- **Read-only inspection:** Never modifies target repository files (only writes to explicit `--out` when requested).
- **No symlink traversal:** Uses `lstatSync` and `readdirSync` entry types to skip all symbolic links (`symlinks_followed: false`).
- **No secret reads:** Skips `.env*`, `.pem`, `.key`, `.p12`, `.pfx`, `id_rsa*`, and `credentials.json` (`env_files_read: false`).

## Failure Handling

- If `--repo` does not exist, is not a directory, or is itself a symbolic link, exit with code `1` and an explicit error message.
- If `--format` is anything other than `json` or `markdown`, exit with code `1` before scanning.
- If `package.json` is absent or malformed JSON, emit `package.present: false` safely instead of crashing.

## Verification

1. Run `node scripts/generate-repo-brief.mjs --repo . --format json` and verify `schema === "starlight.repo-intelligence-card.v1"` and `security_invariants.symlinks_followed === false`.
2. Run twice on the same directory and verify identical `card_sha256` digests.
3. Run `node --experimental-strip-types --test scripts/tests/frontier-blueprints.test.mjs` to verify CLI, programmatic API, symlink skipping, and `.env` exclusion.
