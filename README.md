# Dotfiles

Dotfiles for macOS (personal, work) and a Linux devbox. [yadm](https://yadm.io/) manages them. All machines share one ZSH config.

## Install

### New Mac

```sh
# Personal: CLI tools, GUI apps, agents
curl -sL https://github.com/LuisMedinaG/.dotfiles/raw/main/.local/bin/pre_bootstrap.sh | sh

# Work: CLI tools only, no casks
curl -sL https://github.com/LuisMedinaG/.dotfiles/raw/main/.local/bin/pre_bootstrap.sh | sh -s -- --work
```

The script installs Homebrew and yadm, clones this repo into `$HOME`, and runs the bootstrap.

### Linux devbox

Needs `git` and `curl`.

```sh
sudo apt install yadm
DOTFILES_PROFILE=linuxbox yadm clone --bootstrap https://github.com/LuisMedinaG/.dotfiles.git
exec zsh   # first run: Zinit installs the plugins from GitHub
```

If apt has no yadm package, install it from GitHub:

```sh
curl -fLo /usr/local/bin/yadm https://github.com/TheLocehiliosan/yadm/raw/master/yadm && chmod a+x /usr/local/bin/yadm
DOTFILES_PROFILE=linuxbox yadm clone --bootstrap https://github.com/LuisMedinaG/.dotfiles.git
```

### After install

1. Open a new terminal.
2. Put secrets and machine-only config in `.local` files (see [Local config](#local-config)).
3. If a backup exists, merge it: `diff ~/.zshrc ~/.config/yadm/backup/<timestamp>/.zshrc`.
4. macOS personal only:
   - Grant permissions. The bootstrap prints `open` links for each pane.

     | Pane | Apps |
     |---|---|
     | Input Monitoring | Karabiner-Elements, Karabiner-EventViewer, kanata |
     | Full Disk Access | kanata |
     | Accessibility | Karabiner-Elements, Homerow, BetterTouchTool, Raycast |

     To add a binary such as kanata, press `⌘⇧G` in the file dialog and paste the path. Or run `open -R $(which kanata)` and drag it in.

   - Run `karabiner-build` and `kanata-reload`.
   - Install Xcode: `mas install 497799835`.
   - Optional macOS defaults: `sh ~/.config/yadm/phases/04-macos.sh`.

Logs are in `~/.config/yadm/logs/`.

## Daily workflow

The git clone at `~/Documents/Projects/.dotfiles` is the source of truth. `$HOME` is the deploy target.

1. Edit files in the clone.
2. Commit and push.
3. Deploy: `yadm pull`.

To reset `$HOME` after drift: `yadm restore . && yadm pull`.

To copy changes between `$HOME` and the clone: `dotfiles-sync to-clone` or `dotfiles-sync to-yadm`.

## Common tasks

| Task | Do this |
|---|---|
| Add a package | Add it to `.config/brew/Brewfile`. Add CLI tools to `Brewfile.work` too. |
| Add a Meh shortcut | See [AGENTS.md](AGENTS.md#meh-shortcuts-karabiner). |
| Add an alias or function | Edit `.zsh/aliases.zsh` or `.zsh/functions.zsh`. |
| Update everything | `update-all` (brew, zinit, yadm pull, mackup backup). |
| Rerun one phase | `sh ~/.config/yadm/phases/<phase>.sh` |
| Rerun the bootstrap | `yadm bootstrap` |
| Check shell startup time | `shell-time` |
| Run tests | `bats tests/e2e/` |

## Bootstrap phases

| Phase | Does | Runs |
|---|---|---|
| `00-backup` | Back up files that yadm overwrites | always |
| `01-homebrew` | Install the Brewfile for the profile | macOS |
| `02-dotfiles` | Check out and pull dotfiles | always |
| `03-shell` | fzf bindings, directories, Zinit | always |
| `04-macos` | macOS defaults | opt-in |
| `05-linuxbox` | neovim, zoxide, eza via apt | `linuxbox` |
| `06-agents` | Claude Code via npm | when npm exists |

## Profiles

| | personal | work | linuxbox |
|---|---|---|---|
| Packages | [Brewfile](.config/brew/Brewfile) | [Brewfile.work](.config/brew/Brewfile.work) | phase 05 (apt) |
| GUI apps | yes | no | no |
| Keyboard (Karabiner, kanata) | yes | no | no |
| mackup | yes | no | no |

- Work does not install `kanata` or `mackup`.
- Linux does not install `bat` or `ripgrep`. Run `sudo apt install bat ripgrep` to enable their aliases.

## Local config

Put machine-specific config in `.local` files. yadm does not track them. The shell loads each file when it exists.

| File | Loaded by | Use for |
|---|---|---|
| `~/.zshenv.local` | all shells, incl. tmux | env vars, PATH, secrets |
| `~/.zprofile.local` | login shells only | login-only PATH, version managers |
| `~/.zshrc.local` | interactive shells | aliases, functions, company config |
| `~/.aliases.local` | `aliases.zsh` | extra aliases |

Tmux and nested shells skip `.zprofile`. Put anything that every shell needs in `.zshenv.local`.

To track a per-machine file in git instead, use [yadm alternates](https://yadm.io/docs/alternates):

```sh
yadm add ~/.zshrc##hostname.work-laptop
yadm alt
```

## What's included

| Area | Path | Notes |
|---|---|---|
| ZSH | `.zshenv`, `.zprofile`, `.zshrc`, `.zsh/` | Zinit plugins, fzf, lazy NVM |
| Neovim | `.config/nvim/init.vim` | inline cheat sheet |
| tmux | `.config/tmux/` | prefix `Ctrl+B` or `Ctrl+A`, light/dark themes |
| Git | `.gitconfig` | aliases, rerere |
| Karabiner | `.config/karabiner-config/` | Meh key and leader keys ([keys](.config/karabiner-config/README.md)) |
| Kanata | `.config/kanata/` | home-row mods ([details](.config/kanata/README.md)) |
| Claude Code | `.claude/` | global `CLAUDE.md`, rules, settings |
| mackup | `.mackup.cfg`, `.mackup/` | GUI app settings. Backup is local, not in git. |
| Scripts | `.local/bin/` | `rfv` (fuzzy search), `pre_bootstrap.sh` |

### Shell functions

| Function | Does |
|---|---|
| `update-all` | Update Homebrew, Zinit plugins, yadm, and run mackup backup |
| `shell-time [n]` | Measure zsh startup time (default 10 runs) |
| `karabiner-build` | Build the Karabiner config from TypeScript |
| `kanata-reload` / `kanata-stop` | Start or stop the kanata daemon |
| `dotfiles-sync <to-clone\|to-yadm>` | Copy changes between `$HOME` and the clone |
| `take <dir>` | Make a directory and cd into it |
| `activate-venv` | Pick a Python venv with fzf |
| `validateYaml <file>` | Check a YAML file |
| `nv` / `nvl` | Open nvim in a tmux split (`-h` / `-v`). Plain nvim outside tmux |

### Scripts

| Command | Does |
|---|---|
| `rfv [query]` | Search file contents (ripgrep + fzf) |
| `rfv -f [query] [dir]` | Search file names (fd + fzf) |
| `sh create_dev_folders.sh` | Make the standard project folders |

### mackup

mackup backs up GUI app settings from `~/Library/`. The backup is in `~/.config/mackup/backup/` and is not in git.

```sh
mackup backup    # save app settings
mackup restore   # restore on a new machine
```

Apps: iTerm2, VS Code, Spotify, BetterTouchTool, Homerow, Multitouch, Swish.

## CI

Every push runs `zsh -n`, ShellCheck, the bats suite, a Brewfile check, and gitleaks.
