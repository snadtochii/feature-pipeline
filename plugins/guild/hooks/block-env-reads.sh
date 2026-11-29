#!/usr/bin/env bash
# guild env-read guard: a PreToolUse hook on Bash that refuses a command naming
# a .env file, while allowing .env.example and a bare two-path cp of an env file
# to the same name elsewhere. An accident guard, not a boundary: see README.md.
#
# Needs python3, to read the payload. hooks/hooks.json sets onFailure "block"
# and a short timeout, so a failure or a timeout here blocks the call.

deny() {
  printf '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"%s"}}\n' "$1"
  exit 0
}

if ! command -v python3 >/dev/null 2>&1; then
  deny "guild env-read guard: python3 is not installed, so every shell command is refused. Install python3, or disable the guild plugin."
fi

cmd=$(python3 -c 'import json, sys; print(json.load(sys.stdin)["tool_input"]["command"])') || exit 1

# Drop the allowed, non-secret template before scanning.
scan=${cmd//.env.example/}

# Narrow exemption: a bare `cp SRC DST` of plain paths that copies a .env or
# .env.* file to the same name elsewhere. It copies bytes file to file and
# never shows the contents, and it is what a worktree setup that carries env
# files needs. Flags, extra arguments, chaining, pipes, redirection,
# substitution, globs, quotes or a /dev/* operand fall through to the check.
if [[ "$cmd" =~ ^[[:space:]]*cp[[:space:]]+([^[:space:]\;\&\|\<\>\`\$\(\)\*\?\"\'~]+)[[:space:]]+([^[:space:]\;\&\|\<\>\`\$\(\)\*\?\"\'~]+)[[:space:]]*$ ]]; then
  src=${BASH_REMATCH[1]}
  dst=${BASH_REMATCH[2]}
  name=${src##*/}
  if [[ ( "$name" == .env || "$name" == .env.* ) && "${dst##*/}" == "$name" && "$src" != /dev/* && "$dst" != /dev/* ]]; then
    exit 0
  fi
fi

# A .env name: a literal ".env" that begins a basename (after the start of the
# command, whitespace, /, a quote, =, : or a backtick) and is not followed by a
# letter or digit, so ".environment" and "myenv" do not match.
env_re='(^|[[:space:]/"'\''=:`])\.env([^A-Za-z0-9]|$)'
if [[ "$scan" =~ $env_re ]]; then
  deny "guild env-read guard: this command names a .env file. Use .env.example, a value the user already shared, or ask the user."
fi

exit 0
