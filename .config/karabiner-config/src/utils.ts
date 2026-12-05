import { to$, ToEvent } from 'karabiner.ts';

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
  sys_sleep: to$('pmset sleepnow'),
};

export function genericStaticAction(actionId: string) {
  const action = systemUtilsActionRegistry[actionId];
  if (!action) throw new Error(`Unknown action: ${actionId}`);
  return action;
}
