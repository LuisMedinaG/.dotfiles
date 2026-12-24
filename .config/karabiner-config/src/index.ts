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
  toUnsetVar,
  toRemoveNotificationMessage,
  to$,
  ToEvent,
  withCondition,
  ifVar,
  ifExpression,
  toSetVar,
  toSetVarExpression,
  toKey,
  toNone,
  withMapper,
  FromKeyParam,
} from 'karabiner.ts';

import {
  genericStaticAction,
  raycastExt,
  toCapsLockLed,
  toNotification,
  toOpenApp,
  toRecentApp,
  toSystemSetting,
} from './utils';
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

// Karabiner parameter thresholds (milliseconds)
const HELD_DOWN_THRESHOLD_MS = 75;
const ALONE_TIMEOUT_MS = 150;
const MODIFIER_KEYS = [
  'left_command',
  'left_control',
  'left_option',
  'left_shift',
  'right_command',
  'right_control',
  'right_option',
  'right_shift',
  'fn',
] as const;
const QUIT_WINDOW_MS = 300;
// Home-row key: a shorter press types the letter, a longer hold is the modifier.
const HRM_HOLD_MS = 150;
// Home-row key pressed this soon after another key types a plain letter.
const HRM_STREAK_MS = 150;
// Leader hint hides after this. The leader stays active until the next key.
const LEADER_HINT_MS = 10_000;

function main() {
  const rules = [
    createMehKeyRule(),
    createLeaderKeyRule(),
    createAppQuickAccessRules(),
    // After Leader and App rules: their keys win over a home-row tap-hold.
    createHomeRowModsRule(),
    createQuitGuardRule(),
    createKeyPressRecorderRule(), // must stay last
  ];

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
    // Right ⌘ is a second Meh. No tap action, so Meh is on at once (no hold delay).
    map('right_command', { optional: 'any' }).to('‹⌃', ['⌥', '⇧']),
  ]);
}

// Meh + key opens the app. Also listed by the Meh + / help.
const QUICK_APPS: Record<string, string> = {
  c: 'Claude',
  e: 'Finder',
  g: 'Google Chrome',
  t: 'iTerm',
  v: 'Visual Studio Code',
  w: 'WhatsApp',
};

function formatHelp(mappings: CategoryMapping): string {
  const leader = Object.entries(mappings).map(([key, c]) => `${key.toUpperCase()}_${c.name} ›`);
  const apps = Object.entries(QUICK_APPS).map(([key, app]) => `${key.toUpperCase()}_${app}`);
  return ['Meh +', ...leader, ...apps, '1-3_Recent apps'].join('\n  ');
}

function createAppQuickAccessRules() {
  return rule('App Quick Access').manipulators([
    withCondition(ifVar(LEADER_VAR, 0))([
      ...Object.entries(QUICK_APPS).map(([key, app]) =>
        map(key as FromKeyParam, 'Meh').to(toOpenApp(app)),
      ),
      map(1, 'Meh').to(toRecentApp(1)),
      map(2, 'Meh').to(toRecentApp(2)),
      map(3, 'Meh').to(toRecentApp(3)),
    ]),
  ]);
}

// Home-row mods, CAGS order (https://precondition.github.io/home-row-mods).
// Pattern from the Karabiner docs (to_if_held_down, "More advanced example"):
// - released before HRM_HOLD_MS, nothing else pressed: to_if_alone types the letter
// - another key pressed before HRM_HOLD_MS (a typing roll): to_if_canceled types the letter first
// - held past HRM_HOLD_MS: to_if_held_down holds the modifier
// The delayed action and held-down timers must be equal. If they differ, a key
// pressed between them loses the letter or types it with the modifier on.
function createHomeRowModsRule() {
  const mods = [
    ['a', 'left_control'],
    ['s', 'left_option'],
    ['d', 'left_command'],
    ['f', 'left_shift'],
    ['j', 'right_shift'],
    ['k', 'right_command'],
    ['l', 'right_option'],
    [';', 'right_control'],
  ] as const;

  return rule('Home Row Mods').manipulators(
    mods.flatMap(([key, modifier]) => {
      // Karabiner 17 does not cancel to_if_alone when the next key is another
      // pending home-row key (it has no output yet). Without this flag, a roll
      // types the letter twice: once from to_if_canceled, once from to_if_alone.
      const sentVar = `hrm_${key === ';' ? 'semicolon' : key}_sent`;
      const notSent = { type: 'variable_if', name: sentVar, value: 0 } as const;

      return [
        // Typing streak: a plain letter, typed on press, with no tap-hold.
        // The key goes last in `to`: only the last event stays held (key repeat).
        map(key, { optional: 'any' }).condition(inStreak).to(markKeyPress).to(key),
        // No markKeyPress on press: a home-row key held first must still become a mod.
        map(key, { optional: 'any' })
          .to(toSetVar(sentVar, 0))
          .toIfAlone([toKey(key, undefined, { halt: true, conditions: [notSent] }), markKeyPress])
          .toIfHeldDown(modifier, undefined, { halt: true })
          .toDelayedAction(toNone(), [toKey(key), toSetVar(sentVar, 1)])
          .parameters({
            'basic.to_if_alone_timeout_milliseconds': HRM_HOLD_MS,
            'basic.to_if_held_down_threshold_milliseconds': HRM_HOLD_MS,
            'basic.to_delayed_action_delay_milliseconds': HRM_HOLD_MS,
          }),
      ];
    }),
  );
}

