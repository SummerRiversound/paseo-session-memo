import type { PluginTheme } from "@getpaseo/plugin";
import { useActionHandler, useActionScope } from "@getpaseo/plugin/client";
import { Icon, Shortcut } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, type TextInputProps, type TextStyle, View } from "react-native";
import { type BlockType, caretOnFirstLine, caretOnLastLine, type LineType } from "../shared/blocks";
import { en } from "./locales";
import { useT } from "./messages";

const web = Platform.OS === "web";

/** Left padding per indent level. */
export const INDENT_STEP = 18;

/** What the `/` menu and the line shortcuts can do to the line being written. */
export type Choice = LineType | "indent" | "outdent";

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
  id: Choice;
  icon: string;
  label: Key;
  /** English words that find it whatever the app language. */
  keys: string[];
  hint?: string;
}

export const SLASH: Entry[] = [
  { id: "bullet", icon: "Text", label: "blockNote", keys: ["note", "bullet", "text", "-"] },
  { id: "todo", icon: "SquareCheck", label: "blockTodo", keys: ["todo", "task", "check", "[]"] },
  { id: "h1", icon: "Heading1", label: "blockH1", keys: ["h1", "heading", "title", "#"] },
  { id: "h2", icon: "Heading2", label: "blockH2", keys: ["h2", "heading", "##"] },
  { id: "h3", icon: "Heading3", label: "blockH3", keys: ["h3", "heading", "###"] },
  { id: "numbered", icon: "ListOrdered", label: "blockNumbered", keys: ["numbered", "number", "num", "ol", "1."] },
  { id: "quote", icon: "Quote", label: "blockQuote", keys: ["quote", "blockquote", ">"] },
  { id: "indent", icon: "ListIndentIncrease", label: "indent", keys: ["indent", "tab"], hint: "Tab" },
  { id: "outdent", icon: "ListIndentDecrease", label: "outdent", keys: ["outdent", "dedent", "unindent"], hint: "⇧Tab" },
];

export const choiceIcon = (c: Choice) => SLASH.find((e) => e.id === c)!.icon;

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
  onSubmit(): void;
  /** `fromMenu`: the value is the `/query` and should be dropped. */
  onPick(choice: Choice, fromMenu: boolean): void;
  /** Mod+Enter. Return false to leave the key to others. */
  onDone(): boolean;
  onEscape?(): void;
  onFocus?(): void;
  onBlur?(): void;
  /**
   * Backspace at the very start, ↑ on the first line, ↓ on the last: moving across lines.
   * Return false to leave the key to the field.
   */
  onLineKey?(key: LineKey): boolean;
  /** Where the caret goes as the field mounts; pass it briefly, then undefined. */
  selection?: Selection;
  /** Native: whether Return keeps the keyboard up (add line) or ends editing (row). */
  submitBehavior: "submit" | "blurAndSubmit";
  minHeight: number;
}

/**
 * A memo line's multiline input: Enter submits and Shift+Enter breaks the line (web), Tab and
 * Shift+Tab indent (web), a leading `/` opens the line-type menu, and the line shortcuts apply
 * to it while it has focus. Spread `props` on the TextInput and render `menu` below it.
 */
