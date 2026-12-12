#!/usr/bin/env bash
# Blocks Claude Code from committing on, or pushing to, main/master.
# Wired up as a PreToolUse hook on Bash in .claude/settings.json. See docs/contributing.md §5.
set -euo pipefail

cmd=$(jq -r '.tool_input.command // ""')

# Only look at commands that commit, push or merge.
if ! grep -Eq '(^|[^[:alnum:]_-])git([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*[[:space:]]+(commit|push|merge)([[:space:]]|$)' <<<"$cmd"; then
  exit 0
fi

block() {
  echo "Blocked by .claude/hooks/protect-main.sh: $1" >&2
  echo "Work on a feature branch and open a pull request (docs/contributing.md)." >&2
  exit 2
}

protected='(main|master)'

# Pushing to main explicitly: `git push origin main`, `HEAD:main`, `:main`, `+main`, refs/heads/main.
if grep -Eq 'git([[:space:]].*)?[[:space:]]push([[:space:]].*)?[[:space:]]([^[:space:]]*:)?\+?(refs/heads/)?'"$protected"'([[:space:]]|$)' <<<"$cmd"; then
  block "pushing to main is not allowed."
fi

# Committing, merging or a bare push while main is checked out.
dir=${CLAUDE_PROJECT_DIR:-.}
branch=$(git -C "$dir" branch --show-current 2>/dev/null || true)
if [[ "$branch" =~ ^$protected$ ]]; then
  if grep -Eq 'git([[:space:]].*)?[[:space:]](commit|merge)([[:space:]]|$)' <<<"$cmd"; then
    block "you are on '$branch'; committing or merging here is not allowed."
  fi
  if grep -Eq 'git([[:space:]].*)?[[:space:]]push([[:space:]]|$)' <<<"$cmd"; then
    block "you are on '$branch'; pushing from it is not allowed."
  fi
fi

exit 0
