import type { PluginClientContext } from "@getpaseo/plugin/client";
import { messages } from "./client/messages";
import { DisplaySettings } from "./client/settings";
import { MemoFooter, MemoPill, MemoRowBadge, MemosScreen, MemosSidebarItem } from "./client/surfaces";

export default function contribute(client: PluginClientContext) {
  const title = messages.message("title");
  const stops = [
    client.addScreen({ id: "memos", title, Component: MemosScreen }),
    client.addSidebarHeaderItem({ id: "memos", title, Component: MemosSidebarItem }),
    client.addComposerPillItem({ id: "memo", title, Component: MemoPill }),
    client.addWorkspaceRowBadgeItem({ id: "memo-count", title, icon: "StickyNote", Component: MemoRowBadge }),
    client.addChatFooterItem({ id: "memo-card", Component: MemoFooter }),
    client.addSettingsScreen({ id: "display", title: messages.message("settings"), icon: "Sparkles", Component: DisplaySettings }),
  ];
  return () => stops.forEach((stop) => stop());
}