export function useLineInput(theme: PluginTheme, o: Options) {
  const { t } = useT();
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [sel, setSel] = useState(0);
  const [height, setHeight] = useState(0);
  // The caret as last reported; null until the field reports one (an empty field has it at 0).
  const caret = useRef<Selection | null>(null);
  if (o.selection) caret.current = o.selection;

  const slash = o.value.startsWith("/");
  const q = o.value.slice(1).toLowerCase();
  const matches = slash && !dismissed ? SLASH.filter((e) => t(e.label).toLowerCase().includes(q) || e.keys.some((k) => k.startsWith(q))) : [];
  const open = matches.length > 0;
  const current = matches[Math.min(sel, matches.length - 1)];
  useEffect(() => {
    setSel(0);
    if (!slash) setDismissed(false);
  }, [o.value]);

  const scope = useActionScope(LINE_SCOPE, { active: focused });
  for (const a of LINE_ACTIONS) {
    // A fixed list, so the hooks run in the same order every render.
    useActionHandler(a.action, () => (a.choice ? o.onPick(a.choice, false) : o.onDone() ? undefined : { handled: false }), { scope });
  }

  const pick = (c: Choice) => o.onPick(c, true);

  const props: TextInputProps = {
    value: o.value,
    onChangeText: o.onChangeText,
    multiline: true,
    // Web submits from onKeyPress and leaves Shift+Enter to the textarea: react-native-web 0.22
    // would otherwise swallow every Enter, Shift or not.
    submitBehavior: web ? "newline" : o.submitBehavior,
    onSubmitEditing: web ? undefined : () => (open ? pick(current!.id) : o.onSubmit()),
    onFocus: () => (setFocused(true), o.onFocus?.()),
    // Leaving while the menu is open (a tap elsewhere) must not save the `/query` as the line.
    onBlur: () => ((caret.current = null), setFocused(false), open ? o.onEscape?.() : o.onBlur?.()),
    onSelectionChange: (e) => void (caret.current = e.nativeEvent.selection),
    selection: o.selection,
    onContentSizeChange: (e) => setHeight(e.nativeEvent.contentSize.height),
    onKeyPress: (e) => {
      const k = e.nativeEvent as unknown as KeyEvent;
      const stop = () => e.preventDefault();
      if (open) {
        if (k.key === "ArrowDown" || k.key === "ArrowUp") {
          stop();
          const d = k.key === "ArrowDown" ? 1 : -1;
          return setSel((s) => (Math.min(s, matches.length - 1) + d + matches.length) % matches.length);
        }
        if ((k.key === "Enter" && !k.shiftKey && !k.isComposing) || k.key === "Tab") return stop(), pick(current!.id);
        if (k.key === "Escape") return stop(), setDismissed(true);
      }
      if (k.key === "Escape") return o.onEscape?.();
      // keyCode 229: an IME (Korean, Japanese…) is still composing.
      const plain = !k.shiftKey && !k.metaKey && !k.ctrlKey && !k.altKey && !k.isComposing && k.keyCode !== 229;
      // Clamped: a value set from code (cleared after a pick) reports no new caret.
      const at = caret.current ? Math.min(caret.current.start, o.value.length) : o.value ? null : 0;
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
      if (k.key === "Tab") return stop(), o.onPick(k.shiftKey ? "outdent" : "indent", false);
      if (k.key === "Enter" && !k.shiftKey && !k.metaKey && !k.ctrlKey && !k.altKey && !k.isComposing && k.keyCode !== 229) {
        return stop(), o.onSubmit();
      }
    },
    // A cleared field shrinks back; the web textarea never reports a smaller size by itself.
    style: { height: Math.max(o.minHeight, o.value ? height : 0) },
  };

  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  const menu = open ? (
    <View
      accessibilityRole="menu"
      accessibilityLabel={t("lineTypes")}
      style={{ marginVertical: 4, padding: 4, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface1 }}
    >
      {matches.map((e) => (
        <Pressable
          key={e.id}
          accessibilityRole="menuitem"
          accessibilityState={{ selected: e === current }}
          // Web picks on press-in, before the input's blur ends editing; react-native-web delays
          // press-in by 50 ms unless told not to (a web-only prop, so not in the types).
          onPressIn={web ? () => pick(e.id) : undefined}
          {...(web ? ({ delayPressIn: 0 } as object) : {})}
          onPress={web ? undefined : () => pick(e.id)}
          onHoverIn={() => setSel(matches.indexOf(e))}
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
            {t(e.label)}
          </Text>
          {LINE_ACTIONS.some((a) => a.choice === e.id) ? (
            <Shortcut action={LINE_ACTIONS.find((a) => a.choice === e.id)!.action} />
          ) : web && e.hint ? (
            <Text style={{ color: c.foregroundMuted, fontSize: sm - 1 }}>{e.hint}</Text>
          ) : null}
        </Pressable>
      ))}
    </View>
  ) : null;

  return { props, menu, focused };
}
