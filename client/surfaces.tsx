import type { PluginTheme } from "@getpaseo/plugin";
import {
  type PluginChatFooterItemProps,
  type PluginComposerPillItemProps,
  type PluginSidebarItemProps,
  type PluginWorkspaceRowBadgeItemProps,
  useAgent,
  useActionHandler,
  useComposers,
} from "@getpaseo/plugin/client";
import {
  ComposerPill,
  Icon,
  SidebarRow,
  Shortcut,
  WorkspaceRowBadge,
} from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Animated, Text, View } from "react-native";
import { type MemoItem, type Memos, clearDone, openCount, preview, progress, removeWorkspace } from "../shared/memo-ops";
import { footerView, toolsOnOwnRow } from "./card-layout";
import { setCardOpen, toggleCard, useCard } from "./card-state";
import { ClearMenu, OPEN_ACTION } from "./controls";
import { MemoList, Progress, metrics } from "./memo-list";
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
// The Memo pill and the shortcut unfold it too, also when the memo is still empty; an embedded chat
// has neither, so there an empty memo shows a chip in the card's place.
export function MemoFooter({ agentId, theme, layout, openScreen }: PluginChatFooterItemProps) {
  const { t } = useT();
  const workspaceId = useAgent(agentId, (a) => a.workspaceId);
  const { memos, update } = useMemos();
  const focus = useCard(agentId);
  const [composer] = useComposers({ agentId });
  const tabFocused = useComposers({ focused: true }).length > 0;
  const open = focus !== undefined;
  const turn = useEased(open ? 1 : 0, 200);
  const items = (workspaceId && memos?.[workspaceId]) || [];
  const iconPop = usePop(items.length);
  const [toolsWidth, setToolsWidth] = useState(0);
  const [cardWidth, setCardWidth] = useState(0);
  // While the red clear choices show, the other controls step aside so the row keeps its width.
  const [clearing, setClearing] = useState(false);
  // Every fold (pill, shortcut, this header) goes through the card state, so it is caught here once:
  // the cursor goes back to the prompt. Mounting folded, or hiding when the memo empties, is no fold.
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) composer?.focus().catch(() => {});
    wasOpen.current = open;
  }, [open]);
  if (!workspaceId || !memos) return null;
  const view = footerView({ lines: items.length, open, tabFocused, live: composer !== undefined });
  if (!view) return null;
  if (view === "chip") {
    return (
      <View style={{ flexDirection: "row", marginTop: 16, marginBottom: 6, marginHorizontal: layout.compact ? 12 : 8 }}>
        <ComposerPill icon={ICON} label={t("pill")} title={t("pillTitle")} onPress={() => toggleCard(agentId)} />
      </View>
    );
  }
  const c = theme.colors;
  const title = items.length ? preview(items) : t("title");
  const ownRow = toolsOnOwnRow(cardWidth, layout.compact);
  const armed = open && clearing && items.length > 0;
  const chevron = (
    <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] }) }] }}>
      <Icon name="ChevronDown" size={15} color={c.foregroundMuted} />
    </Animated.View>
  );
  const tools = (
    <>
      {armed ? null : <Progress theme={theme} items={items} />}
      {open && items.length > 0 ? (
        <ClearMenu
          theme={theme}
          label={t("clearMenu")}
          onArmed={setClearing}
          choices={[
            ...(progress(items).done > 0 ? [{ label: t("clearDone"), onPress: () => void update((m) => clearDone(m, workspaceId)) }] : []),
            { label: t("clearAll"), danger: true, onPress: () => void update((m) => removeWorkspace(m, workspaceId)) },
          ]}
        />
      ) : null}
      {armed ? null : (
        <>
          <Squish accessibilityRole="link" accessibilityLabel={t("overview")} onPress={() => openScreen({ screenId: "memos", params: { agentId } })} hitSlop={8} style={{ padding: 2, borderRadius: 5 }}>
            <Icon name="LayoutGrid" size={14} color={c.foregroundMuted} />
          </Squish>
          {/* The keys that fold and unfold this card, as the user has them bound; nothing without a keyboard.
              Paseo runs them only while an agent tab has focus, so elsewhere they would do nothing. */}
          {tabFocused ? <Shortcut action={OPEN_ACTION} /> : null}
        </>
      )}
    </>
  );
  const foldButton = (
    <Squish
      accessibilityRole="button"
      accessibilityState={{ expanded: true }}
      accessibilityLabel={t("footer", { text: title })}
      onPress={() => setCardOpen(agentId, false)}
      hitSlop={8}
      style={{ padding: 2, borderRadius: 5 }}
    >
      {chevron}
    </Squish>
  );
  return (
    // The host gives a bare canvas at the chat column width, so the card brings its own inset to line up with messages.
    <Appear style={[cardStyle(theme), { marginTop: 16, marginBottom: 6, marginHorizontal: layout.compact ? 12 : 8, overflow: "hidden" }]}>
      {open ? (
        <View onLayout={(e) => setCardWidth(Math.round(e.nativeEvent.layout.width))}>
          <Appear style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 8 }}>
            {/* On a narrow card the controls would squeeze the first line, so they get a row of their own. */}
            {ownRow ? (
              <View style={{ alignSelf: "flex-end", maxWidth: "100%", marginTop: 4, height: metrics(theme).lh, flexDirection: "row", alignItems: "center", gap: 10 }}>
                {tools}
                {foldButton}
              </View>
            ) : null}
            <MemoList
              theme={theme}
              workspaceId={workspaceId}
              items={items}
              update={update}
              onInsert={composer ? (text) => (composer.insertText(text), void composer.focus()) : undefined}
              placeholder={t("sessionPlaceholder")}
              focusSignal={focus || undefined}
              firstInset={ownRow ? undefined : toolsWidth + 8}
            />
            {/* Unfolded, the header would repeat the first line, so its controls sit at that line's end instead. */}
            {ownRow ? null : (
              <View
                onLayout={(e) => setToolsWidth(Math.ceil(e.nativeEvent.layout.width))}
                style={{ position: "absolute", top: 10, right: 14, height: metrics(theme).lh, flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                {tools}
                {foldButton}
              </View>
            )}
          </Appear>
        </View>
      ) : (
        <Squish
          accessibilityRole="button"
          accessibilityState={{ expanded: false }}
          accessibilityLabel={t("footer", { text: title })}
          onPress={() => setCardOpen(agentId, true)}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 10 }}
        >
          <Animated.View style={{ transform: [{ scale: iconPop }] }}>
            <Icon name={ICON} size={15} color={c.statusWarning} />
          </Animated.View>
          <Text numberOfLines={1} style={{ flex: 1, color: c.foreground, fontSize: base(theme), fontWeight: "500" }}>
            {title}
          </Text>
          {tools}
          {chevron}
        </Squish>
      )}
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

