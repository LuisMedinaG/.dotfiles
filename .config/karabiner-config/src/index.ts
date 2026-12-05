/* karabiner.ts Configuration
 * Based on: https://github.com/evan-liu/karabiner-config
 *
 * Documentation: https://karabiner.ts.evanliu.dev/
 * Required macOS settings: https://karabiner-elements.pqrs.org/docs/manual/misc/required-macos-settings/
 */

import {
  map,
  rule,
  writeToProfile,
  toApp,
  toUnsetVar,
  toRemoveNotificationMessage,
  to$,
  ToEvent,
  withCondition,
  ifVar,
  withMapper,
  FromKeyParam,
} from 'karabiner.ts';

import { genericStaticAction, raycastExt, toCodex, toSystemSetting } from './utils';
import type { CategoryMapping } from './types';

import linksData from './links.json';

function validateStringMap(data: unknown, label: string): { [key: string]: string } {
  if (typeof data !== 'object' || data === null || Array.isArray(data))
    throw new Error(`${label} must be a JSON object`);
  for (const [key, val] of Object.entries(data)) {
    if (typeof val !== 'string')
      throw new Error(`${label}: expected string for key "${key}", got ${typeof val}`);
  }
  return data as { [key: string]: string };
}

// Constants
// Profile configuration
const PROFILE_NAME = 'Default';
const LEADER_VAR = 'leader_mode';
// Pseudo app name in the leader App map. It runs the Codex CLI in iTerm.
const CODEX = 'Codex CLI';

// Karabiner parameter thresholds (milliseconds)
const HELD_DOWN_THRESHOLD_MS = 75;
const ALONE_TIMEOUT_MS = 150;

function main() {
  const rules = [createMehKeyRule(), createLeaderKeyRule(), createAppQuickAccessRules()];

  const parameters = {
    // How long to hold before "held down" behavior starts (modifiers activate)
    'basic.to_if_held_down_threshold_milliseconds': HELD_DOWN_THRESHOLD_MS,

    // How long to wait after key release to decide if it was a "tap" (triggers to_if_alone)
    'basic.to_if_alone_timeout_milliseconds': ALONE_TIMEOUT_MS,
  };

  writeToProfile(PROFILE_NAME, rules, parameters);
}

function createMehKeyRule() {
  return rule('Meh Key').manipulators([
    map('caps_lock', { optional: 'any' }).toIfHeldDown('‹⌃', ['⌥', '⇧']).toIfAlone('⎋'),
  ]);
}

function createAppQuickAccessRules() {
  return rule('App Quick Access').manipulators([
    withCondition(ifVar(LEADER_VAR, 0))([
      map('f', 'Meh').to(toApp('Finder')),
      map('g', 'Meh').to(toApp('Google Chrome')),
      map('v', 'Meh').to(toApp('Visual Studio Code')),
      map('i', 'Meh').to(toApp('iTerm')),
      map('c', 'Meh').to(toApp('Claude')),
      map('d', 'Meh').to(toApp('ChatGPT')),
      map('s', 'Meh').to(toApp('Simulator')),
      map('w', 'Meh').to(toApp('WhatsApp')),
      map('x', 'Meh').to(toApp('Xcode')),
    ]),
  ]);
}

