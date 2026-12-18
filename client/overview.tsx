import type { PluginTheme } from "@getpaseo/plugin";
import { type PluginScreenProps, useActionHandler, useActionScope, useAgent, useWorkspace, useWorkspaces } from "@getpaseo/plugin/client";
import { Icon, Loading, ScrollView } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { type ScrollView as NativeScrollView, Platform, Text, type TextInput, View } from "react-native";
import { numbering } from "../shared/blocks";
import { type MemoItem, type Memos, removeWorkspace, toggleItem } from "../shared/memo-ops";
import type { Overview } from "../shared/memos";
import { filterLines, freeTerms, groupLines, hasToken, type Line, type LineGroup, parseQuery, sortLines } from "../shared/query";
import { ConfirmButton } from "./controls";
import { useNow } from "./due-ui";
import { MemoList, Marked, Progress, Row } from "./memo-list";
import { type Anchor, Menu, measureIn } from "./menu";
import { type T, useT } from "./messages";
import { Appear, Squish } from "./motion";
import { DisplayMenu, FilterChips, FilterMenu, LayoutToggle, MenuButton, SearchBox, SortMenu } from "./overview-bar";
import { builtInViews, selectedView, Side } from "./overview-side";
import { groupLabel, SORT_LABEL } from "./query-labels";
import { useMemos } from "./use-memos";
import { useOverviewPrefs } from "./use-prefs";

const web = Platform.OS === "web";
const SCOPE = "memo-overview";
const sm = (t: PluginTheme) => t.fontSize?.sm ?? 12;
const base = (t: PluginTheme) => t.fontSize?.base ?? 14;
const cardStyle = (theme: PluginTheme) => ({ borderRadius: 12, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface1 });

/** The overview's keys, registered in index.client.tsx and live only while the screen is open. */
export const OVERVIEW_ACTIONS = [
  { action: "overview.search", title: "kbSearch", combos: ["/"] },
  { action: "overview.down", title: "kbDown", combos: ["ArrowDown", "J"] },
  { action: "overview.up", title: "kbUp", combos: ["ArrowUp", "K"] },
  { action: "overview.toggle", title: "kbToggle", combos: ["Space"] },
  { action: "overview.edit", title: "editLine", combos: ["E"] },
  { action: "overview.open", title: "kbOpen", combos: ["Enter"] },
  { action: "overview.escape", title: "kbEscape", combos: ["Escape"] },
] as const;

type Update = ReturnType<typeof useMemos>["update"];
type Info = Map<string, { name: string; project: string }>;
type MenuId = "sort" | "display" | "filter";

// Name and project of every live workspace in one subscription: the SDK hands out refs, and a
// group's title is the one field it passes through, so each workspace is its own group.
function useWorkspaceInfo(): Info {
  const groups = useWorkspaces({ groupBy: (w) => ({ key: w.id, title: JSON.stringify([w.title ?? w.name, w.projectDisplayName]) }) });
  return useMemo(() => {
    const m: Info = new Map();
    for (const g of groups) {
      const [name, project] = JSON.parse(g.title ?? "[]") as [string?, string?];
      for (const ref of g.items) m.set(ref.id, { name: name ?? "", project: project ?? "" });
    }
    return m;
  }, [groups]);
}

function flatten(memos: Memos, info: Info): Line[] {
  return Object.entries(memos).flatMap(([workspaceId, items]) => {
    const w = info.get(workspaceId);
    return items.map((item) => ({ workspaceId, item, sessionName: w?.name ?? "", project: w?.project ?? "", closed: !w }));
  });
}

/** Sorted over every line first, so session-level sorts count whole sessions, then filtered. */
function visible(all: readonly Line[], ov: Overview, now: Date) {
  const tokens = parseQuery(ov.query);
  const asked = (value: string) => hasToken(tokens, { key: "is", value, neg: false });
  return filterLines(sortLines(all, ov.sort, now, ov.dir), tokens, now).filter(
    (l) => (ov.showDone || asked("done") || !(l.item.kind === "todo" && l.item.done)) && (ov.showClosed || asked("closed") || !l.closed),
  );
}

