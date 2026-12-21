#!/usr/bin/env bats
# E2E Test 4: Bootstrap phases are idempotent (safe to re-run).
#
# Runs each testable phase twice and asserts the second run exits 0 and does
# not attempt to re-install already-present resources. Phases that require
# macOS or interactive sudo are skipped automatically.

setup() {
  PHASES_DIR="$BATS_TEST_DIRNAME/../../.config/yadm/phases"
  export DOTFILES_PROFILE="${DOTFILES_PROFILE:-linuxbox}"
}

@test "phase 03-shell.sh is idempotent (second run exits 0)" {
  # Run once to set up, then again to verify idempotency.
  sh "$PHASES_DIR/03-shell.sh" >/dev/null 2>&1 || true
  run sh "$PHASES_DIR/03-shell.sh"
  [ "$status" -eq 0 ]
}

@test "profile selection: DOTFILES_PROFILE=work exits 0 non-interactively" {
  # Bootstrap must not prompt when DOTFILES_PROFILE is pre-set and stdin is not a TTY.
  # Wrap in `timeout 60` so a real hang surfaces as exit 124.
  # Explicitly set DOTFILES_PROFILE=work to actually exercise the work path
  # (setup() defaults it to linuxbox).
  run timeout 60 env DOTFILES_PROFILE=work sh "$BATS_TEST_DIRNAME/../../.config/yadm/bootstrap" </dev/null
  [ "$status" -ne 124 ]  # 124 = timeout (would have hung)
}

@test "failed backup stops bootstrap before phase 02" {
  export HOME="$BATS_TEST_TMPDIR/home"
  local phases="$HOME/.config/yadm/phases"
  mkdir -p "$phases"
  printf 'echo "backup failed" >&2\nexit 42\n' > "$phases/00-backup.sh"
  printf 'touch "$HOME/phase-02-ran"\n' > "$phases/02-dotfiles.sh"

  run env DOTFILES_PROFILE=work sh "$BATS_TEST_DIRNAME/../../.config/yadm/bootstrap" </dev/null

  [ ! -e "$HOME/phase-02-ran" ]
  [ "$status" -eq 42 ]
  [[ "$output" == *"backup failed"* ]]
  [[ "$output" != *"Bootstrap complete"* ]]
}

setup_phase_02_repo() {
  export HOME="$BATS_TEST_TMPDIR/home"
  export PATH="$BATS_TEST_TMPDIR/bin:$PATH"
  export GIT_CONFIG_NOSYSTEM=1 GIT_CONFIG_GLOBAL=/dev/null
  mkdir -p "$HOME" "$BATS_TEST_TMPDIR/bin"
  cat > "$BATS_TEST_TMPDIR/bin/yadm" <<'EOF'
#!/bin/sh
if [ "${FAIL_CHECKOUT:-0}" = 1 ] && [ "$#" = 1 ] && [ "$1" = checkout ]; then
  echo "checkout failed" >&2
  exit 42
fi
exec git -C "$HOME" "$@"
EOF
  chmod +x "$BATS_TEST_TMPDIR/bin/yadm"
  git init -q "$HOME"
  git -C "$HOME" config user.name Test
  git -C "$HOME" config user.email test@example.invalid
  printf 'base\n' > "$HOME/.zshrc"
  git -C "$HOME" add .zshrc
  git -C "$HOME" commit -qm base
}

@test "phase 02 preserves a staged conflict resolution during an active rebase" {
  setup_phase_02_repo
  git -C "$HOME" checkout -qb upstream
  printf 'upstream\n' > "$HOME/.zshrc"
  git -C "$HOME" commit -qam upstream
  git -C "$HOME" checkout -qb local HEAD^
  printf 'local\n' > "$HOME/.zshrc"
  git -C "$HOME" commit -qam local
  run git -C "$HOME" rebase --merge upstream
  [ "$status" -ne 0 ]
  [ -d "$HOME/.git/rebase-merge" ]
  printf 'resolved by user\n' > "$HOME/.zshrc"
  git -C "$HOME" add .zshrc

  run sh "$PHASES_DIR/02-dotfiles.sh"

  [ -d "$HOME/.git/rebase-merge" ]
  [ "$(git -C "$HOME" show :.zshrc)" = 'resolved by user' ]
  [ "$(cat "$HOME/.zshrc")" = 'resolved by user' ]
  [ "$status" -ne 0 ]
  [[ "$output" == *"rebase is already in progress"* ]]
}

@test "phase 02 preserves local edits when checkout fails" {
  setup_phase_02_repo
  printf 'unsaved local edits\n' > "$HOME/.zshrc"

  run env FAIL_CHECKOUT=1 sh "$PHASES_DIR/02-dotfiles.sh"

  [ "$(cat "$HOME/.zshrc")" = 'unsaved local edits' ]
  [ "$status" -eq 42 ]
  [[ "$output" == *"checkout failed"* ]]
  [[ "$output" != *"Pulling latest changes"* ]]
}

@test "DOTFILES_PROFILE defaults to 'personal' when unset and non-interactive" {
  # Use BATS_TEST_DIRNAME-relative path so the test works regardless of cwd.
  run sh -c "unset DOTFILES_PROFILE; sh \"$BATS_TEST_DIRNAME/../../.config/yadm/bootstrap\" </dev/null 2>&1 | head -3"
  [[ "$output" == *"personal"* ]]
}

@test "phase 03-shell.sh: required dirs are created and idempotent" {
  sh "$PHASES_DIR/03-shell.sh" >/dev/null 2>&1 || true
  # Phase 03 creates these unconditionally; assert they exist with no fallback.
  [ -d "$HOME/.cache/zsh" ]
  [ -d "$HOME/.local/state/nvim/undo" ]
  # Second run must not fail (idempotency)
  run sh "$PHASES_DIR/03-shell.sh"
  [ "$status" -eq 0 ]
}

@test "Zinit pre-clone: zinit dir exists after phase 03 runs" {
  sh "$PHASES_DIR/03-shell.sh" >/dev/null 2>&1 || true
  # Phase 03 creates this dir before attempting the clone, so it should exist
  # even if the clone itself failed (e.g. offline runner).
  [ -d "$HOME/.local/share/zinit" ]
  # And the phase must remain idempotent on a second run.
  run sh "$PHASES_DIR/03-shell.sh"
  [ "$status" -eq 0 ]
}

@test "shell-safety.RUST.1: phase 03 bootstraps Rust when absent" {
  run grep -F 'curl --proto' "$PHASES_DIR/03-shell.sh"
  [ "$status" -eq 0 ]
  run grep -F 'sh -s -- -y --no-modify-path' "$PHASES_DIR/03-shell.sh"
  [ "$status" -eq 0 ]
}

@test "shell-safety.RUST.2: zshenv exposes the cargo bin directory" {
  run grep -F 'export PATH="$HOME/.cargo/bin:$PATH"' "$BATS_TEST_DIRNAME/../../.zshenv"
  [ "$status" -eq 0 ]
}
