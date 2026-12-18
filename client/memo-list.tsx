import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Linking, Platform, Pressable, Text, TextInput, type TextStyle, View } from "react-native";
import { blockPrefix, clampIndent, isMultiLinePaste, type LineType, lineType, numbering, parseBlock, splitPaste } from "../shared/blocks";
import { parseInline } from "../shared/inline-md";
import { matchRanges } from "../shared/query";
import {
  editItem,
  insertItem,
  joinLines,
  type MemoItem,
  mergeLines,
  type Memos,
  newItem,
  progress,
  removeItem,
  setBlock,
  setDue,
  setIndent,
  setKind,
  toggleItem,
} from "../shared/memo-ops";
import { DuePicker } from "./due-picker";
import { DueChip } from "./due-ui";
import { blockText, choiceIcon, INDENT_STEP, type LineKey, useLineInput } from "./line-input";
import { bare } from "./styles";
import { type T, useT } from "./messages";
import { Appear, Burst, Squish, useEased, useExit, usePop, useSweep } from "./motion";
import { newId } from "./use-memos";

type Update = (edit: (memos: Memos) => Memos) => Promise<void>;

const web = Platform.OS === "web";
const MONO = Platform.select({ web: "ui-monospace, SFMono-Regular, Menlo, monospace", ios: "Menlo", default: "monospace" });
// Borderless field: the host TextInput draws its own box and focus ring, which doubled up here.

export function metrics(theme: PluginTheme) {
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
  /** Room the first line leaves on its right for controls laid over it. */
  firstInset?: number;
}

/** The type a new line below gets: headings stand alone, lists, todos and quotes carry on. */
const nextType = (type: LineType): LineType => (type === "h1" || type === "h2" || type === "h3" ? "bullet" : type);

/**
 * The line Enter opened between rows. It is not stored until it has text: `after` is the line it goes
 * after (null: the top), `fallback` where it shows while `after` is still being saved.
 */
type Opened = { after: string | null; fallback: string | null; n: number; text: string; type: LineType; indent: number };

