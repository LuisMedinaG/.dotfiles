#!/bin/sh
#
# Phase 6: Agents — install AI coding agent CLIs.
#
# Claude Code settings, global CLAUDE.md and rules come from yadm (.claude/).
# Codex is a Homebrew cask in the Brewfile.
#
# Run standalone:  sh ~/.config/yadm/phases/06-agents.sh
#
set -eu

echo "═══ Phase 6: Agents ═══"

if ! command -v npm >/dev/null 2>&1; then
  echo "Skipping (npm not found). Install node, then rerun this phase." >&2
  exit 0
fi

if command -v claude >/dev/null 2>&1; then
  echo "Claude Code already installed."
else
  echo "Installing Claude Code..."
  npm install -g @anthropic-ai/claude-code
fi

echo "✓ Phase 6 complete."
