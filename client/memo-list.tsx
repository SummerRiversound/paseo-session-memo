import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Linking, Platform, Pressable, Text, TextInput, type TextStyle, View } from "react-native";
import { parseInline } from "../shared/inline-md";
import { matchRanges } from "../shared/query";
import {
  addItem,
  editItem,
  type MemoItem,
  type MemoKind,
  type Memos,
  progress,
  removeItem,
  setDue,
  setKind,
  toggleItem,
} from "../shared/memo-ops";
import { DueChip, DueEditor } from "./due-ui";
import { bare } from "./styles";
import { type T, useT } from "./messages";
import { Appear, Burst, Squish, useEased, useExit, usePop, useSweep } from "./motion";
import { newId } from "./use-memos";

type Update = (edit: (memos: Memos) => Memos) => Promise<void>;

const web = Platform.OS === "web";
const MONO = Platform.select({ web: "ui-monospace, SFMono-Regular, Menlo, monospace", ios: "Menlo", default: "monospace" });
// Borderless field: the host TextInput draws its own box and focus ring, which doubled up here.

function metrics(theme: PluginTheme) {
  const fs = theme.fontSize?.base ?? 14;
  return { fs, lh: Math.round(fs * 1.5), sm: theme.fontSize?.sm ?? 12 };
}

interface ListProps {
  theme: PluginTheme;
  workspaceId: string;
  items: readonly MemoItem[];
  update: Update;
  /** Per-row "put this into the composer" action when set. */
  onInsert?(text: string): void;
  placeholder?: string;
  /** Focuses the add line each time this changes (the panel's open revision). */
  focusSignal?: number;
  /** Search terms to mark in each line. */
  highlight?: readonly string[];
}

export function MemoList({ theme, workspaceId, items, update, onInsert, placeholder, focusSignal, highlight }: ListProps) {
  return (
    <View>
      {items.map((item, i) => (
        <Appear key={item.id} delay={Math.min(i, 8) * 24}>
          <Row theme={theme} workspaceId={workspaceId} item={item} update={update} onInsert={onInsert} highlight={highlight} />
        </Appear>
      ))}
      <AddLine theme={theme} workspaceId={workspaceId} update={update} placeholder={placeholder} focusSignal={focusSignal} />
    </View>
  );
}

/** A soft amber wash for search matches; falls back to surface2 when the theme colour is not #rrggbb. */
export function markColor(theme: PluginTheme) {
  const w = theme.colors.statusWarning;
  return /^#[0-9a-f]{6}$/i.test(w) ? `${w}33` : theme.colors.surface2;
}

/** `text` with every match of `terms` marked. */
export function Marked({ text, terms, theme }: { text: string; terms?: readonly string[]; theme: PluginTheme }): ReactNode {
  const ranges = terms?.length ? matchRanges(text, terms) : [];
  if (!ranges.length) return text;
  const out: ReactNode[] = [];
  let last = 0;
  ranges.forEach(([a, b], i) => {
    if (a > last) out.push(text.slice(last, a));
    out.push(<Text key={i} style={{ backgroundColor: markColor(theme), color: theme.colors.foreground }}>{text.slice(a, b)}</Text>);
    last = b;
  });
  if (last < text.length) out.push(text.slice(last));
  return out;
}

function Inline({ text, style, theme, terms }: { text: string; style: TextStyle; theme: PluginTheme; terms?: readonly string[] }) {
  const c = theme.colors;
  const mark = (t: string) => <Marked text={t} terms={terms} theme={theme} />;
  return (
    <Text style={style}>
      {parseInline(text).map((r, i) => {
        if (r.type === "bold") return <Text key={i} style={{ fontWeight: "600" }}>{mark(r.text)}</Text>;
        if (r.type === "italic") return <Text key={i} style={{ fontStyle: "italic" }}>{mark(r.text)}</Text>;
        if (r.type === "code")
          return (
            <Text key={i} style={{ fontFamily: MONO, fontSize: (style.fontSize ?? 14) - 1, backgroundColor: c.border, color: c.foreground }}>
              {`\u2009${r.text}\u2009`}
            </Text>
          );
        if (r.type === "link")
          return (
            <Text key={i} accessibilityRole="link" onPress={() => void Linking.openURL(r.href)} style={{ color: c.accent, textDecorationLine: "underline" }}>
              {r.text}
            </Text>
          );
        return <Text key={i}>{mark(r.text)}</Text>;
      })}
    </Text>
  );
}

function Checkbox({ theme, done, onPress, label }: { theme: PluginTheme; done: boolean; onPress(): void; label: string }) {
  const c = theme.colors;
  const pop = usePop(done, 1.35);
  const [sparks, setSparks] = useState(0);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      hitSlop={10}
      onPress={() => {
        if (!done) setSparks((n) => n + 1);
        onPress();
      }}
    >
      <Animated.View
        style={{
          width: 15,
          height: 15,
          borderRadius: 4,
          borderWidth: 1.5,
          borderColor: done ? c.statusSuccess : c.foregroundMuted,
          backgroundColor: done ? c.statusSuccess : "transparent",
          alignItems: "center",
          justifyContent: "center",
          transform: [{ scale: pop }],
        }}
      >
        {done ? <Icon name="Check" size={11} color={c.surface0} /> : null}
      </Animated.View>
      <Burst fire={sparks} color={c.statusSuccess} radius={14} />
    </Pressable>
  );
}

