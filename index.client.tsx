import type { PluginClientContext } from "@getpaseo/plugin/client";
import { OPEN_ACTION } from "./client/controls";
import { messages } from "./client/messages";
import { DisplaySettings } from "./client/settings";
import { MemoFooter, MemoPill, MemoRowBadge, MemosScreen, MemosSidebarItem } from "./client/surfaces";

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
  ];
  return () => stops.forEach((stop) => stop());
}