export function MemosScreen({ theme, layout, navigation, params }: PluginScreenProps) {
  const { t } = useT();
  const { status, error, memos, update } = useMemos();
  const prefs = useOverviewPrefs();
  const info = useWorkspaceInfo();
  const now = useNow(60_000);
  const scope = useActionScope(SCOPE);
  const root = useRef<View>(null);
  const search = useRef<TextInput>(null);
  const sortRef = useRef<View>(null);
  const displayRef = useRef<View>(null);
  const filterRef = useRef<View>(null);
  const [menu, setMenu] = useState<{ id: MenuId; anchor: Anchor } | null>(null);
  const [rootW, setRootW] = useState(0);
  const [focus, setFocus] = useState<number | null>(null);
  const scroller = useRef<NativeScrollView>(null);
  const content = useRef<View>(null);
  const viewport = useRef({ y: 0, h: 0 });
  const [editSig, setEditSig] = useState<{ id: string; n: number } | null>(null);

  const ov = prefs.overview;
  const all = useMemo(() => (memos ? flatten(memos, info) : []), [memos, info]);
  const shown = useMemo(() => visible(all, ov, now), [all, ov, now]);
  const groups = groupLines(shown, ov.group, now);
  const lines = ov.layout === "lines";
  const flat = groups.flatMap((g) => g.lines);
  const current = lines && focus !== null ? flat[Math.min(focus, flat.length - 1)] : undefined;
  const setQuery = (query: string, delay = 0) => (setFocus(null), prefs.setOverview({ query }, delay));

  const move = (d: number) => setFocus((f) => (f === null ? 0 : Math.max(0, Math.min(flat.length - 1, f + d))));
  useActionHandler("overview.search", () => search.current?.focus(), { scope });
  useActionHandler("overview.down", () => move(1), { scope, enabled: lines && flat.length > 0 });
  useActionHandler("overview.up", () => move(-1), { scope, enabled: lines && flat.length > 0 });
  useActionHandler("overview.toggle", () => void (current && update((m) => toggleItem(m, current.workspaceId, current.item.id))), { scope, enabled: !!current });
  useActionHandler("overview.edit", () => current && setEditSig((s) => ({ id: current.item.id, n: (s?.n ?? 0) + 1 })), { scope, enabled: !!current });
  useActionHandler("overview.open", () => current && navigation?.openWorkspace({ workspaceId: current.workspaceId }), {
    scope,
    enabled: !!current && !current.closed && !!navigation,
  });
  useActionHandler("overview.escape", () => (menu ? setMenu(null) : setFocus(null)), { scope, enabled: !!menu || focus !== null });

  if (status === "loading" || prefs.status === "loading") return <Loading />;
  const c = theme.colors;
  if (!memos) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: c.surface0 }}>
        <Text style={{ color: c.statusDanger }}>{t("loadFailed", { error: error ?? "" })}</Text>
      </View>
    );
  }

  // Keeps the row the keys moved to inside the visible part of the list.
  function reveal(node: View | null) {
    const box = content.current;
    if (!node || !box) return;
    node.measureLayout(box, (_x, y, _w, h) => {
      const { y: top, h: height } = viewport.current;
      if (y < top) scroller.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
      else if (y + h > top + height) scroller.current?.scrollTo({ y: y + h - height + 16, animated: true });
    }, () => {});
  }

  const compact = layout.compact;
  const defs = [...builtInViews(t), ...prefs.views.map((v) => ({ ...v, user: true }))];
  const title = selectedView(defs, ov.query)?.name ?? t("title");
  const sessions = new Set(shown.map((l) => l.workspaceId)).size;
  const projects = [...new Set(all.filter((l) => !l.closed && l.project).map((l) => l.project))].sort();
  const terms = freeTerms(parseQuery(ov.query));
  const anchors = { sort: sortRef, display: displayRef, filter: filterRef };

  async function toggleMenu(id: MenuId) {
    if (menu?.id === id) return setMenu(null);
    const anchor = await measureIn(anchors[id].current, root.current);
    if (anchor) setMenu({ id, anchor });
  }
  const menuChange = (patch: Partial<Overview>) => prefs.setOverview(patch);

  return (
    <View
      ref={root}
      collapsable={false}
      onLayout={(e) => setRootW(e.nativeEvent.layout.width)}
      style={{ flex: 1, flexDirection: compact ? "column" : "row", backgroundColor: c.surface0 }}
    >
      <Side theme={theme} compact={compact} all={all} now={now} query={ov.query} views={prefs.views} onQuery={setQuery} setViews={prefs.setViews} />
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scroller}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={(e) => (viewport.current.y = e.nativeEvent.contentOffset.y)}
          onLayout={(e) => (viewport.current.h = e.nativeEvent.layout.height)}
        >
          <View ref={content} collapsable={false} style={{ padding: compact ? 16 : 28, gap: 14 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap: 10 }}>
            <View style={{ flex: 1, minWidth: 180 }}>
              {params.agentId && navigation ? <BackLink theme={theme} agentId={params.agentId} onPress={() => navigation.openAgent({ agentId: params.agentId! })} /> : null}
              <Text numberOfLines={1} style={{ color: c.foreground, fontSize: theme.fontSize?.["2xl"] ?? 22, fontWeight: "600" }}>{title}</Text>
              <Text style={{ color: c.foregroundMuted, fontSize: base(theme) - 1, marginTop: 2 }}>
                {`${t("lines", { count: shown.length })} · ${t("sessionsCount", { count: sessions })}`}
              </Text>
            </View>
            <MenuButton theme={theme} icon="ArrowUpDown" label={t(SORT_LABEL[ov.sort])} open={menu?.id === "sort"} anchorRef={sortRef} onPress={() => void toggleMenu("sort")} />
            <MenuButton theme={theme} icon="SlidersHorizontal" label={t("display")} open={menu?.id === "display"} anchorRef={displayRef} onPress={() => void toggleMenu("display")} />
            <LayoutToggle theme={theme} value={ov.layout} onChange={(layout) => (setFocus(null), prefs.setOverview({ layout }))} />
          </View>
          <SearchBox theme={theme} value={ov.query} onChange={(q) => setQuery(q, 400)} inputRef={search} projects={projects} />
          <FilterChips theme={theme} query={ov.query} onChange={setQuery} filterOpen={menu?.id === "filter"} filterRef={filterRef} onOpenFilter={() => void toggleMenu("filter")} />
          <Results
            theme={theme}
            compact={compact}
            ov={ov}
            groups={groups}
            memos={memos}
            info={info}
            terms={terms}
            update={update}
            navigation={navigation}
            focusId={current?.item.id}
            editSig={editSig}
            onClear={() => setQuery("")}
            reveal={reveal}
          />
          </View>
        </ScrollView>
        {web && !compact ? (
          <Text style={{ color: c.foregroundMuted, fontSize: sm(theme), paddingHorizontal: 28, paddingVertical: 10 }}>{t("keysHint")}</Text>
        ) : null}
      </View>
      {menu ? (
        <Menu theme={theme} anchor={menu.anchor} rootWidth={rootW} align={menu.id === "filter" ? "left" : "right"} label={t("kbEscape")} onClose={() => setMenu(null)}>
          {menu.id === "sort" ? <SortMenu theme={theme} overview={ov} onChange={menuChange} /> : null}
          {menu.id === "display" ? <DisplayMenu theme={theme} overview={ov} onChange={menuChange} /> : null}
          {menu.id === "filter" ? <FilterMenu theme={theme} query={ov.query} all={all} now={now} projects={projects} onChange={setQuery} /> : null}
        </Menu>
      ) : null}
    </View>
  );
}

