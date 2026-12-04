#!/bin/sh
cat << 'EOF'

  TMUX CHEAT SHEET                          PREFIX: C-b  (or C-a)
  ──────────────────────────────────────────────────────────────
  C- = Ctrl   M- = Alt/Option   S- = Shift   (hold) = repeatable
  ──────────────────────────────────────────────────────────────

  PANES
    prefix + %          Split right (horizontal)
    prefix + "          Split down (vertical)
    prefix + x          Kill pane (confirm)
    prefix + z          Zoom / unzoom pane
    prefix + !          Break pane into its own window
    prefix + Space      Cycle layouts
    prefix + q          Show pane numbers
    prefix + ;          Switch to last active pane
    prefix + { / }      Swap pane up / down
    M-Left/Right/Up/Down  Navigate panes (no prefix)
    prefix + (hold) M-Arrow  Resize pane by 5 cells
    prefix + (hold) C-Arrow  Resize pane by 1 cell

  WINDOWS
    M-1 .. M-8          Select window 1-8
    M-9 / M-0           Last / first window
    M-{ / M-}           Previous / next window
    S-Left / S-Right    Move current window left / right
    prefix + 9 / 0      Last / first window
    prefix + l          Switch to last active window
    prefix + c          New window
    prefix + ,          Rename window
    prefix + &          Kill window

  SESSIONS
    prefix + d          Detach from session
    prefix + $          Rename session
    prefix + ( / )      Previous / next session
    prefix + s          List and switch sessions

  COPY MODE  (enter with prefix + [)
    v                   Begin selection
    C-v                 Toggle rectangle mode
    y                   Yank selection and exit

  UTILITIES
    prefix + y          Toggle sync-panes (type in all panes at once)
    prefix + m          Toggle mouse
    prefix + t          Toggle status bar
    prefix + r          Reload config
    prefix + ?          This help

  PLUGINS  (TPM)
    prefix + I          Install new plugins
    prefix + U          Update plugins

  ──────────────────────────────────────────────────────────────
  q to close

EOF
