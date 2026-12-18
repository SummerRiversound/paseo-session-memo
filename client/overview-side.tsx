import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, ScrollView } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import type { SavedView } from "../shared/memos";
import { filterLines, hasToken, type Line, normalize, parseQuery, type Token, toggleInQuery } from "../shared/query";
import { ConfirmButton } from "./controls";
import { type T, useT } from "./messages";
import { Squish } from "./motion";
import { bare } from "./styles";
import { newId } from "./use-memos";

const web = Platform.OS === "web";

export interface ViewDef {
  id: string;
  name: string;
  query: string;
  user?: boolean;
  danger?: boolean;
}

export const builtInViews = (t: T): ViewDef[] => [
  { id: "today", name: t("viewToday"), query: "due:today" },
  { id: "overdue", name: t("viewOverdue"), query: "due:overdue", danger: true },
  { id: "week", name: t("viewWeek"), query: "is:todo due:week" },
  { id: "all", name: t("viewAll"), query: "" },
];

/** The view whose query is the current one, built-in or saved. */
export const selectedView = (views: readonly ViewDef[], query: string) => views.find((v) => normalize(v.query) === normalize(query));

interface SideProps {
  theme: PluginTheme;
  compact: boolean;
  all: readonly Line[];
  now: Date;
  query: string;
  views: readonly SavedView[];
  onQuery(q: string): void;
  setViews(edit: (v: SavedView[]) => SavedView[]): Promise<void>;
}

/** Saved views, projects and live/closed sessions: a left column, or a chip row when compact. */
export function Side({ theme, compact, all, now, query, views, onQuery, setViews }: SideProps) {
  const { t } = useT();
  const c = theme.colors;
  const count = (q: string) => filterLines(all, parseQuery(q), now).length;
  const tokens = parseQuery(query);
  const defs = [...builtInViews(t), ...views.map((v) => ({ ...v, user: true }))];
  const selected = selectedView(defs, query);
  const projects = [...new Set(all.filter((l) => !l.closed && l.project).map((l) => l.project))].sort();
  const toggle = (tok: Token) => onQuery(toggleInQuery(query, tok));
  const tok = (key: Token["key"], value: string): Token => ({ key, value, neg: false });
  const closedCount = count("is:closed");

  const rows = (
    <>
      <Header theme={theme} compact={compact} label={t("savedViews")} first />
      {defs.map((v) => (
        <ViewRow
          key={v.id}
          theme={theme}
          compact={compact}
          view={v}
          count={count(v.query)}
          selected={selected?.id === v.id}
          onPress={() => onQuery(v.query)}
          onRename={(name) => void setViews((vs) => vs.map((x) => (x.id === v.id ? { ...x, name } : x)))}
          onDelete={() => void setViews((vs) => vs.filter((x) => x.id !== v.id))}
        />
      ))}
      <SaveView theme={theme} compact={compact} onSave={(name) => void setViews((vs) => [...vs, { id: newId(), name, query: normalize(query) }])} />
      {projects.length ? <Header theme={theme} compact={compact} label={t("projects")} /> : null}
      {projects.map((p) => (
        <SideRow
          key={p}
          theme={theme}
          compact={compact}
          label={p}
          count={count(`project:"${p}"`)}
          selected={hasToken(tokens, tok("project", p))}
          onPress={() => toggle(tok("project", p))}
        />
      ))}
      <Header theme={theme} compact={compact} label={t("sessions")} />
      <SideRow
        theme={theme}
        compact={compact}
        label={t("liveSessions")}
        count={count("is:live")}
        selected={hasToken(tokens, tok("is", "live"))}
        onPress={() => toggle(tok("is", "live"))}
      />
      {closedCount ? (
        <SideRow
          theme={theme}
          compact={compact}
          label={t("closedSessions")}
          count={closedCount}
          selected={hasToken(tokens, tok("is", "closed"))}
          onPress={() => toggle(tok("is", "closed"))}
        />
      ) : null}
    </>
  );

  if (compact) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, borderBottomWidth: 1, borderColor: c.border }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10, gap: 6, alignItems: "center" }}
      >
        {rows}
      </ScrollView>
    );
  }
  return (
    <ScrollView
      style={{ width: 230, flexGrow: 0, borderRightWidth: 1, borderColor: c.border }}
      contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 20, gap: 2 }}
    >
      {rows}
    </ScrollView>
  );
}

function Header({ theme, compact, label, first }: { theme: PluginTheme; compact: boolean; label: string; first?: boolean }) {
  if (compact) return first ? null : <View style={{ width: 1, height: 18, backgroundColor: theme.colors.border, marginHorizontal: 4 }} />;
  return (
    <Text
      accessibilityRole="header"
      style={{ color: theme.colors.foregroundMuted, fontSize: (theme.fontSize?.sm ?? 12) - 1, paddingHorizontal: 10, paddingTop: first ? 0 : 14, paddingBottom: 4 }}
    >
      {label}
    </Text>
  );
}