function createLeaderKeyRule() {
  const escapeActions = [toUnsetVar(LEADER_VAR), toRemoveNotificationMessage(LEADER_VAR)];

  const categoryMappings = {
    o: {
      name: 'App',
      mapping: {
        c: 'Calendar',
        d: CODEX,
        f: 'Finder',
        i: 'iTerm',
        g: 'Google Chrome',
        n: 'Notes',
        r: 'Reminders',
        s: 'Simulator',
        w: 'WhatsApp',
        y: 'Spotify',
        v: 'Visual Studio Code',
        x: 'Xcode',
        ',': 'System Settings',
      },
      action: app => (app === CODEX ? toCodex() : toApp(app)),
    },
    l: {
      name: 'Link',
      mapping: validateStringMap(linksData, 'links.json'),
      action: url => to$(`open "${url}"`),
    },
    r: {
      name: 'Raycast',
      mapping: {
        '/': ['raycast/navigation/search-menu-items', 'Search menu'],
        a: ['Codely/google-chrome/search-all', 'Google search all'],
        c: ['raycast/calendar/my-schedule', 'Calendar'],
        f: ['raycast/file-search/search-files', 'Search files'],
        k: ['huzef44/keyboard-brightness/toggle-keyboard-brightness', 'Keyboard ☀︎'],
        l: ['koinzhang/copy-path/copy-path', 'Copy Path'],
        m: ['raycast/apple-reminders/my-reminders', 'Reminders'],
        o: ['huzef44/screenocr/recognize-text', 'OCR'],
        q: ['raycast/apple-reminders/quick-add-reminder', 'Quick Reminder'],
        r: ['thomas/visual-studio-code/index', 'Recent projects'],
        s: ['raycast/snippets/search-snippets', 'Snippets'],
      },
      action: raycastExt,
    },
    ',': {
      name: 'SystemSetting',
      mapping: {
        a: 'Appearance',
        // Opens the Arrange sheet, not only the Displays pane.
        d: [
          'x-apple.systempreferences:com.apple.Displays-Settings.extension?arrangementSection',
          'Displays arrange',
        ],
        k: 'Keyboard',
        o: 'Dock',
      },
      action: toSystemSetting,
    },
    u: {
      name: 'System Utils',
      mapping: {
        n: ['sys_clear_notifications', 'Clear Notifications'],
        s: ['sys_sleep', 'Sleep System'],
      },
      action: genericStaticAction,
    },
  } satisfies {
    [key: string]: {
      name: string;
      mapping: { [key: string]: string | string[] };
      action: (v: string) => ToEvent | ToEvent[];
    };
  };

  return createLeaderSystem(LEADER_VAR, categoryMappings, escapeActions);
}

function formatCategoryHint(mapping: Record<string, string | string[]>): string {
  return Object.entries(mapping)
    .map(([key, value]) => {
      const displayName = Array.isArray(value) ? value[1] : value;
      return `${key.toUpperCase()}_${displayName}`;
    })
    .join('\n  ');
}

function createLeaderSystem(varName: string, mappings: CategoryMapping, escapeActions: ToEvent[]) {
  const categoryKeys = Object.keys(mappings) as FromKeyParam[];

  return rule('Leader Key').manipulators([
    // Part 1: Activate Leader Sub-mode (Inactive -> Category State)
    // Maps Hyper + <category_key> (e.g., Hyper + 'o') to set the
    // leader variable directly to the category key (e.g., 'o')
    // and show the relevant sub-options in the notification.
    withCondition(ifVar(varName, 0))(
      categoryKeys.map(key => {
        const category = mappings[key];
        const hint = formatCategoryHint(category.mapping);

        return map(key, 'Meh')
          .toVar(varName, key)
          .toNotificationMessage(varName, `${category.name}:\n  ${hint}`);
      }),
    ),

    // Part 2: Escape from any active Leader Mode (Category State -> Inactive)
    withCondition(ifVar(varName, 0).unless())([
      withMapper(['⎋', '␣', '⇥'])(keyToMap => map(keyToMap).to(escapeActions)),
    ]),

    // Part 3: Execute Action in Leader Sub-mode (Category State -> Action -> Inactive)
    // This part handles the second key press after a leader sub-mode is active.
    // It iterates through each category. If the varName matches the categoryKey,
    // it maps the subKeys of that category to their respective actions.
    ...categoryKeys.map(categoryKey => {
      const { mapping, action } = mappings[categoryKey];
      const actionKeys = Object.keys(mapping) as string[];

      return withCondition(ifVar(varName, categoryKey))(
        actionKeys.map((subKey: string) => {
          const value = mapping[subKey];
          const actionValue = Array.isArray(value) ? value[0] : value;

          return map(subKey as FromKeyParam)
            .to(action(actionValue))
            .to(escapeActions); // Reset leader mode after executing action
        }),
      );
    }),
  ]);
}

main();