// Typing-streak guard, like kanata's tap-hold-require-prior-idle.
// A home-row key pressed within HRM_STREAK_MS of the last key press is a plain letter.
// This stops misfires when you type fast.
const STREAK_VAR = 'hrm_streak_until';
const markKeyPress = toSetVarExpression(STREAK_VAR, {
  expression: `system.now.milliseconds + ${HRM_STREAK_MS}`,
});
const inStreak = ifExpression(`${STREAK_VAR} > system.now.milliseconds`);

// Must be the last rule. It sees only keys that no earlier rule changed,
// records the press time, and sends the key unchanged.
// from_event must be the last `to` event: only the last one stays held, so an
// earlier position would release ⌘/⇧ at once and break every shortcut.
function createKeyPressRecorderRule() {
  return rule('Record key press time (home-row streak)').manipulators([
    map({ any: 'key_code', modifiers: { optional: ['any'] } })
      .to(markKeyPress)
      .toFromEvent(),
  ]);
}

// Cmd+Q quits only on a second press within QUIT_WINDOW_MS. A single press does nothing.
function createQuitGuardRule() {
  const expiry = 'command_q_expiration';
  return rule('Double Cmd+Q to quit').manipulators([
    map('q', '⌘', 'any')
      .to('q', '⌘')
      .condition(ifExpression(`${expiry} > system.now.milliseconds`)),
    map('q', '⌘', 'any').to(
      toSetVarExpression(expiry, { expression: `system.now.milliseconds + ${QUIT_WINDOW_MS}` }),
    ),
  ]);
}

function createLeaderKeyRule() {
  const escapeActions = [
    toUnsetVar(LEADER_VAR),
    toRemoveNotificationMessage(LEADER_VAR),
    toCapsLockLed('off'),
  ];

  const categoryMappings = {
    o: {
      name: 'App',
      mapping: {
        b: 'Bambu Studio',
        c: 'Calendar',
        d: 'ChatGPT',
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
      action: toOpenApp,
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
    withCondition(ifVar(varName, 0))([
      ...categoryKeys.map(key => {
        const category = mappings[key];
        const hint = formatCategoryHint(category.mapping);

        return map(key, 'Meh')
          .toVar(varName, key)
          .to(toNotification(varName, `${category.name}:\n  ${hint}`, LEADER_HINT_MS))
          .to(toCapsLockLed('on')); // LED shows leader mode is active
      }),
      // Meh + / (reads as "?"): list every Meh key. It does not enter leader mode, so
      // the next Meh + key works at once and replaces this notification (same id).
      map('/', 'Meh').to(toNotification(varName, formatHelp(mappings), LEADER_HINT_MS)),
    ]),

    // Part 2: Execute Action in Leader Sub-mode (Category State -> Action -> Inactive)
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

    // Part 3: Any other key exits leader mode and is swallowed (Category State -> Inactive).
    // Must come after Part 2: the first matching manipulator wins.
    // Modifier keys pass through, so a held modifier does not exit leader mode.
    withCondition(ifVar(varName, 0).unless())([
      withMapper(MODIFIER_KEYS)(k => map(k, { optional: 'any' }).to(k)),
      map({ any: 'key_code', modifiers: { optional: ['any'] } }).to(escapeActions),
    ]),
  ]);
}

main();