interface ResultsProps extends Pick<PluginScreenProps, "theme" | "navigation"> {
  compact: boolean;
  ov: Overview;
  groups: LineGroup[];
  memos: Memos;
  info: Info;
  terms: string[];
  update: Update;
  focusId?: string;
  editSig: { id: string; n: number } | null;
  onClear(): void;
  reveal(node: View | null): void;
}

const CARD = 340;
const GAP = 14;

function Results(p: ResultsProps) {
  const { t, locale } = useT();
  const [width, setWidth] = useState(0);
  const { theme, groups, memos, ov } = p;
  const c = theme.colors;
  if (groups.length === 0) {
    const none = Object.keys(memos).length === 0;
    return (
      <Appear style={[cardStyle(theme), { padding: 24, alignItems: "center", gap: 10 }]}>
        <Icon name="StickyNote" size={22} color={c.foregroundMuted} />
        <Text style={{ color: c.foregroundMuted, fontSize: base(theme), textAlign: "center" }}>{none ? t("emptyAll") : t("emptyFilter")}</Text>
        {none ? null : (
          <Squish accessibilityRole="button" onPress={p.onClear} style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: c.border }}>
            <Text style={{ color: c.foreground, fontSize: sm(theme) }}>{t("clearFilters")}</Text>
          </Squish>
        )}
      </Appear>
    );
  }
  const label = (g: LineGroup) => groupLabel(t, locale, ov.group, g.key, (id) => p.info.get(id)?.name || t("closedSession"));

  if (ov.layout === "cards") {
    // Same width for every card, so a lone card on the last row does not stretch across it.
    const cols = Math.max(1, Math.floor((width + GAP) / (CARD + GAP)));
    const cardW = p.compact || !width || cols === 1 ? "100%" : (width - GAP * (cols - 1)) / cols;
    return (
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: GAP }}>
        {groups.map((g, i) => (
          <Appear key={g.key} delay={Math.min(i, 10) * 40} style={{ width: cardW }}>
            {ov.group === "session" ? (
              <SessionCard
                theme={theme}
                navigation={p.navigation}
                workspaceId={g.key}
                items={g.lines.map((l) => l.item)}
                all={memos[g.key]}
                closed={g.lines[0].closed}
                update={p.update}
                highlight={p.terms}
              />
            ) : (
              <View style={[cardStyle(theme), { padding: 14, gap: 6 }]}>
                {ov.group === "none" ? null : <GroupHeader theme={theme} label={label(g)} count={g.lines.length} />}
                <LineRows {...p} lines={g.lines} />
              </View>
            )}
          </Appear>
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap: 6 }}>
      {groups.map((g) => (
        <Appear key={g.key} style={{ gap: 2 }}>
          {ov.group === "none" ? null : <GroupHeader theme={theme} label={label(g)} count={g.lines.length} />}
          <LineRows {...p} lines={g.lines} />
        </Appear>
      ))}
    </View>
  );
}

