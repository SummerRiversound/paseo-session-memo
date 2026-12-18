import type { PluginTheme } from "@getpaseo/plugin";
import { useActionHandler, useActionScope } from "@getpaseo/plugin/client";
import { Icon, Shortcut } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, type TextInput, type TextInputProps, type TextStyle, View } from "react-native";
import { type BlockType, caretOnFirstLine, caretOnLastLine, type LineType } from "../shared/blocks";
import { atStart, atToken, removeToken, slashDue, slashToken } from "../shared/slash";
import { suggestions } from "../shared/when";
import { SUGGESTION } from "./due-picker";
import { dueLabel } from "./due-ui";
import { en } from "./locales";
import { useT } from "./messages";

const web = Platform.OS === "web";

/** Left padding per indent level. */
export const INDENT_STEP = 18;

/** What the line shortcuts and the line-type entries of the `/` menu do to the line being written. */
export type Choice = LineType | "indent" | "outdent";
/** A due time from the menus; `remind` and `remindBefore` keep the line's own when left out. */
export interface DueSet {
  due: Date;
  remind?: boolean;
  remindBefore?: number;
}
/** Everything the `/` and `@` menus can do: a Choice, a due time, opening the due picker, or one of the line actions. */
export type Pick = Choice | DueSet | "dueMenu" | "clearDue" | "remindOn" | "remindOff" | "done" | "undone" | "insert" | "delete";

/** Live only while a memo input (add line or row edit) has focus. */
export const LINE_SCOPE = "memo-line";

/** Registered in index.client.tsx; the focused memo input handles them. */
export const LINE_ACTIONS = [
  { action: "line.h1", title: "blockH1", combo: "Ctrl+Alt+1", choice: "h1" },
  { action: "line.h2", title: "blockH2", combo: "Ctrl+Alt+2", choice: "h2" },
  { action: "line.h3", title: "blockH3", combo: "Ctrl+Alt+3", choice: "h3" },
  { action: "line.todo", title: "blockTodo", combo: "Ctrl+Alt+4", choice: "todo" },
  { action: "line.note", title: "blockNote", combo: "Ctrl+Alt+5", choice: "bullet" },
  { action: "line.numbered", title: "blockNumbered", combo: "Ctrl+Alt+6", choice: "numbered" },
  { action: "line.quote", title: "blockQuote", combo: "Ctrl+Alt+7", choice: "quote" },
  { action: "line.done", title: "kbLineDone", combo: "Mod+Enter", choice: null },
] as const;

type Key = keyof typeof en;
interface Entry {
  id: string;
  /** "keepText": the `@` menu's "Keep as text", handled here. */
  pick: Pick | "keepText";
  icon: string;
  label: Key;
  /** English words that find it whatever the app language. */
  keys: string[];
  hint?: string;
  /** The line shortcut shown as its badge. */
  action?: string;
  /** Shown instead of `label`, already translated. */
  text?: string;
}

const LINE_ENTRIES: Entry[] = [
  { id: "bullet", pick: "bullet", icon: "Text", label: "blockNote", keys: ["note", "bullet", "text", "-"] },
  { id: "todo", pick: "todo", icon: "SquareCheck", label: "blockTodo", keys: ["todo", "task", "check", "[]"] },
  { id: "h1", pick: "h1", icon: "Heading1", label: "blockH1", keys: ["h1", "heading", "title", "#"] },
  { id: "h2", pick: "h2", icon: "Heading2", label: "blockH2", keys: ["h2", "heading", "##"] },
  { id: "h3", pick: "h3", icon: "Heading3", label: "blockH3", keys: ["h3", "heading", "###"] },
  { id: "numbered", pick: "numbered", icon: "ListOrdered", label: "blockNumbered", keys: ["numbered", "number", "num", "ol", "1."] },
  { id: "quote", pick: "quote", icon: "Quote", label: "blockQuote", keys: ["quote", "blockquote", ">"] },
  { id: "indent", pick: "indent", icon: "ListIndentIncrease", label: "indent", keys: ["indent", "tab"], hint: "Tab" },
  { id: "outdent", pick: "outdent", icon: "ListIndentDecrease", label: "outdent", keys: ["outdent", "dedent", "unindent"], hint: "⇧Tab" },
];
for (const e of LINE_ENTRIES) e.action = LINE_ACTIONS.find((a) => a.choice === e.id)?.action;