function Action({ theme, icon, label, onPress }: { theme: PluginTheme; icon: string; label: string; onPress(): void }) {
  return (
    <Squish accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={{ padding: 3, borderRadius: 5 }}>
      <Icon name={icon} size={13} color={theme.colors.foregroundMuted} />
    </Squish>
  );
}

type RowProps = Omit<ListProps, "items" | "placeholder" | "focusSignal"> & {
  item: MemoItem;
  /** Shown at the line's end, before the hover actions (the overview's session name). */
  trailing?: ReactNode;
  /** Keyboard focus from the overview. */
  focused?: boolean;
  /** Starts editing each time this changes. */
  editSignal?: number;
};

export function Row({ theme, workspaceId, item, update, onInsert, highlight, trailing, focused, editSignal }: RowProps) {
  const c = theme.colors;
  const { t, locale } = useT();
  const { fs, lh } = metrics(theme);
  const [hover, setHover] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dueOpen, setDueOpen] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const kindPop = usePop(item.kind, 1.2);
  const strike = useSweep(item.done, 260);
  const exit = useExit();
  const todo = item.kind === "todo";
  const done = todo && item.done;
  const showActions = !web || hover || editing || dueOpen;
  const firstSignal = useRef(editSignal);
  useEffect(() => {
    // Only a new signal starts editing, not one that was already there when the row mounted.
    if (!editSignal || editSignal === firstSignal.current) return;
    setDraft(item.text);
    setEditing(true);
  }, [editSignal]);

  function save() {
    setEditing(false);
    if (draft !== item.text) void update((m) => editItem(m, workspaceId, item.id, draft));
  }

  return (
    <Pressable onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} accessible={false}>
      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 9,
            paddingVertical: 4,
            paddingHorizontal: 6,
            marginHorizontal: -6,
            borderRadius: 7,
            backgroundColor: hover || editing || focused ? c.surface2 : "transparent",
          },
          exit.style,
        ]}
      >
        <Animated.View style={{ width: 15, height: lh, alignItems: "center", justifyContent: "center", transform: [{ scale: kindPop }] }}>
          {todo ? (
            <Checkbox theme={theme} done={item.done} label={item.text} onPress={() => void update((m) => toggleItem(m, workspaceId, item.id))} />
          ) : (
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c.foregroundMuted }} />
          )}
        </Animated.View>

        <View style={{ flex: 1 }}>
          {editing ? (
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={save}
              onBlur={save}
              onKeyPress={(e) => {
                if (e.nativeEvent.key === "Escape") {
                  setDraft(item.text);
                  setEditing(false);
                }
              }}
              autoFocus
              accessibilityLabel={t("editLine")}
              style={[bare, { color: c.foreground, fontSize: fs, lineHeight: lh, minHeight: lh }]}
            />
          ) : (
            <Pressable accessibilityHint={t("editHint")} onPress={() => { setDraft(item.text); setEditing(true); }}>
              <Inline
                theme={theme}
                text={item.text}
                terms={highlight}
                style={{
                  color: done ? c.foregroundMuted : c.foreground,
                  fontSize: fs,
                  lineHeight: lh,
                  textDecorationLine: done ? "line-through" : "none",
                }}
              />
              {done ? (
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: 0,
                    top: lh / 2 - 1,
                    height: 1.5,
                    backgroundColor: c.statusSuccess,
                    width: strike.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                    opacity: strike.interpolate({ inputRange: [0, 0.97, 1], outputRange: [1, 1, 0] }),
                  }}
                />
              ) : null}
            </Pressable>
          )}
          {todo ? (
            <DueChip
              theme={theme}
              item={item}
              t={t}
              locale={locale}
              onEdit={() => setDueOpen((v) => !v)}
              onToggleRemind={() => void update((m) => setDue(m, workspaceId, item.id, item.due ?? null, !item.remind))}
            />
          ) : null}
          {dueOpen ? (
            <DueEditor
              theme={theme}
              t={t}
              hasDue={!!item.due}
              onPick={(d) => {
                setDueOpen(false);
                void update((m) => setDue(m, workspaceId, item.id, d.toISOString(), item.remind ?? false));
              }}
              onClear={() => {
                setDueOpen(false);
                void update((m) => setDue(m, workspaceId, item.id, null, false));
              }}
            />
          ) : null}
        </View>

        {trailing}
        {/* On web the actions float over the line's end on hover, so hidden ones take no width. */}
        <View
          style={[
            { flexDirection: "row", gap: 2, height: lh, alignItems: "center", opacity: showActions ? 1 : 0 },
            web ? { position: "absolute", right: 4, top: 4, paddingLeft: 6, borderRadius: 6, backgroundColor: c.surface2 } : null,
          ]}
          pointerEvents={showActions ? "auto" : "none"}
        >
          {onInsert && !done ? <Action theme={theme} icon="CornerDownLeft" label={t("insert")} onPress={() => onInsert(item.text)} /> : null}
          {todo && !done ? <Action theme={theme} icon="Clock" label={t("due")} onPress={() => setDueOpen((v) => !v)} /> : null}
          <Action
            theme={theme}
            icon={todo ? "Text" : "SquareCheck"}
            label={todo ? t("toNote") : t("toTodo")}
            onPress={() => void update((m) => setKind(m, workspaceId, item.id, todo ? "note" : "todo"))}
          />
          <Action
            theme={theme}
            icon="X"
            label={t("remove")}
            onPress={() => exit.leave(() => void update((m) => removeItem(m, workspaceId, item.id)))}
          />
        </View>
      </Animated.View>
    </Pressable>
  );
}

