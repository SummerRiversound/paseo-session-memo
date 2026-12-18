import type { PluginTheme } from "@getpaseo/plugin";
import {
  type PluginChatFooterItemProps,
  type PluginComposerPillItemProps,
  type PluginComposerPillPopoverProps,
  type PluginScreenProps,
  type PluginSidebarItemProps,
  type PluginWorkspaceRowBadgeItemProps,
  useAgent,
  useComposers,
  useWorkspace,
  useWorkspaces,
} from "@getpaseo/plugin/client";
import {
  ComposerPill,
  Icon,
  Loading,
  ScrollView,
  SidebarRow,
  WorkspaceRowBadge,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, TextInput as RNTextInput, Text, View } from "react-native";
import { type MemoItem, type Memos, openCount, preview, removeWorkspace } from "../shared/memo-ops";
import { MemoList, Progress } from "./memo-list";
import { Appear, Squish, useEased, usePop } from "./motion";
import { type T, useT } from "./messages";
import { useMemos } from "./use-memos";

const ICON = "StickyNote";
const sm = (t: PluginTheme) => t.fontSize?.sm ?? 12;
const base = (t: PluginTheme) => t.fontSize?.base ?? 14;

function cardStyle(theme: PluginTheme) {
  return { borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface1 };
}

// D: one collapsed line at the bottom of each chat while the session has memos; press to unfold.
export function MemoFooter({ agentId, theme, layout }: PluginChatFooterItemProps) {
  const { t } = useT();
  const workspaceId = useAgent(agentId, (a) => a.workspaceId);
  const { memos, update } = useMemos();
  const [open, setOpen] = useState(false);
  const turn = useEased(open ? 1 : 0, 200);
  const items = workspaceId && memos ? memos[workspaceId] : undefined;
  const iconPop = usePop(items?.length ?? 0);
  if (!workspaceId || !items?.length) return null;
  const c = theme.colors;
  return (
    <Appear style={[cardStyle(theme), { marginTop: 10, marginHorizontal: layout.compact ? 12 : 0, overflow: "hidden" }]}>
      <Squish
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={t("footer", { text: preview(items) })}
        onPress={() => setOpen((v) => !v)}
        style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}
      >
        <Animated.View style={{ transform: [{ scale: iconPop }] }}>
          <Icon name={ICON} size={15} color={c.statusWarning} />
        </Animated.View>
        <Text numberOfLines={1} style={{ flex: 1, color: c.foreground, fontSize: base(theme), fontWeight: "500" }}>
          {preview(items)}
        </Text>
        <Progress theme={theme} items={items} />
        <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
          <Icon name="ChevronDown" size={15} color={c.foregroundMuted} />
        </Animated.View>
      </Squish>
      {open ? (
        <Appear style={{ paddingHorizontal: 14, paddingBottom: 12, borderTopWidth: 1, borderColor: c.border, paddingTop: 6 }}>
          <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} />
        </Appear>
      ) : null}
    </Appear>
  );
}

function pillLabel(t: T, items: readonly MemoItem[] | undefined, justFinished: boolean) {
  if (justFinished) return t("pillAllDone");
  if (!items?.length) return t("pill");
  const open = openCount(items);
  if (open) return t("pillTodos", { count: open });
  const p = preview(items);
  return t("pillPreview", { text: p.length > 14 ? `${p.slice(0, 14)}…` : p });
}

// E: a pill above the composer; always there so the first line can be added from it.
export function MemoPill({ workspaceId, agentId, openPopover }: PluginComposerPillItemProps) {
  const { t } = useT();
  const { memos } = useMemos();
  const items = workspaceId && memos ? memos[workspaceId] : undefined;
  const open = openCount(items);
  const [cheer, setCheer] = useState(false);
  const prevOpen = useRef(open);
  useEffect(() => {
    // ComposerPill is drawn by Paseo, so the cheer is a brief label swap rather than motion.
    if (prevOpen.current > 0 && open === 0 && (items?.length ?? 0) > 0) {
      setCheer(true);
      const t = setTimeout(() => setCheer(false), 1800);
      prevOpen.current = open;
      return () => clearTimeout(t);
    }
    prevOpen.current = open;
  }, [open]);
  if (!workspaceId || !agentId || !memos) return null;
  return (
    <ComposerPill icon={ICON} label={pillLabel(t, items, cheer)} title={t("pillTitle")} onPress={() => openPopover(MemoPopover)} />
  );
}