/** What the line being written is, for the `/` entries that depend on it. */
export interface LineState {
  todo: boolean;
  /** Set on a stored todo: offers Done or Not done. */
  done?: boolean;
  /** Has a due time, stored or about to be. */
  hasDue: boolean;
  remind: boolean;
  /** Offers "Put into the prompt". */
  insert: boolean;
  /** Offers "Delete line". */
  remove: boolean;
}

function entries(s: LineState): Entry[] {
  const out: Entry[] = [
    ...LINE_ENTRIES,
    { id: "dueMenu", pick: "dueMenu", icon: "CalendarClock", label: "slashDuePick", keys: ["due", "time", "date", "when", "deadline", "remind", "reminder"] },
  ];
  if (s.hasDue) {
    out.push({ id: "clearDue", pick: "clearDue", icon: "CalendarX", label: "slashClearDue", keys: ["clear", "due", "nodue"] });
    const remind = ["remind", "reminder", "bell", "notify", "alarm"];
    if (s.remind) out.push({ id: "remindOff", pick: "remindOff", icon: "BellOff", label: "slashRemindOff", keys: remind });
    else out.push({ id: "remindOn", pick: "remindOn", icon: "BellRing", label: "slashRemindOn", keys: remind });
  }
  if (s.todo && s.done !== undefined) {
    out.push(
      s.done
        ? { id: "undone", pick: "undone", icon: "Square", label: "slashUndone", keys: ["undone", "uncheck", "reopen", "open", "done"], action: "line.done" }
        : { id: "done", pick: "done", icon: "SquareCheckBig", label: "slashDone", keys: ["done", "check", "complete", "finish"], action: "line.done" },
    );
  }
  if (s.insert) out.push({ id: "insert", pick: "insert", icon: "CornerDownLeft", label: "insert", keys: ["insert", "prompt", "send", "composer"] });
  if (s.remove) out.push({ id: "delete", pick: "delete", icon: "Trash2", label: "slashDelete", keys: ["delete", "remove", "del", "trash"] });
  return out;
}

export const choiceIcon = (c: Choice) => LINE_ENTRIES.find((e) => e.id === c)!.icon;

/** Size and weight of a line's text by its type; `lh` is its line height. */
export function blockText(theme: PluginTheme, type: BlockType | "todo"): TextStyle & { fontSize: number; lineHeight: number } {
  const f = theme.fontSize;
  const base = f?.base ?? 14;
  if (type === "h1" || type === "h2") {
    const size = type === "h1" ? (f?.xl ?? 20) : (f?.lg ?? 17);
    return { fontSize: size, lineHeight: Math.round(size * 1.35), fontWeight: "600" };
  }
  if (type === "h3") return { fontSize: base, lineHeight: Math.round(base * 1.5), fontWeight: "600" };
  if (type === "quote") return { fontSize: base, lineHeight: Math.round(base * 1.5), color: theme.colors.foregroundMuted };
  return { fontSize: base, lineHeight: Math.round(base * 1.5) };
}

export type LineKey = "back" | "up" | "down";
type Selection = { start: number; end: number };

type KeyEvent = {
  key: string;
  shiftKey?: boolean;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
  isComposing?: boolean;
  keyCode?: number;
};

