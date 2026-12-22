#!/usr/bin/env bash
# Usage: decide/evaluation/run.sh <round-dir>     (needs the claude CLI and jq)
# Runs each prompt twice (A: model alone, B: same prompt with decision_brief attached), then a blind judge.
# It leaves its temporary working directory in place.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
round="$(cd "$1" && pwd)"
repo="$(cd "$here/../.." && pwd)"
work="$(mktemp -d)"
printf '{"mcpServers":{"architect":{"command":"node","args":["%s/mcp/server.mjs"]}}}' "$repo" > "$work/mcp.json"
cd "$work"
common=(--model sonnet --tools "" --strict-mcp-config --setting-sources "" --no-session-persistence)

# B keeps the event stream so a tool call that never happened, or failed, is visible.
with_tool() {
  local n="$1" name="$2"
  timeout 600 claude -p "${common[@]}" --mcp-config "$work/mcp.json" --allowedTools mcp__architect__decision_brief \
    --output-format stream-json --verbose < "$n.prompt.txt" > "$work/$name.jsonl"
  jq -rj 'select(.type=="result") | .result' "$work/$name.jsonl" > "$n.B.md"
  jq -s '{calls: [.[] | select(.type=="assistant") | .message.content[] | select(.type=="tool_use")] | length,
          errors: [.[] | select(.type=="user") | .message.content[]? | objects | select(.type=="tool_result" and .is_error==true)] | length}' \
    -c "$work/$name.jsonl" > "$n.B.calls.json"
}

for p in "$round"/*.prompt.txt; do
  n="${p%.prompt.txt}"
  [ -s "$n.A.md" ] || timeout 600 claude -p "${common[@]}" < "$p" > "$n.A.md" &
  [ -s "$n.B.md" ] || with_tool "$n" "$(basename "$n")" &
done
wait
node "$here/judge.mjs" "$round"
