#!/usr/bin/env bats

@test "shell-safety.SHELL_SCRIPTS.1: rfv passes the directory as one literal argument on startup and reload" {
  local rfv="$BATS_TEST_DIRNAME/../../.local/bin/rfv"
  local directory="-two words; touch rfv-injected; # ' \$HOME"
  cd "$BATS_TEST_TMPDIR"
  mkdir -p -- bin "$directory"
  export PATH="$PWD/bin:$PATH"
  export FD_ARGS="$PWD/fd-args"

  cat > bin/fd <<'EOF'
#!/bin/sh
printf '%s\0' "$@" >> "$FD_ARGS"
EOF
  cat > bin/fzf <<'EOF'
#!/usr/bin/env bash
sh -c "$FZF_DEFAULT_COMMAND"
for arg in "$@"; do
  case "$arg" in
    change:reload:*)
      reload_query="'reload query'"
      reload=${arg#change:reload:}
      sh -c "${reload//\{q\}/$reload_query}"
      ;;
  esac
done
EOF
  chmod +x bin/fd bin/fzf

  run bash "$rfv" -f 'initial query' "$directory"

  [ "$status" -eq 0 ]
  [ ! -e rfv-injected ]
  {
    printf '%s\0' --full-path -- 'initial query' "$directory"
    printf '%s\0' --full-path -- 'reload query' "$directory"
  } > expected-args
  cmp expected-args "$FD_ARGS"
}