function rowStyle(theme: PluginTheme, compact: boolean, selected: boolean, hover: boolean) {
  const c = theme.colors;
  const bg = selected ? c.surface2 : hover ? c.surface1 : "transparent";
  return compact
    ? { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: selected ? c.foregroundMuted : c.border, backgroundColor: bg }
    : { flexDirection: "row" as const, alignItems: "center" as const, gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 7, backgroundColor: bg };
}

function SideRow({
  theme,
  compact,
  label,
  count,
  selected,
  danger,
  onPress,
  onLongPress,
  actions,
}: {
  theme: PluginTheme;
  compact: boolean;
  label: ReactNode;
  count: number;
  selected: boolean;
  danger?: boolean;
  onPress(): void;
  onLongPress?(): void;
  /** Replaces the count while hovered (web) or after a long press (native). */
  actions?: ReactNode;
}) {
  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      // Pointer enter/leave so the hover actions stay while the pointer is on them (see memo-list Row).
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={rowStyle(theme, compact, selected, hover)}
    >
      <Text numberOfLines={1} style={{ flexShrink: 1, flexGrow: compact ? 0 : 1, color: compact && !selected ? c.foregroundMuted : c.foreground, fontSize: compact ? sm : (theme.fontSize?.base ?? 14) - 1 }}>
        {label}
      </Text>
      {actions && (hover || !web) ? (
        actions
      ) : (
        <Text style={{ color: danger && count > 0 ? c.statusDanger : c.foregroundMuted, fontSize: sm, fontVariant: ["tabular-nums"] }}>{count}</Text>
      )}
    </Pressable>
  );
}

function NameInput({ theme, initial, placeholder, onDone }: { theme: PluginTheme; initial: string; placeholder: string; onDone(name: string | null): void }) {
  const [draft, setDraft] = useState(initial);
  return (
    <TextInput
      value={draft}
      onChangeText={setDraft}
      autoFocus
      placeholder={placeholder}
      placeholderTextColor={theme.colors.foregroundMuted}
      accessibilityLabel={placeholder}
      onSubmitEditing={() => onDone(draft.trim() || null)}
      onBlur={() => onDone(null)}
      onKeyPress={(e) => e.nativeEvent.key === "Escape" && onDone(null)}
      style={[bare, { flex: 1, minWidth: 120, color: theme.colors.foreground, fontSize: (theme.fontSize?.base ?? 14) - 1, paddingHorizontal: 10, paddingVertical: 6 }]}
    />
  );
}

function ViewRow({
  theme,
  compact,
  view,
  count,
  selected,
  onPress,
  onRename,
  onDelete,
}: {
  theme: PluginTheme;
  compact: boolean;
  view: ViewDef;
  count: number;
  selected: boolean;
  onPress(): void;
  onRename(name: string): void;
  onDelete(): void;
}) {
  const { t } = useT();
  const [renaming, setRenaming] = useState(false);
  const [showActions, setShowActions] = useState(false);
  if (renaming) {
    return <NameInput theme={theme} initial={view.name} placeholder={t("viewName")} onDone={(name) => (setRenaming(false), name && onRename(name))} />;
  }
  const actions = view.user && (web || showActions) ? (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 2 }}>
      <Squish accessibilityRole="button" accessibilityLabel={t("renameView")} hitSlop={6} onPress={() => setRenaming(true)} style={{ padding: 2 }}>
        <Icon name="Pencil" size={12} color={theme.colors.foregroundMuted} />
      </Squish>
      <ConfirmButton theme={theme} label={t("deleteView")} confirm={t("confirmDeleteView")} onConfirm={onDelete} />
    </View>
  ) : undefined;
  return (
    <SideRow
      theme={theme}
      compact={compact}
      label={view.name}
      count={count}
      selected={selected}
      danger={view.danger}
      onPress={onPress}
      onLongPress={view.user ? () => setShowActions((v) => !v) : undefined}
      actions={actions}
    />
  );
}

function SaveView({ theme, compact, onSave }: { theme: PluginTheme; compact: boolean; onSave(name: string): void }) {
  const { t } = useT();
  const c = theme.colors;
  const [naming, setNaming] = useState(false);
  if (naming) return <NameInput theme={theme} initial="" placeholder={t("viewName")} onDone={(name) => (setNaming(false), name && onSave(name))} />;
  return (
    <Squish
      accessibilityRole="button"
      onPress={() => setNaming(true)}
      style={[rowStyle(theme, compact, false, false), compact ? { borderStyle: "dashed" } : null]}
    >
      <Icon name="Plus" size={12} color={c.foregroundMuted} />
      <Text style={{ color: c.foregroundMuted, fontSize: compact ? (theme.fontSize?.sm ?? 12) : (theme.fontSize?.base ?? 14) - 1 }}>{t("saveView")}</Text>
    </Squish>
  );
}
