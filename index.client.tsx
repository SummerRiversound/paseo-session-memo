import type { PluginClientContext } from "@getpaseo/plugin/client";
import { MemoFooter, MemoPill, MemoRowBadge, MemosScreen, MemosSidebarItem } from "./client/surfaces";

export default function contribute(client: PluginClientContext) {
  const stops = [
    client.addScreen({ id: "memos", title: "세션 메모", Component: MemosScreen }),
    client.addSidebarHeaderItem({ id: "memos", title: "세션 메모", Component: MemosSidebarItem }),
    client.addComposerPillItem({ id: "memo", title: "세션 메모", Component: MemoPill }),
    client.addWorkspaceRowBadgeItem({ id: "memo-count", title: "세션 메모", icon: "StickyNote", Component: MemoRowBadge }),
    client.addChatFooterItem({ id: "memo-card", Component: MemoFooter }),
  ];
  return () => stops.forEach((stop) => stop());
}