const TODO_PREFIX = /^\[\s?\]\s/;

function AddLine({ theme, workspaceId, update, placeholder, focusSignal }: Pick<ListProps, "theme" | "workspaceId" | "update" | "placeholder" | "focusSignal">) {
  const c = theme.colors;
  const { t } = useT();
  const { fs, lh, sm } = metrics(theme);
  const [kind, setKindState] = useState<MemoKind>("note");
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const kindPop = usePop(kind, 1.3);
  const todo = kind === "todo";
  const input = useRef<TextInput>(null);
  useEffect(() => {
    if (focusSignal !== undefined) input.current?.focus();
  }, [focusSignal]);

  function change(text: string) {
    // "[ ] " at the start turns the line into a todo, as in Markdown task lists.
    if (TODO_PREFIX.test(text)) {
      setKindState("todo");
      return setDraft(text.replace(TODO_PREFIX, ""));
    }
    setDraft(text);
  }
  function add() {
    if (!draft.trim()) return;
    const text = draft;
    setDraft("");
    void update((m) => addItem(m, workspaceId, text, newId(), kind, Date.now()));
  }
  const flip = () => setKindState((k) => (k === "todo" ? "note" : "todo"));

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        marginTop: 2,
        paddingVertical: 4,
        paddingHorizontal: 6,
        marginHorizontal: -6,
        borderRadius: 7,
        backgroundColor: focused ? c.surface2 : "transparent",
      }}
    >
      <Squish
        accessibilityRole="button"
        accessibilityLabel={todo ? t("addingTodo") : t("addingNote")}
        onPress={flip}
        hitSlop={8}
        style={{ width: 15, height: lh, alignItems: "center", justifyContent: "center" }}
      >
        <Animated.View style={{ transform: [{ scale: kindPop }] }}>
          {todo ? (
            <View style={{ width: 15, height: 15, borderRadius: 4, borderWidth: 1.5, borderColor: c.foregroundMuted, borderStyle: "dashed" }} />
          ) : (
            <Icon name="Plus" size={14} color={c.foregroundMuted} />
          )}
        </Animated.View>
      </Squish>
      <TextInput
        ref={input}
        value={draft}
        onChangeText={change}
        onSubmitEditing={add}
        submitBehavior="submit"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyPress={(e) => {
          if (web && e.nativeEvent.key === "Tab") {
            e.preventDefault();
            flip();
          }
        }}
        placeholder={todo ? t("addTodo") : (placeholder ?? t("addNote"))}
        placeholderTextColor={c.foregroundMuted}
        accessibilityLabel={t("addLine")}
        style={[bare, { flex: 1, color: c.foreground, fontSize: fs, lineHeight: lh, minHeight: lh }]}
      />
      {web && focused ? (
        <Text style={{ color: c.foregroundMuted, fontSize: sm - 1, borderWidth: 1, borderColor: c.border, borderRadius: 4, paddingHorizontal: 4 }}>
          {todo ? t("tabToNote") : t("tabToTodo")}
        </Text>
      ) : null}
    </View>
  );
}

/** "1/3" with a mini bar that eases; bursts and says so when the last todo is done. */
export function Progress({ theme, items }: { theme: PluginTheme; items: readonly MemoItem[] | undefined }) {
  const c = theme.colors;
  const { sm } = metrics(theme);
  const { done, total } = progress(items);
  const all = total > 0 && done === total;
  const fill = useEased(total ? done / total : 0);
  const pop = usePop(done);
  const [party, setParty] = useState(0);
  const wasAll = useRef(all);
  useEffect(() => {
    if (all && !wasAll.current) setParty((n) => n + 1);
    wasAll.current = all;
  }, [all]);
  if (!total) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 28, height: 3, borderRadius: 2, backgroundColor: c.border, overflow: "hidden" }}>
        <Animated.View
          style={{
            height: 3,
            backgroundColor: all ? c.statusSuccess : c.foregroundMuted,
            width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
          }}
        />
      </View>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Text style={{ color: all ? c.statusSuccess : c.foregroundMuted, fontSize: sm, fontVariant: ["tabular-nums"] }}>
          {done}/{total}
        </Text>
        <Burst fire={party} color={c.statusSuccess} radius={22} />
      </Animated.View>
    </View>
  );
}
