import { to$, toSleepSystem, ToEvent } from 'karabiner.ts';

// App name -> bundle id. The name `ChatGPT` resolves to the Codex app.
const BUNDLE_IDS: Record<string, string> = {
  'Bambu Studio': 'com.bambulab.bambu-studio',
  Calendar: 'com.apple.iCal',
  ChatGPT: 'com.openai.codex',
  Claude: 'com.anthropic.claudefordesktop',
  Finder: 'com.apple.finder',
  'Google Chrome': 'com.google.Chrome',
  iTerm: 'com.googlecode.iterm2',
  Notes: 'com.apple.Notes',
  Reminders: 'com.apple.reminders',
  Simulator: 'com.apple.iphonesimulator',
  Spotify: 'com.spotify.client',
  'System Settings': 'com.apple.systempreferences',
  'Visual Studio Code': 'com.microsoft.VSCode',
  WhatsApp: 'net.whatsapp.WhatsApp',
  Xcode: 'com.apple.dt.Xcode',
};

/**
 * Open or focus an app natively. Unlike shell_command, this does not spawn a
 * shell, and it does not kill a shell_command that is still running.
 */
export function toOpenApp(name: string): ToEvent {
  const bundle_identifier = BUNDLE_IDS[name];
  if (!bundle_identifier) throw new Error(`No bundle id for app: ${name}`);
  return { software_function: { open_application: { bundle_identifier } } };
}

/** Focus a recently used app. Only apps opened since Karabiner started count. */
export function toRecentApp(index: number): ToEvent {
  return {
    software_function: { open_application: { frontmost_application_history_index: index } },
  };
}

// karabiner.ts 1.38 has no type for set_caps_lock_led (Karabiner-Elements 17.0).
export function toCapsLockLed(state: 'on' | 'off'): ToEvent {
  return { set_caps_lock_led: state } as unknown as ToEvent;
}

// karabiner.ts 1.38 has no type for duration_milliseconds (Karabiner-Elements 16.2).
export function toNotification(id: string, text: string, durationMs: number): ToEvent {
  return { set_notification_message: { id, text, duration_milliseconds: durationMs } } as ToEvent;
}

export function raycastExt(name: string) {
  return to$(`open raycast://extensions/${name}`);
}

/** Open a legacy prefPane by name, or a full x-apple.systempreferences: URL. */
export function toSystemSetting(pane: string) {
  if (pane.startsWith('x-apple.systempreferences:')) return to$(`open "${pane}"`);
  const path = `/System/Library/PreferencePanes/${pane}.prefPane`;
  return to$(`open -b com.apple.systempreferences ${path}`);
}

function toAppleScript(script: string) {
  const escapedScript = script.replace(/'/g, "'\\''");
  return to$(`osascript -e '${escapedScript}'`);
}

/** Open a new iTerm window running the Codex CLI. */
export function toCodex() {
  return toAppleScript(`
tell application "iTerm"
  activate
  create window with default profile command "/bin/zsh -ic codex"
end tell`);
}

/** @see https://gist.github.com/lancethomps/a5ac103f334b171f70ce2ff983220b4f?permalink_comment_id=4698498#gistcomment-4698498 */
export function toClearNotifications() {
  return toAppleScript(`
tell application "System Events"
  try
    repeat
      set _groups to groups of UI element 1 of scroll area 1 of group 1 of window "Notification Center" of application process "NotificationCenter"
      set numGroups to number of _groups
      if numGroups = 0 then
        exit repeat
      end if
      repeat with _group in _groups
        set _actions to actions of _group
        set actionPerformed to false
        repeat with _action in _actions
          if description of _action is in {"Clear All", "Close"} then
            perform _action
            set actionPerformed to true
            exit repeat
          end if
        end repeat
        if actionPerformed then
          exit repeat
        end if
      end repeat
    end repeat
  end try
end tell`);
}

export const systemUtilsActionRegistry: Record<string, ToEvent | ToEvent[]> = {
  sys_clear_notifications: toClearNotifications(),
  sys_sleep: toSleepSystem(),
};

export function genericStaticAction(actionId: string) {
  const action = systemUtilsActionRegistry[actionId];
  if (!action) throw new Error(`Unknown action: ${actionId}`);
  return action;
}