export function MemoPopover({ theme, workspaceId, agentId, close, openScreen }: PluginComposerPillPopoverProps) {
  const { t } = useT();
  const { memos, update } = useMemos();
  const [composer] = useComposers({ agentId: agentId ?? "" });
  if (!workspaceId || !memos) return null;
  const items = memos[workspaceId] ?? [];
  const c = theme.colors;
  const insert = composer
    ? (text: string) => {
        composer.insertText(text);
        void composer.focus();
        close();
      }
    : undefined;
  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 }}>
        <Text style={{ flex: 1, color: c.foregroundMuted, fontWeight: "500", fontSize: sm(theme) }}>{t("title")}</Text>
        <Progress theme={theme} items={items} />
        <Squish accessibilityRole="link" onPress={() => openScreen({ screenId: "memos" })} hitSlop={8}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm(theme) }}>{t("overview")}</Text>
        </Squish>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 12 }}>
        <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} onInsert={insert} placeholder={t("sessionPlaceholder")} />
      </ScrollView>
    </View>
  );
}

// Sidebar meta line under each workspace title. Drawn by Paseo, so no motion here.
export function MemoRowBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const { t } = useT();
  const { memos } = useMemos();
  const items = memos?.[workspaceId];
  if (!items?.length) return null;
  const open = openCount(items);
  return (
    <WorkspaceRowBadge
      icon={ICON}
      label={open ? String(open) : undefined}
      tone={open ? "warning" : "muted"}
      accessibilityLabel={open ? t("badgeTodos", { count: open }) : t("badgeNote")}
    />
  );
}

function totalOpen(memos: Memos | null) {
  return memos ? Object.values(memos).reduce((n, items) => n + openCount(items), 0) : 0;
}

// F: sidebar row (its count bounces when it changes) + a screen with every session's memos.
export function MemosSidebarItem({ theme, currentScreen, openScreen }: PluginSidebarItemProps) {
  const { t } = useT();
  const { memos } = useMemos();
  const open = totalOpen(memos);
  const pop = usePop(open, 1.45);
  return (
    <SidebarRow
      icon={ICON}
      label={t("title")}
      active={currentScreen?.screenId === "memos"}
      onPress={() => openScreen({ screenId: "memos" })}
      trailing={
        open ? (
          <Animated.Text style={{ color: theme.colors.statusWarning, fontSize: sm(theme), transform: [{ scale: pop }] }}>
            {t("sidebarTodos", { count: open })}
          </Animated.Text>
        ) : null
      }
    />
  );
}

type Filter = "all" | "todo" | "closed";

