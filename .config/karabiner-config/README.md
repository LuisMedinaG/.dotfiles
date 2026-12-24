# Karabiner-Elements Configuration

Keyboard customization using [karabiner.ts](https://karabiner.ts.evanliu.dev/), a TypeScript DSL that compiles to Karabiner-Elements JSON.

## Setup

1. Install [Karabiner-Elements](https://karabiner-elements.pqrs.org/) and grant the required permissions (Accessibility, Input Monitoring).
2. Install dependencies and build:
   ```sh
   npm install
   npm run build
   ```
   `build` writes directly to `~/.config/karabiner/karabiner.json` (the "Default" profile).
3. During development, auto-rebuild on save:
   ```sh
   npm run watch
   ```

## How It Works

`npm run build` runs `tsx src/index.ts`, which uses the `karabiner.ts` library to generate the full JSON config that Karabiner-Elements reads. Edit TypeScript, rebuild, and Karabiner picks up the changes automatically.

## Keybindings

### Meh Key (Caps Lock)

| Action      | Result              |
|-------------|---------------------|
| Hold        | `⌃⌥⇧` (Meh)        |
| Tap         | `⎋` (Escape)        |

Right `⌘` is also Meh while held. It has no tap action, and it no longer works as `⌘`. Hyper (`⌃⌥⇧⌘`) is Meh plus left `⌘`.

### Home-Row Mods ([CAGS](https://precondition.github.io/home-row-mods))

| Key | Hold |
|-----|------|
| `a` / `;` | Control |
| `s` / `l` | Option |
| `d` / `k` | Command |
| `f` / `j` | Shift |

- A tap shorter than 150 ms types the letter. A hold of 150 ms or longer is the modifier. Hold first, then press the other key.
- A home-row key pressed within 150 ms of the last typed key is a plain letter, so fast typing does not misfire.
- Leader and `Meh + key` mappings win over home-row mods.
- Tune `HRM_HOLD_MS` and `HRM_STREAK_MS` in `src/index.ts`.

### Quick Access

| Key         | App                 |
|-------------|---------------------|
| `Meh + g`   | Google Chrome       |
| `Meh + v`   | Visual Studio Code  |
| `Meh + t`   | iTerm               |
| `Meh + c`   | Claude              |
| `Meh + w`   | WhatsApp            |
| `Meh + e`   | Finder              |
| `Meh + 1`–`3` | 1st–3rd most recent app |

Apps open natively (`open_application`), not through a shell. A new app needs a bundle id in `BUNDLE_IDS` in `src/utils.ts`.

### Quit Guard

`⌘Q` quits only when you press it twice within 300 ms. A single press does nothing.

### Leader Key System

`Meh + /` (reads as `?`) shows every Meh key: leader groups and quick-access apps.

Press `Meh + [category]`, then an action key. A notification shows available actions for 10 s, and the Caps Lock LED stays on while leader mode is active. Any other key cancels it.

#### `Meh + o` — Applications

| Key | App                 |
|-----|---------------------|
| `b` | Bambu Studio        |
| `c` | Calendar            |
| `d` | ChatGPT             |
| `f` | Finder              |
| `g` | Google Chrome       |
| `i` | iTerm               |
| `n` | Notes               |
| `r` | Reminders           |
| `s` | Simulator           |
| `v` | Visual Studio Code  |
| `w` | WhatsApp            |
| `x` | Xcode               |
| `y` | Spotify             |
| `,` | System Settings     |

#### `Meh + l` — Links

Defined in `src/links.json`:

| Key | URL                            |
|-----|--------------------------------|
| `x` | x.com                          |
| `i` | instagram.com                  |
| `m` | mail.google.com                |
| `l` | linkedin.com                   |
| `h` | news.ycombinator.com           |
| `g` | gemini.google.com              |

#### `Meh + r` — Raycast Extensions

| Key | Extension                      |
|-----|--------------------------------|
| `/` | Search menu items              |
| `a` | Google search all (Codely)     |
| `c` | Calendar                       |
| `f` | File search                    |
| `k` | Keyboard brightness            |
| `l` | Copy path                      |
| `m` | Reminders                      |
| `o` | OCR (Screenocr)                |
| `q` | Quick add reminder             |
| `r` | Recent VS Code projects        |
| `s` | Snippets                       |

#### `Meh + ,` — System Settings

| Key | Pane        |
|-----|-------------|
| `a` | Appearance  |
| `d` | Displays (Arrange sheet) |
| `k` | Keyboard    |
| `o` | Dock        |

#### `Meh + u` — System Utilities

| Key | Action              |
|-----|---------------------|
| `n` | Clear notifications |
| `s` | Sleep               |

## Project Structure

```
src/
  index.ts       Main config — rules and leader key definitions
  utils.ts       Helpers: Raycast, AppleScript, System Settings openers
  types.ts       Type definitions and commented-out experiments
  links.json     URL mappings for the Link leader category
package.json     Scripts and dependencies
```

## Scripts

| Command              | Description                    |
|----------------------|--------------------------------|
| `npm run build`      | Generate karabiner.json        |
| `npm run watch`      | Rebuild on file changes        |
| `npm run lint`       | Type check (`tsc --noEmit`)    |
| `npm run format`     | Prettier                       |
| `npm run validate`   | lint + format + build          |

## Troubleshooting

- **Permissions** — System Settings > Privacy & Security > Accessibility + Input Monitoring. Both must list Karabiner-Elements.
- **Key events** — Open Karabiner-EventViewer to see what Karabiner receives.
- **Logs** — Console.app, filter by `karabiner`.
- **Conflicts** — Check System Settings > Keyboard > Keyboard Shortcuts for collisions.