// shortcut: a tooltip takes plain text and the SDK gives neither the bound keys nor the OS, so this
// names the default keys for both; upgrade when the SDK exposes an action's keys as text.
const PILL_KEYS = "⌘⇧M / Ctrl+Shift+M";

// E: a pill above the composer; always there so the first line can be added from the card it unfolds.
export function MemoPill({ workspaceId, agentId }: PluginComposerPillItemProps) {
  const { t } = useT();
  // The shortcut unfolds the chat card of the agent tab in focus; the pill's handler is live only there.
  useActionHandler(OPEN_ACTION, () => void (agentId && toggleCard(agentId)));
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
    <ComposerPill icon={ICON} label={pillLabel(t, items, cheer)} title={`${t("pillTitle")} · ${PILL_KEYS}`} onPress={() => toggleCard(agentId)} />
  );
}

// Sidebar meta line under each workspace title. Drawn by Paseo, so no motion here.
export function MemoRowBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const { t } = useT();
  const { memos } = useMemos();
  const items = memos?.[workspaceId];
  if (!items?.length) return null;
  const open = openCount(items);
  // Two short counts in the memo colour: every line, and the todos still open when there are any.
  return (
    <>
      <WorkspaceRowBadge icon={ICON} label={String(items.length)} tone="warning" accessibilityLabel={t("badgeLines", { count: items.length })} />
      {open ? <WorkspaceRowBadge icon="SquareCheck" label={String(open)} tone="warning" accessibilityLabel={t("badgeTodos", { count: open })} /> : null}
    </>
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
