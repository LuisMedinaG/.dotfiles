#!/bin/sh
#
# Phase 3: Shell — configure fzf key bindings, create needed directories.
#
# Run standalone:  sh ~/.config/yadm/phases/03-shell.sh
#
set -eu

echo "═══ Phase 3: Shell setup ═══"

# Determine Homebrew prefix
if command -v brew >/dev/null 2>&1; then
  BREW_PREFIX="$(brew --prefix)"
else
  echo "Warning: Homebrew not found, skipping fzf install." >&2
  BREW_PREFIX=""
fi

# Install fzf key bindings and completion (non-interactive)
if [ -n "$BREW_PREFIX" ] && [ -x "$BREW_PREFIX/opt/fzf/install" ]; then
  echo "Installing fzf key bindings and completion..."
  "$BREW_PREFIX/opt/fzf/install" --key-bindings --completion --no-update-rc --no-bash --no-fish
else
  echo "Skipping fzf setup (not installed)."
fi

# Create directories that configs expect to exist
echo "Creating required directories..."
mkdir -p "$HOME/.local/state/nvim/undo"   # neovim persistent undo
mkdir -p "$HOME/.cache/zsh"               # zsh completion cache
mkdir -p "$HOME/.venv"                    # python virtualenvs

# Install the Rust toolchain without modifying shell startup files.
# shell-safety.RUST.1
if ! command -v rustup >/dev/null 2>&1 && ! command -v cargo >/dev/null 2>&1; then
  if command -v curl >/dev/null 2>&1; then
    echo "Installing Rust toolchain..."
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --no-modify-path
  else
    echo "Warning: curl not found, skipping Rust install." >&2
  fi
else
  echo "Rust toolchain already installed."
fi

if [ "${DOTFILES_PROFILE:-personal}" = "personal" ]; then
  mkdir -p "$HOME/.config/mackup/backup"  # mackup app settings storage
fi

# Pre-clone Zinit so the first interactive shell has no network dependency.
# .zsh/plugins/init.zsh sources this path on every shell; we just ensure it's present.
ZINIT_DIR="$HOME/.local/share/zinit/zinit.git"
if [ ! -f "$ZINIT_DIR/zinit.zsh" ]; then
  echo "Pre-installing Zinit plugin manager..."
  mkdir -p "$HOME/.local/share/zinit"
  chmod g-rwX "$HOME/.local/share/zinit"
  if command -v git >/dev/null 2>&1; then
    git clone --depth=1 https://github.com/zdharma-continuum/zinit "$ZINIT_DIR" \
      && echo "Zinit installed." \
      || echo "Warning: Zinit clone failed — will retry on first interactive shell." >&2
  else
    echo "Warning: git not found, skipping Zinit pre-install." >&2
  fi
else
  echo "Zinit already installed."
fi

echo "✓ Phase 3 complete."
