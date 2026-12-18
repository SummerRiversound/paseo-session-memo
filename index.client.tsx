import type { PluginClientContext } from "@getpaseo/plugin/client";
import { OPEN_ACTION } from "./client/controls";
import { messages } from "./client/messages";
import { DisplaySettings } from "./client/settings";
import { LINE_ACTIONS, LINE_SCOPE } from "./client/line-input";
import { MemosScreen, OVERVIEW_ACTIONS } from "./client/overview";
import { MemoFooter, MemoPill, MemoRowBadge, MemosSidebarItem } from "./client/surfaces";

const ICON = "StickyNote";

export default function contribute(client: PluginClientContext) {
  const title = messages.message("title");
  const stops = [
    client.addScreen({ id: "memos", title, Component: MemosScreen }),
    client.addSidebarHeaderItem({ id: "memos", title, Component: MemosSidebarItem }),
    client.addComposerPillItem({ id: "memo", title, Component: MemoPill }),
    client.addWorkspaceRowBadgeItem({ id: "memo-count", title, icon: ICON, Component: MemoRowBadge }),
    client.addChatFooterItem({ id: "memo-card", Component: MemoFooter }),
    client.addSettingsScreen({ id: "display", title: messages.message("settings"), icon: "Sparkles", Component: DisplaySettings }),
    // No `run`: the Memo pill of the focused agent tab handles it by unfolding the chat card.
    client.addAction({ id: OPEN_ACTION, title: messages.message("openMemo"), icon: ICON, context: "agent" }),
    // Mod is Cmd on macOS and Ctrl elsewhere; users can rebind it in Settings → Shortcuts.
    client.addKeybinding({ action: OPEN_ACTION, combo: "Mod+Shift+M" }),
    client.addCommandCenterItem({ id: "open-memo", action: OPEN_ACTION, keywords: ["memo", "note", "todo"] }),
    // The overview's keys, live only while its screen is open. Bare keys never fire while typing.
    ...OVERVIEW_ACTIONS.flatMap(({ action, title, combos }) => [
      client.addAction({ id: action, title: messages.message(title), context: "global" }),
      ...combos.map((combo, i) =>
        client.addKeybinding({ action, combo, when: { scope: "memo-overview" }, ...(i ? { id: `${action}.alt` } : {}) }),
      ),
    ]),
    // Line types for the memo input in focus (add line or a line being edited); modifier keys work while typing.
    ...LINE_ACTIONS.flatMap(({ action, title, combo }) => [
      client.addAction({ id: action, title: messages.message(title), context: "global" }),
      client.addKeybinding({ action, combo, when: { scope: LINE_SCOPE } }),
    ]),
  ];
  return () => stops.forEach((stop) => stop());
}