export function MemosScreen({ theme, layout, navigation }: PluginScreenProps) {
  const { t } = useT();
  const { status, error, memos, update } = useMemos();
  const live = useWorkspaces();
  const liveIds = useMemo(() => new Set(live.map((r) => r.id)), [live]);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const c = theme.colors;
  if (status === "loading") return <Loading />;
  if (!memos) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: c.surface0 }}>
        <Text style={{ color: c.statusDanger }}>{t("loadFailed", { error: error ?? "" })}</Text>
      </View>
    );
  }
  const all = Object.keys(memos);
  const closedCount = all.filter((id) => !liveIds.has(id)).length;
  const q = query.trim().toLowerCase();
  const shown = all.filter((id) => {
    if (filter === "todo" && !openCount(memos[id])) return false;
    if (filter === "closed" && liveIds.has(id)) return false;
    return !q || memos[id].some((i) => i.text.toLowerCase().includes(q));
  });
  const chips: [Filter, string][] = [
    ["all", t("filterAll")],
    ["todo", t("filterTodo")],
    ...(closedCount ? ([["closed", t("filterClosed", { count: closedCount })]] as [Filter, string][]) : []),
  ];
  const lines = Object.values(memos).reduce((n, items) => n + items.length, 0);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.surface0 }} contentContainerStyle={{ padding: layout.compact ? 16 : 28, gap: 16 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 12 }}>
        <View style={{ flex: 1, minWidth: 200 }}>
          <Text style={{ color: c.foreground, fontSize: theme.fontSize?.["2xl"] ?? 22, fontWeight: "600" }}>{t("title")}</Text>
          <Text style={{ color: c.foregroundMuted, fontSize: base(theme) }}>
            {t("summary", { lines, todos: totalOpen(memos) })}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 8, backgroundColor: c.surface1, paddingHorizontal: 10, width: layout.compact ? "100%" : 240 }}>
          <Icon name="Search" size={14} color={c.foregroundMuted} />
          <RNTextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t("search")}
            placeholderTextColor={c.foregroundMuted}
            accessibilityLabel={t("search")}
            style={{ flex: 1, paddingVertical: 7, color: c.foreground, fontSize: base(theme), borderWidth: 0, outlineWidth: 0, backgroundColor: "transparent" }}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
        {chips.map(([id, label]) => (
          <Squish
            key={id}
            accessibilityRole="button"
            accessibilityState={{ selected: filter === id }}
            onPress={() => setFilter(id)}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: filter === id ? c.foregroundMuted : c.border,
              backgroundColor: filter === id ? c.surface2 : "transparent",
            }}
          >
            <Text style={{ color: filter === id ? c.foreground : c.foregroundMuted, fontSize: sm(theme) }}>{label}</Text>
          </Squish>
        ))}
      </View>

      {shown.length === 0 ? (
        <Appear style={[cardStyle(theme), { padding: 24, alignItems: "center", gap: 8 }]}>
          <Icon name={ICON} size={22} color={c.foregroundMuted} />
          <Text style={{ color: c.foregroundMuted, fontSize: base(theme), textAlign: "center" }}>
            {all.length === 0 ? t("emptyAll") : t("emptyFilter")}
          </Text>
        </Appear>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
          {shown.map((id, i) => (
            <Appear key={id} delay={Math.min(i, 10) * 40} style={{ flexBasis: layout.compact ? "100%" : 340, flexGrow: 1 }}>
              <SessionCard theme={theme} workspaceId={id} items={memos[id]} closed={!liveIds.has(id)} navigation={navigation} update={update} />
            </Appear>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function SessionCard({
  theme,
  workspaceId,
  items,
  closed,
  navigation,
  update,
}: Pick<PluginScreenProps, "theme" | "navigation"> & {
  workspaceId: string;
  items: MemoItem[];
  closed: boolean;
  update: ReturnType<typeof useMemos>["update"];
}) {
  const ws = useWorkspace(workspaceId, (w) => ({ name: w.title ?? w.name, project: w.projectDisplayName }));
  const { t } = useT();
  const c = theme.colors;
  return (
    <View style={[cardStyle(theme), { padding: 14, gap: 8, opacity: closed ? 0.6 : 1 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text numberOfLines={1} style={{ flexShrink: 1, color: c.foreground, fontWeight: "600", fontSize: base(theme) }}>
          {ws?.name ?? t("closedSession")}
        </Text>
        {ws?.project ? <Text numberOfLines={1} style={{ flexShrink: 1, color: c.foregroundMuted, fontSize: sm(theme) }}>{ws.project}</Text> : null}
        <View style={{ flex: 1 }} />
        <Progress theme={theme} items={items} />
      </View>
      <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} />
      <View style={{ flexDirection: "row", gap: 16, borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}>
        {!closed && navigation ? (
          <Squish accessibilityRole="link" onPress={() => navigation.openWorkspace({ workspaceId })} hitSlop={8}>
            <Text style={{ color: c.accent, fontSize: sm(theme) }}>{t("openSession")}</Text>
          </Squish>
        ) : null}
        {closed ? (
          <Squish accessibilityRole="button" onPress={() => void update((m) => removeWorkspace(m, workspaceId))} hitSlop={8}>
            <Text style={{ color: c.statusDanger, fontSize: sm(theme) }}>{t("clearMemo")}</Text>
          </Squish>
        ) : null}
      </View>
    </View>
  );
}