export function MemoList({ theme, workspaceId, items, update, onInsert, placeholder, focusSignal, highlight, firstInset }: ListProps) {
  const numbers = numbering(items);
  // The row the keyboard moved into: its text and caret, since a merge is not stored yet.
  const [edit, setEdit] = useState<{ id: string; n: number; at?: EditAt } | null>(null);
  const [addFocus, setAddFocus] = useState(0);
  const [opened, setOpened] = useState<Opened | null>(null);
  const editRow = (item: MemoItem, at?: EditAt) => setEdit((e) => ({ id: item.id, n: (e?.n ?? 0) + 1, at }));
  const toAdd = () => setAddFocus((n) => n + 1);
  const has = (id: string | null) => id !== null && items.some((i) => i.id === id);
  const anchor = !opened ? undefined : has(opened.after) ? opened.after : has(opened.fallback) ? opened.fallback : null;

  function rowKey(i: number, key: LineKey, draft: string) {
    const prev = items[i - 1];
    const item = items[i];
    if (key === "up") return !!prev && (editRow(prev), true);
    if (key === "down") return items[i + 1] ? (editRow(items[i + 1]), true) : (toAdd(), true);
    if (!draft) {
      void update((m) => removeItem(m, workspaceId, item.id));
      return prev ? (editRow(prev), true) : (toAdd(), true);
    }
    if (!prev) return false;
    void update((m) => mergeLines(m, workspaceId, prev.id, item.id, draft));
    editRow(prev, { text: joinLines(prev, item, draft), caret: prev.text.length });
    return true;
  }
  /** Enter on row `i`: a new line below with `tail` (the text after the caret), or above when `tail` is null. */
  function rowEnter(i: number, tail: string | null) {
    const item = items[i];
    const prev = items[i - 1]?.id ?? null;
    const at = tail === null ? { after: prev, fallback: null } : { after: item.id, fallback: prev };
    setOpened((o) => ({ ...at, n: (o?.n ?? 0) + 1, text: tail ?? "", type: nextType(lineType(item)), indent: item.indent ?? 0 }));
  }
  function openedKey(key: LineKey, draft: string) {
    const i = items.findIndex((x) => x.id === anchor);
    const above = items[i];
    if (key === "down") return items[i + 1] ? (editRow(items[i + 1]), true) : (toAdd(), true);
    if (key === "back" && draft) return false;
    if (!above) return false;
    // Moving off with text saves it on blur; an empty line just goes.
    if (key === "back") setOpened(null);
    editRow(above);
    return true;
  }
  function addKey(key: LineKey, draft: string) {
    const last = items[items.length - 1];
    if (!last || key === "down" || (key === "back" && draft)) return false;
    editRow(last);
    return true;
  }

  // The first line keeps its element (no wrapper), so a line becoming first does not remount.
  const first = anchor === null ? "opened" : items.length ? "row" : "add";
  const openedLine = opened ? (
    <AddLine
      key="opened"
      inset={first === "opened" ? firstInset : undefined}
      theme={theme}
      workspaceId={workspaceId}
      update={update}
      onInsert={onInsert}
      refocus={opened.n}
      onLineKey={openedKey}
      after={opened.after}
      initial={opened}
      onAdded={(id) => setOpened((o) => o && { ...o, after: id, fallback: anchor ?? null })}
      onClose={() => setOpened(null)}
    />
  ) : null;
  const rows: ReactNode[] = anchor === null ? [openedLine] : [];
  items.forEach((item, i) => {
    rows.push(
      <Appear key={item.id} delay={Math.min(i, 8) * 24}>
        <Row
          theme={theme}
          workspaceId={workspaceId}
          item={item}
          inset={i === 0 && first === "row" ? firstInset : undefined}
          number={numbers[i]}
          update={update}
          onInsert={onInsert}
          highlight={highlight}
          editSignal={edit?.id === item.id ? edit.n : undefined}
          editAt={edit?.id === item.id ? edit.at : undefined}
          onLineKey={(key, draft) => rowKey(i, key, draft)}
          onEnter={(tail) => rowEnter(i, tail)}
        />
      </Appear>,
    );
    if (item.id === anchor) rows.push(openedLine);
  });

  rows.push(
    <AddLine
      key="add"
      inset={first === "add" ? firstInset : undefined}
      theme={theme}
      workspaceId={workspaceId}
      update={update}
      onInsert={onInsert}
      placeholder={placeholder}
      quiet={items.length > 0}
      focusSignal={focusSignal}
      refocus={addFocus}
      onLineKey={addKey}
    />,
  );
  return <View>{rows}</View>;
}

/** Text and caret a row starts editing with, when not its stored text with the caret at the end. */
type EditAt = { text: string; caret: number };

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
  /** The number a numbered line shows, from its position in the list. */
  number?: number;
  /** Shown at the line's end, before the hover actions (the overview's session name). */
  trailing?: ReactNode;
  /** Room left on the right for controls laid over the line. */
  inset?: number;
  /** Keyboard focus from the overview. */
  focused?: boolean;
  /** Starts editing each time this changes. */
  editSignal?: number;
  editAt?: EditAt;
  /** Backspace at the start, ↑ or ↓ at the edge, with the line's draft; true when the list moved. */
  onLineKey?(key: LineKey, draft: string): boolean;
  /** Enter, after the row saved the text before the caret: `tail` is the text after it, null for a line above. */
  onEnter?(tail: string | null): void;
};

/** `item` rewritten as `type`, by the same rule the stored edit uses. */
const asType = (item: MemoItem, type: LineType) => setBlock({ x: [item] }, "x", item.id, type).x[0];

