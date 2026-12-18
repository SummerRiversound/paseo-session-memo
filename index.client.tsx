import type { PluginClientContext } from "@getpaseo/plugin/client";
import { MemoPanel, PANEL_ID, panelParams, toggleMemo } from "./client/memo-panel";
import { messages } from "./client/messages";
import { DisplaySettings } from "./client/settings";
import { MemoFooter, MemoPill, MemoRowBadge, MemosScreen, MemosSidebarItem } from "./client/surfaces";

const ICON = "StickyNote";

export default function contribute(client: PluginClientContext) {
  const title = messages.message("title");
  const stops = [
    client.addScreen({ id: "memos", title, Component: MemosScreen }),
    client.addSidebarHeaderItem({ id: "memos", title, Component: MemosSidebarItem }),
    client.addWorkspacePanel({ id: PANEL_ID, title, icon: ICON, params: panelParams, Component: MemoPanel }),
    client.addComposerPillItem({ id: "memo", title, Component: MemoPill }),
    client.addWorkspaceRowBadgeItem({ id: "memo-count", title, icon: ICON, Component: MemoRowBadge }),
    client.addChatFooterItem({ id: "memo-card", Component: MemoFooter }),
    client.addSettingsScreen({ id: "display", title: messages.message("settings"), icon: "Sparkles", Component: DisplaySettings }),
    client.addAction({
      id: "open",
      title: messages.message("openMemo"),
      icon: ICON,
      context: "workspace",
      run: ({ workspaceLayout }) => toggleMemo(workspaceLayout),
    }),
    // Mod is Cmd on macOS and Ctrl elsewhere; users can rebind it in Settings → Shortcuts.
    client.addKeybinding({ action: "open", combo: "Mod+Shift+M" }),
    client.addCommandCenterItem({ id: "open-memo", action: "open", keywords: ["memo", "note", "todo"] }),
  ];
  return () => stops.forEach((stop) => stop());
}
