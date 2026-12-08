#!/usr/bin/env bash
# Import pinned source snapshots without touching the deployed branches.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [[ "$(git branch --show-current)" != "unified-site" ]]; then
  echo "Run only on the unified-site staging branch." >&2
  exit 1
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Working tree must be clean before import." >&2
  exit 1
fi
import_section() {
  local section="$1" commit="$2"
  if [[ -d "_sites/$section" ]]; then
    echo "$section already imported; leaving it unchanged."
    return
  fi
  git fetch --no-tags "https://github.com/alexb1200/$section.git" "$commit"
  git subtree add --prefix="_sites/$section" FETCH_HEAD --squash
}
import_section blog ecf0fe7fc99d4eed2fec0531f7cde2aa8fc800eb
import_section art 2c58a098c034eccf300c8c99ba03652615415bd9
