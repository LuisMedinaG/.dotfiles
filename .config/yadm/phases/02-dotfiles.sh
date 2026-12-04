#!/bin/sh
#
# Phase 2: Dotfiles — checkout latest dotfiles.
#
# Run standalone:  sh ~/.config/yadm/phases/02-dotfiles.sh
#
set -eu

echo "═══ Phase 2: Dotfiles ═══"

cd "$HOME" || exit 1

# Verify yadm is available
if ! command -v yadm >/dev/null 2>&1; then
  echo "Error: yadm not found. Run phase 01 first, or: brew install yadm" >&2
  exit 1
fi

for rebase_state in rebase-merge rebase-apply; do
  rebase_path="$(yadm rev-parse --git-path "$rebase_state")"
  if [ -d "$rebase_path" ]; then
    echo "Error: a yadm rebase is already in progress." >&2
    echo "Finish it with 'yadm rebase --continue' or abort it before rerunning phase 02." >&2
    exit 1
  fi
done

echo "Ensuring dotfiles are checked out..."
yadm checkout || {
  checkout_status=$?
  echo "Error: yadm checkout failed. Review 'yadm status' before retrying." >&2
  exit "$checkout_status"
}

echo "Pulling latest changes..."
if ! yadm pull --rebase; then
  echo "Error: yadm pull --rebase failed." >&2
  echo "Resolve conflicts in \$HOME, then run: yadm rebase --continue" >&2
  echo "Or discard local changes with:        yadm restore ." >&2
  exit 1
fi

echo "Setting yadm alternates and permissions..."
yadm alt
yadm perms

echo "✓ Phase 2 complete."