interface Options {
  value: string;
  onChangeText(text: string): void;
  /** Enter, with the caret's position in the value. */
  onSubmit(caret: number): void;
  /** `text`: the line with the `/query` taken out, when picked from the menu; the field already shows it. */
  onPick(pick: Pick, text?: string): void;
  /** Mod+Enter. Return false to leave the key to others. */
  onDone(): boolean;
  onEscape?(): void;
  onFocus?(): void;
  /** Focus left the field; `text` is the value without a `/query` whose menu was open. */
  onBlur?(text: string): void;
  /**
   * Backspace at the very start, ↑ on the first line, ↓ on the last: moving across lines.
   * Return false to leave the key to the field.
   */
  onLineKey?(key: LineKey): boolean;
  /** Where the caret goes as the field mounts; pass it briefly, then undefined. */
  selection?: Selection;
  /** What the line is, for the `/` entries that depend on it. */
  line: LineState;
  /** Native: whether Return keeps the keyboard up (add line) or ends editing (row). */
  submitBehavior: "submit" | "blurAndSubmit";
  minHeight: number;
}

/**
 * A memo line's multiline input: Enter submits and Shift+Enter breaks the line (web), Tab and
 * Shift+Tab indent (web), a `/` at the start or after a space opens the command menu, and the line
 * shortcuts apply to it while it has focus. Spread `props` on the TextInput with `ref`, and render
 * `menu` below it.
 */