function GroupHeader({ theme, label, count }: { theme: PluginTheme; label: string; count: number }) {
  return (
    <View accessibilityRole="header" style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginTop: 6 }}>
      <Text numberOfLines={1} style={{ flexShrink: 1, color: theme.colors.foreground, fontSize: base(theme) - 1, fontWeight: "600" }}>{label}</Text>
      <Text style={{ color: theme.colors.foregroundMuted, fontSize: sm(theme) }}>{count}</Text>
    </View>
  );
}

function Revealed({ active, reveal, children }: { active: boolean; reveal(node: View | null): void; children: ReactNode }) {
  const ref = useRef<View>(null);
  useEffect(() => {
    if (active) reveal(ref.current);
  }, [active]);
  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}

function LineRows({ theme, lines, update, terms, navigation, focusId, editSig, reveal }: ResultsProps & { lines: Line[] }) {
  const { t } = useT();
  const numbers = numbering(lines.map((l) => l.item));
  return (
    <View>
      {lines.map((l, i) => (
        <Revealed key={`${l.workspaceId}:${l.item.id}`} active={l.item.id === focusId} reveal={reveal}>
          <Row
            number={numbers[i]}
            theme={theme}
            workspaceId={l.workspaceId}
            item={l.item}
            update={update}
            highlight={terms}
            focused={l.item.id === focusId}
            editSignal={editSig?.id === l.item.id ? editSig.n : undefined}
            trailing={<SessionLink theme={theme} line={l} terms={terms} navigation={navigation} t={t} />}
          />
        </Revealed>
      ))}
    </View>
  );
}

