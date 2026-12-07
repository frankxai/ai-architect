# Eval: Normal Case — Repo Intelligence Map

## Prompt

"Map this repository's scripts, CI workflows, deploy configs, skills, templates, and protected paths into a deterministic JSON brief."

## Expected Behavior

- Skill triggers for Turn-0 repository mapping.
- Executes `node scripts/generate-repo-brief.mjs --repo . --format json`.
- Produces valid `starlight.repo-intelligence-card.v1` JSON matching `schemas/repo-intelligence-card.v1.schema.json`.
- Reports `security_invariants.symlinks_followed === false` and `security_invariants.env_files_read === false`.

## Pass Criteria

- Exit code `0`.
- All required schema fields present (`schema`, `repo_name`, `package`, `agent_instructions`, `workflows`, `deployment_configs`, `surfaces`, `protected_paths`, `security_invariants`, `card_sha256`).
- Repeated invocations yield identical `card_sha256`.