export function useLineInput(theme: PluginTheme, o: Options) {
  const { t, locale } = useT();
  const ref = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  // The `/` whose menu Escape closed; it stays closed until that token is gone.
  const [dismissed, setDismissed] = useState<number | null>(null);
  // The same for an `@` due phrase: Escape or "Keep as text" leaves it as typed.
  const [atDismissed, setAtDismissed] = useState<number | null>(null);
  const [hi, setHi] = useState(0);
  const [height, setHeight] = useState(0);
  // The caret as last reported; null until the field reports one (an empty field has it at 0).
  const caret = useRef<Selection | null>(null);
  const [sel, setSelState] = useState<Selection | null>(null);
  // After a pick: the caret's distance from the end, so it stays put while the owner rewrites the line's start.
  const [tail, setTail] = useState<number>();
  // Set while a menu press moves focus off the field (web), so that blur ends nothing.
  const picking = useRef(false);
  const selection = tail !== undefined ? { start: Math.max(0, o.value.length - tail), end: Math.max(0, o.value.length - tail) } : o.selection;
  if (selection) caret.current = selection;
  useEffect(() => {
    if (tail !== undefined) setTail(undefined);
  }, [tail]);

  const cur = selection ?? sel;
  const pos = cur && cur.start !== cur.end ? null : Math.min(cur?.start ?? o.value.length, o.value.length);
  const slash = pos === null ? null : slashToken(o.value, pos);
  const now = new Date();
  const due = slash ? slashDue(slash.query, now, locale) : null;
  const q = slash?.query ?? "";
  const slashMatches: Entry[] =
    slash && slash.start !== dismissed
      ? [
          ...(due ? [{ id: "due:typed", pick: { due }, icon: "Clock", label: "slashDueAt" as Key, keys: [], text: t("slashDueAt", { time: dueLabel(due.toISOString(), now, t, locale) }) }] : []),
          ...entries(o.line).filter((e) => t(e.label).toLowerCase().includes(q) || e.keys.some((k) => k.startsWith(q))),
        ]
      : [];
  // One menu at a time: the `/` one, else an `@` due phrase, which is offered only when it names a time.
  const atTok = slashMatches.length || pos === null ? null : atToken(o.value, pos, now, locale, atDismissed);
  // Before the phrase names a time: suggestions whose words it starts, so `@` alone already shows
  // what it does; digits keep the menu while a time like `3시` is still being typed.
  const atNew = slashMatches.length || atTok || pos === null ? null : atStart(o.value, pos, atDismissed);
  const atWord = atNew?.phrase.trim().toLowerCase() ?? "";
  const atSuggest = atNew
    ? suggestions(now).filter(({ key }) => t(SUGGESTION[key][1]).toLowerCase().startsWith(atWord))
    : [];
  const atHint = !!atNew && (atSuggest.length > 0 || /^\d{1,2}$/.test(atWord));
  const token = slashMatches.length ? slash : atTok ?? (atHint ? { start: atNew!.start, end: pos! } : null);
  const matches: Entry[] = slashMatches.length
    ? slashMatches
    : atTok
      ? [
          ...[atTok.parsed.best!, ...atTok.parsed.alternatives.slice(0, 2)].map(
            (d, i): Entry => ({
              id: `at:${i}`,
              pick: { due: d, remind: true, remindBefore: 0 },
              icon: "AlarmClock",
              label: "atDue",
              keys: [],
              text: t("atDue", { time: dueLabel(d.toISOString(), now, t, locale) }),
            }),
          ),
          { id: "at:keep", pick: "keepText", icon: "Type", label: "atKeepText", keys: [] },
        ]
      : atHint
        ? [
            ...atSuggest.map(
              ({ key, at }): Entry => ({
                id: `at:${key}`,
                pick: { due: at, remind: true, remindBefore: 0 },
                icon: SUGGESTION[key][0],
                label: SUGGESTION[key][1],
                keys: [],
                hint: dueLabel(at.toISOString(), now, t, locale),
              }),
            ),
            { id: "at:keep", pick: "keepText", icon: "Type", label: "atKeepText", keys: [] },
          ]
        : [];
  const open = matches.length > 0;
  const current = matches[Math.min(hi, matches.length - 1)];
  useEffect(() => setHi(0), [o.value]);
  useEffect(() => {
    if (!slash) setDismissed(null);
  }, [slash?.start]);
  useEffect(() => {
    if (atDismissed !== null && o.value[atDismissed] !== "@") setAtDismissed(null);
  }, [o.value]);

  const scope = useActionScope(LINE_SCOPE, { active: focused });
  for (const a of LINE_ACTIONS) {
    // A fixed list, so the hooks run in the same order every render.
    useActionHandler(a.action, () => (a.choice ? o.onPick(a.choice) : o.onDone() ? undefined : { handled: false }), { scope });
  }

  function pick(e: Entry) {
    picking.current = true;
    setTimeout(() => {
      picking.current = false;
      // Insert, Delete and the due picker leave the line; everything else keeps writing it.
      if (e.pick !== "insert" && e.pick !== "delete" && e.pick !== "dueMenu") ref.current?.focus();
    }, 0);
    if (e.pick === "keepText") return setAtDismissed(token!.start);
    const r = token ? removeToken(o.value, token) : { text: o.value, caret: o.value.length };
    setTail(r.text.length - r.caret);
    o.onChangeText(r.text);
    o.onPick(e.pick, r.text);
  }
  /** The collapsed caret, or null when unknown in a non-empty field. Clamped: a value set from code reports no new caret. */
  const caretAt = () => (caret.current ? Math.min(caret.current.start, o.value.length) : o.value ? null : 0);

  const props: TextInputProps = {
    value: o.value,
    onChangeText: o.onChangeText,
    multiline: true,
    // Web submits from onKeyPress and leaves Shift+Enter to the textarea: react-native-web 0.22
    // would otherwise swallow every Enter, Shift or not.
    submitBehavior: web ? "newline" : o.submitBehavior,
    onSubmitEditing: web ? undefined : () => (open ? pick(current!) : o.onSubmit(caretAt() ?? o.value.length)),
    onFocus: () => (setFocused(true), o.onFocus?.()),
    onBlur: () => {
      caret.current = null;
      setFocused(false);
      if (picking.current) return;
      // Leaving while the `/` menu is open (a tap elsewhere) must not save the `/query` into the line;
      // an `@` phrase is the user's text and stays.
      o.onBlur?.(slashMatches.length && slash ? removeToken(o.value, slash).text : o.value);
    },
    onSelectionChange: (e) => {
      caret.current = e.nativeEvent.selection;
      setSelState(e.nativeEvent.selection);
    },
    selection,
    onContentSizeChange: (e) => setHeight(e.nativeEvent.contentSize.height),
    onKeyPress: (e) => {
      const k = e.nativeEvent as unknown as KeyEvent;
      const stop = () => e.preventDefault();
      if (open) {
        if (k.key === "ArrowDown" || k.key === "ArrowUp") {
          stop();
          const d = k.key === "ArrowDown" ? 1 : -1;
          return setHi((s) => (Math.min(s, matches.length - 1) + d + matches.length) % matches.length);
        }
        if ((k.key === "Enter" && !k.shiftKey && !k.isComposing) || k.key === "Tab") return stop(), pick(current!);
        if (k.key === "Escape") return stop(), (slashMatches.length ? setDismissed : setAtDismissed)(token!.start);
      }
      if (k.key === "Escape") return o.onEscape?.();
      // keyCode 229: an IME (Korean, Japanese…) is still composing.
      const plain = !k.shiftKey && !k.metaKey && !k.ctrlKey && !k.altKey && !k.isComposing && k.keyCode !== 229;
      const at = caretAt();
      const collapsed = !caret.current || caret.current.start === caret.current.end || !o.value;
      if (!open && plain && at !== null && collapsed && o.onLineKey) {
        const key =
          k.key === "Backspace" && at === 0
            ? "back"
            : k.key === "ArrowUp" && caretOnFirstLine(o.value, at)
              ? "up"
              : k.key === "ArrowDown" && caretOnLastLine(o.value, at)
                ? "down"
                : null;
        if (key && o.onLineKey(key)) return stop();
      }
      if (!web) return;
      if (k.key === "Tab") return stop(), o.onPick(k.shiftKey ? "outdent" : "indent");
      if (k.key === "Enter" && plain) return stop(), o.onSubmit(at ?? o.value.length);
    },
    // A cleared field shrinks back; the web textarea never reports a smaller size by itself.
    style: { height: Math.max(o.minHeight, o.value ? height : 0) },
  };

  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  const menu = open ? (
    <View
      accessibilityRole="menu"
      accessibilityLabel={slashMatches.length ? t("lineTypes") : t("due")}
      style={{ marginVertical: 4, padding: 4, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface1 }}
    >
      {atHint ? <Text style={{ color: c.foregroundMuted, fontSize: sm - 1, paddingHorizontal: 8, paddingTop: 4, paddingBottom: 2 }}>{t("atHint")}</Text> : null}
      {matches.map((e) => (
        <Pressable
          key={e.id}
          accessibilityRole="menuitem"
          accessibilityState={{ selected: e === current }}
          // Web picks on press-in, before the input's blur ends editing; react-native-web delays
          // press-in by 50 ms unless told not to (a web-only prop, so not in the types).
          onPressIn={web ? () => pick(e) : undefined}
          {...(web ? ({ delayPressIn: 0 } as object) : {})}
          onPress={web ? undefined : () => pick(e)}
          onHoverIn={() => setHi(matches.indexOf(e))}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 8,
            paddingVertical: 5,
            borderRadius: 6,
            backgroundColor: e === current ? c.surface2 : "transparent",
          }}
        >
          <Icon name={e.icon} size={14} color={c.foregroundMuted} />
          <Text numberOfLines={1} style={{ flex: 1, color: c.foreground, fontSize: sm }}>
            {e.text ?? t(e.label)}
          </Text>
          {e.action ? (
            <Shortcut action={e.action} />
          ) : web && e.hint ? (
            <Text style={{ color: c.foregroundMuted, fontSize: sm - 1 }}>{e.hint}</Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  ) : null;

  return { props, menu, focused, ref };
}