export function Row({ theme, workspaceId, item, number, update, onInsert, highlight, trailing, inset, focused, editSignal, editAt, onLineKey, onEnter }: RowProps) {
  const c = theme.colors;
  const { t, locale } = useT();
  const [hover, setHover] = useState(false);
  const [editing, setEditing] = useState(false);
  const [dueOpen, setDueOpen] = useState(false);
  const column = useRef<View>(null);
  const [draft, setDraft] = useState(item.text);
  const [caret, setCaret] = useState<number>();
  // Set while an edit is open, so the blur that follows a save, an Escape or a move saves nothing.
  const live = useRef(false);
  const kindPop = usePop(item.kind, 1.2);
  const strike = useSweep(item.done, 260);
  const exit = useExit();
  const type = lineType(item);
  const todo = type === "todo";
  const done = todo && item.done;
  const body = todo ? item.text : parseBlock(item.text).body;
  const text = blockText(theme, type);
  const lh = text.lineHeight;
  const heading = type === "h1" || type === "h2" || type === "h3";
  const showActions = !web || hover || editing || dueOpen;
  const firstSignal = useRef(editSignal);
  useEffect(() => {
    // Only a new signal starts editing, not one that was already there when the row mounted.
    if (!editSignal || editSignal === firstSignal.current) return;
    begin(editAt?.text, editAt?.caret);
  }, [editSignal]);
  useEffect(() => {
    // The caret is placed as the field mounts; after that it is the user's.
    if (caret !== undefined) setCaret(undefined);
  }, [caret]);

  function begin(text = item.text, at = text.length) {
    live.current = true;
    setDraft(text);
    setCaret(at);
    setEditing(true);
  }
  function end(keep: boolean, text = draft) {
    if (!live.current) return;
    live.current = false;
    setEditing(false);
    if (keep && text !== item.text) void update((m) => editItem(m, workspaceId, item.id, text));
  }
  const line = useLineInput(theme, {
    value: draft,
    onChangeText: setDraft,
    onSubmit(at) {
      if (!onEnter) return end(true);
      // A caret inside the "# " prefix counts as the start of the line.
      const start = todo ? 0 : draft.length - parseBlock(draft).body.length;
      const pos = Math.max(at, start);
      const tail = draft.slice(pos);
      // At the start of a written line: a new empty line above, as Enter at a line's start does in editors.
      if (pos === start && tail.trim()) return end(true), onEnter(null);
      end(true, draft.slice(0, pos));
      onEnter(tail.trimStart());
    },
    onBlur: (text) => end(true, text),
    onEscape: () => (setDraft(item.text), end(false)),
    // Backspace hands the draft to the list (merged or dropped there); arrows save it first.
    onLineKey: onLineKey && ((key) => onLineKey(key, draft) && (end(key !== "back"), true)),
    selection: caret === undefined ? undefined : { start: caret, end: caret },
    line: { todo, done: todo ? item.done : undefined, hasDue: !!item.due, remind: !!item.remind, insert: !!onInsert, remove: true },
    onPick(p, text) {
      // A line emptied down to the `/query` keeps its stored text.
      const base = (text ?? draft).trim() ? (text ?? draft) : item.text;
      const keep = (m: Memos) => (base === item.text ? m : editItem(m, workspaceId, item.id, base));
      const on = (edit: (m: Memos) => Memos) => (setDraft(base), void update((m) => edit(keep(m))));
      if (typeof p === "object") {
        // A due time makes a note a todo.
        setDraft(asType({ ...item, text: base.trim() }, "todo").text);
        return void update((m) =>
          setDue(setBlock(keep(m), workspaceId, item.id, "todo"), workspaceId, item.id, p.due.toISOString(), p.remind ?? !!item.remind, p.remindBefore),
        );
      }
      if (p === "dueMenu") {
        end(true, base);
        return setDueOpen(true);
      }
      if (p === "indent" || p === "outdent") return on((m) => setIndent(m, workspaceId, item.id, (item.indent ?? 0) + (p === "indent" ? 1 : -1)));
      if (p === "clearDue") return on((m) => setDue(m, workspaceId, item.id, null, false));
      if (p === "remindOn" || p === "remindOff") return on((m) => setDue(m, workspaceId, item.id, item.due ?? null, p === "remindOn"));
      if (p === "done" || p === "undone") return on((m) => toggleItem(m, workspaceId, item.id));
      if (p === "insert") return end(true, base), onInsert?.(base);
      if (p === "delete") {
        live.current = false;
        setEditing(false);
        return exit.leave(() => void update((m) => removeItem(m, workspaceId, item.id)));
      }
      setDraft(asType({ ...item, text: base.trim() }, p).text);
      void update((m) => setBlock(keep(m), workspaceId, item.id, p));
    },
    onDone() {
      if (!todo) return false;
      void update((m) => toggleItem(m, workspaceId, item.id));
      return true;
    },
    submitBehavior: "blurAndSubmit",
    minHeight: lh,
  });
  const { style: growStyle, ...inputProps } = line.props;

  return (
    // Pointer enter/leave, not Pressable hover: react-native-web ends a parent's hover when the pointer
    // enters a nested pressable, which hid the actions under the pointer before they could be clicked.
    <View onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} style={inset ? { marginRight: inset } : undefined}>
      <Animated.View
        style={[
          {
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 9,
            paddingVertical: 4,
            paddingLeft: 6 + (item.indent ?? 0) * INDENT_STEP,
            paddingRight: 6,
            marginHorizontal: -6,
            marginTop: type === "h1" || type === "h2" ? 6 : 0,
            borderRadius: 7,
            backgroundColor: hover || editing || focused ? c.surface2 : "transparent",
          },
          exit.style,
        ]}
      >
        <Animated.View
          style={[
            { minWidth: 15, alignItems: "center", justifyContent: "center", transform: [{ scale: kindPop }] },
            type === "quote" ? { alignSelf: "stretch" } : { height: lh },
          ]}
        >
          {todo ? (
            <Checkbox theme={theme} done={item.done} label={body} onPress={() => void update((m) => toggleItem(m, workspaceId, item.id))} />
          ) : type === "numbered" ? (
            <Text style={{ color: c.foregroundMuted, fontSize: text.fontSize, lineHeight: lh, fontVariant: ["tabular-nums"] }}>{`${number ?? 1}.`}</Text>
          ) : type === "quote" ? (
            <View style={{ width: 3, flex: 1, borderRadius: 2, backgroundColor: c.border }} />
          ) : heading ? null : (
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c.foregroundMuted }} />
          )}
        </Animated.View>

        <View ref={column} style={{ flex: 1 }}>
          {editing ? (
            <>
              <TextInput
                ref={line.ref}
                {...inputProps}
                autoFocus
                accessibilityLabel={t("editLine")}
                style={[bare, { color: c.foreground, ...text }, growStyle]}
              />
              {line.menu}
            </>
          ) : (
            <Pressable accessibilityHint={t("editHint")} onPress={() => begin()}>
              <Inline
                theme={theme}
                text={body}
                terms={highlight}
                style={{
                  color: done ? c.foregroundMuted : c.foreground,
                  ...text,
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
            <DuePicker
              theme={theme}
              workspaceId={workspaceId}
              anchor={column}
              value={item.due ? item : undefined}
              onSet={(v) => {
                setDueOpen(false);
                // Set from a note (the `/` menu), it becomes a todo.
                void update((m) =>
                  setDue(setBlock(m, workspaceId, item.id, "todo"), workspaceId, item.id, v.due.toISOString(), v.remind, v.remindBefore),
                );
              }}
              onClear={
                item.due
                  ? () => {
                      setDueOpen(false);
                      void update((m) => setDue(m, workspaceId, item.id, null, false));
                    }
                  : undefined
              }
              onClose={() => setDueOpen(false)}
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
            onPress={() => void update((m) => (todo ? setKind(m, workspaceId, item.id, "note") : setBlock(m, workspaceId, item.id, "todo")))}
          />
          <Action
            theme={theme}
            icon="X"
            label={t("remove")}
            onPress={() => exit.leave(() => void update((m) => removeItem(m, workspaceId, item.id)))}
          />
        </View>
      </Animated.View>
    </View>
  );
}

const TODO_PREFIX = /^\[\s?\]\s/;

/** A due time chosen for the line being written; it is set as the line is added. */
type Pending = { due: string; remind: boolean; remindBefore?: number };

function AddLine({
  theme,
  workspaceId,
  update,
  onInsert,
  placeholder,
  quiet,
  inset,
  focusSignal,
  refocus,
  onLineKey,
  after,
  initial,
  onAdded,
  onClose,
}: Pick<ListProps, "theme" | "workspaceId" | "update" | "onInsert" | "placeholder" | "focusSignal"> & {
  /** Lines exist above, so the hint shows only while the add line is hovered or focused. */
  quiet?: boolean;
  /** Room left on the right for controls laid over the line. */
  inset?: number;
  /** Focuses the add line each time this changes (the keyboard moved down into it). */
  refocus: number;
  onLineKey(key: LineKey, draft: string): boolean;
  /** Set for a line opened between rows: its lines go after this one (null: the top). */
  after?: string | null;
  /** The opened line's starting text (caret at its start), type and indent. */
  initial?: { text: string; type: LineType; indent: number };
  /** An opened line added `id` and goes on after it. */
  onAdded?(id: string): void;
  /** An opened line lost focus or Escape was pressed; it saved what it had. */
  onClose?(): void;
}) {
  const c = theme.colors;
  const { t, locale } = useT();
  const { sm } = metrics(theme);
  const between = after !== undefined;
  // The type and indent the next line gets; shown by the leading glyph and the line's offset.
  const [type, setType] = useState<LineType>(initial?.type ?? "bullet");
  const [indent, setIndentState] = useState(initial?.indent ?? 0);
  const [draft, setDraft] = useState(initial?.text ?? "");
  const [start, setStart] = useState<number | undefined>(initial?.text ? 0 : undefined);
  // A due time picked from the `/` menu for the line being written; the line is added as a todo with it.
  const [pending, setPending] = useState<Pending | null>(null);
  const [picker, setPicker] = useState(false);
  const column = useRef<View>(null);
  const kindPop = usePop(type, 1.3);
  const todo = type === "todo";
  const text = blockText(theme, type);
  useEffect(() => {
    if (start !== undefined) setStart(undefined);
  }, [start]);

  function change(next: string) {
    if (isMultiLinePaste(draft, next)) return paste(next);
    // "[ ] " at the start turns the line into a todo, as in Markdown task lists.
    if (TODO_PREFIX.test(next)) {
      setType("todo");
      return setDraft(next.replace(TODO_PREFIX, ""));
    }
    setDraft(next);
  }
  const lineText = (body: string) => (todo ? body.trim() : blockPrefix(type) + body.trim());
  /** Stores `rows` in order: after `after` for an opened line, else at the end. */
  function put(rows: MemoItem[], due?: Pending | null) {
    void update((m) => {
      // "" names no line, so the add line appends.
      let prev = after === undefined ? "" : after;
      return rows.reduce((acc, row) => {
        const next = insertItem(acc, workspaceId, prev, row);
        prev = row.id;
        return due ? setDue(next, workspaceId, row.id, due.due, due.remind, due.remindBefore) : next;
      }, m);
    });
    if (rows.length) onAdded?.(rows[rows.length - 1].id);
  }
  /** Each pasted line becomes its own line; text already in the field joins the first. */
  function paste(all: string) {
    const lines = splitPaste(all);
    setDraft("");
    if (!lines.length) return;
    const [first] = lines;
    if (draft.trim() && first.kind === "note" && parseBlock(first.text).type === "bullet") {
      lines[0] = { ...first, kind: todo ? "todo" : "note", text: lineText(first.text) };
    }
    const at = Date.now();
    put(lines.flatMap((l) => newItem(l.text, newId(), l.kind, at, { done: l.done, indent: clampIndent(indent + l.indent) }) ?? []));
  }
  function add(body = draft) {
    if (!body.trim()) return;
    setDraft("");
    setPending(null);
    // Headings stand alone; lists, todos and quotes carry on to the next line.
    setType(nextType);
    put([newItem(lineText(body), newId(), todo ? "todo" : "note", Date.now(), { indent })!], todo ? pending : null);
  }
  /** An opened line keeps what was typed and goes away. */
  const close = (body: string) => (add(body), onClose?.());
  const flip = () => {
    setPending(null);
    setType((k) => (k === "todo" ? "bullet" : "todo"));
  };

  const line = useLineInput(theme, {
    value: draft,
    onChangeText: change,
    onSubmit: () => add(),
    onBlur: between ? close : undefined,
    onEscape: between ? () => close(draft) : undefined,
    selection: start === undefined ? undefined : { start, end: start },
    line: { todo, hasDue: todo && !!pending, remind: !!pending?.remind, insert: !!onInsert, remove: false },
    onPick(p, body) {
      if (typeof p === "object") {
        setType("todo");
        return setPending((d) => ({ due: p.due.toISOString(), remind: p.remind ?? d?.remind ?? false, remindBefore: p.remindBefore ?? d?.remindBefore }));
      }
      if (p === "dueMenu") return setPicker(true);
      if (p === "clearDue") return setPending(null);
      if (p === "remindOn" || p === "remindOff") return setPending((d) => d && { ...d, remind: p === "remindOn" });
      if (p === "insert") {
        const said = (body ?? draft).trim();
        setDraft("");
        return void (said && onInsert?.(said));
      }
      if (p === "done" || p === "undone" || p === "delete") return;
      if (p === "indent" || p === "outdent") return setIndentState((n) => clampIndent(n + (p === "indent" ? 1 : -1)));
      if (p !== "todo") setPending(null);
      setType(p);
    },
    onDone: () => (setType("todo"), true),
    onLineKey(key) {
      if (!onLineKey(key, draft)) return false;
      // Leaving an empty add line by Backspace drops the type and indent it was about to get.
      if (key === "back") {
        setType("bullet");
        setIndentState(0);
      }
      return true;
    },
    submitBehavior: "submit",
    minHeight: text.lineHeight,
  });
  const { style: growStyle, ...inputProps } = line.props;
  const focused = line.focused;
  const input = line.ref;
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (focusSignal !== undefined || refocus) input.current?.focus();
  }, [focusSignal, refocus]);

  return (
    <View
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      style={{ marginTop: between ? 0 : 2, paddingLeft: indent * INDENT_STEP, marginRight: inset }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 9,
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
          style={{ width: 15, height: text.lineHeight, alignItems: "center", justifyContent: "center" }}
        >
          <Animated.View style={{ transform: [{ scale: kindPop }] }}>
            {todo ? (
              <View style={{ width: 15, height: 15, borderRadius: 4, borderWidth: 1.5, borderColor: c.foregroundMuted, borderStyle: "dashed" }} />
            ) : (
              <Icon name={type === "bullet" ? "Plus" : choiceIcon(type)} size={14} color={c.foregroundMuted} />
            )}
          </Animated.View>
        </Squish>
        <View ref={column} style={{ flex: 1 }}>
          <TextInput
            ref={input}
            {...inputProps}
            placeholder={quiet && !focused && !hover ? "" : todo ? t("addTodo") : (placeholder ?? t("addNote"))}
            placeholderTextColor={c.foregroundMuted}
            accessibilityLabel={t("addLine")}
            style={[bare, { color: c.foreground, ...text }, growStyle]}
          />
          {todo && pending ? (
            <DueChip
              theme={theme}
              item={{ ...pending, done: false }}
              t={t}
              locale={locale}
              onEdit={() => setPicker((v) => !v)}
              onToggleRemind={() => setPending((d) => d && { ...d, remind: !d.remind })}
              onClear={() => setPending(null)}
            />
          ) : null}
          {picker ? (
            <DuePicker
              theme={theme}
              workspaceId={workspaceId}
              anchor={column}
              value={todo && pending ? pending : undefined}
              onSet={(v) => {
                setType("todo");
                setPending({ due: v.due.toISOString(), remind: v.remind, remindBefore: v.remindBefore });
                setPicker(false);
                input.current?.focus();
              }}
              onClear={
                todo && pending
                  ? () => {
                      setPending(null);
                      setPicker(false);
                      input.current?.focus();
                    }
                  : undefined
              }
              onClose={() => {
                setPicker(false);
                input.current?.focus();
              }}
            />
          ) : null}
        </View>
        {web && focused && !draft ? (
          <Text style={{ alignSelf: "center", color: c.foregroundMuted, fontSize: sm - 1, borderWidth: 1, borderColor: c.border, borderRadius: 4, paddingHorizontal: 4 }}>
            {t("slashHint")}
          </Text>
        ) : null}
      </View>
      {line.menu}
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