function SessionLink({ theme, line, terms, navigation, t }: Pick<PluginScreenProps, "theme" | "navigation"> & { line: Line; terms: string[]; t: T }) {
  const text = (
    <Text numberOfLines={1} style={{ maxWidth: 200, paddingTop: 2, color: theme.colors.foregroundMuted, fontSize: sm(theme) }}>
      <Marked text={line.sessionName || t("closedSession")} terms={terms} theme={theme} />
    </Text>
  );
  if (line.closed || !navigation) return text;
  return (
    <Squish accessibilityRole="link" onPress={() => navigation.openWorkspace({ workspaceId: line.workspaceId })} hitSlop={6}>
      {text}
    </Squish>
  );
}

function SessionCard({
  theme,
  workspaceId,
  items,
  all,
  closed,
  navigation,
  update,
  highlight,
}: Pick<PluginScreenProps, "theme" | "navigation"> & {
  workspaceId: string;
  /** The lines that pass the filters. */
  items: MemoItem[];
  /** Every line of the session, for its progress. */
  all: MemoItem[];
  closed: boolean;
  update: Update;
  highlight: string[];
}) {
  const ws = useWorkspace(workspaceId, (w) => ({ name: w.title ?? w.name, project: w.projectDisplayName }));
  const { t } = useT();
  const c = theme.colors;
  return (
    <View style={[cardStyle(theme), { padding: 14, gap: 8, opacity: closed ? 0.6 : 1 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text numberOfLines={1} style={{ flexShrink: 1, color: c.foreground, fontWeight: "600", fontSize: base(theme) }}>
          <Marked text={ws?.name ?? t("closedSession")} terms={highlight} theme={theme} />
        </Text>
        {ws?.project ? <Text numberOfLines={1} style={{ flexShrink: 1, color: c.foregroundMuted, fontSize: sm(theme) }}>{ws.project}</Text> : null}
        <View style={{ flex: 1 }} />
        <Progress theme={theme} items={all} />
      </View>
      <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} highlight={highlight} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, borderTopWidth: 1, borderColor: c.border, paddingTop: 8 }}>
        {!closed && navigation ? (
          <Squish accessibilityRole="link" onPress={() => navigation.openWorkspace({ workspaceId })} hitSlop={8}>
            <Text style={{ color: c.accent, fontSize: sm(theme) }}>{t("openSession")}</Text>
          </Squish>
        ) : null}
        <View style={{ flex: 1 }} />
        {/* The button's own padding would pull its text in from the card's right edge, where the progress above ends. */}
        <View style={{ marginRight: -8 }}>
          <ConfirmButton theme={theme} label={t("clearMemo")} confirm={t("confirmClear")} onConfirm={() => void update((m) => removeWorkspace(m, workspaceId))} />
        </View>
      </View>
    </View>
  );
}

// No host "back" exists, so the chat card passes the tab it came from and this returns to it.
function BackLink({ theme, agentId, onPress }: { theme: PluginTheme; agentId: string; onPress(): void }) {
  const { t } = useT();
  const workspaceId = useAgent(agentId, (a) => a.workspaceId);
  const name = useWorkspace(workspaceId ?? "", (w) => w.title ?? w.name);
  if (!workspaceId || !name) return null;
  const c = theme.colors;
  return (
    <Squish accessibilityRole="link" accessibilityLabel={t("backTo", { name })} onPress={onPress} hitSlop={6} style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", marginBottom: 6 }}>
      <Icon name="ArrowLeft" size={13} color={c.foregroundMuted} />
      <Text numberOfLines={1} style={{ color: c.foregroundMuted, fontSize: sm(theme) }}>{name}</Text>
    </Squish>
  );
}
