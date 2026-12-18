import type { PluginTheme } from "@getpaseo/plugin";
import { useRpc } from "@getpaseo/plugin/client";
import { Icon } from "@getpaseo/plugin/client/ui";
import { type RefObject, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import type { MemoItem } from "../shared/memo-ops";
import { parseWhenAI } from "../shared/rpc";
import { parseWhen, type Suggestion, suggestions } from "../shared/when";
import { useNow } from "./due-ui";
import { useT } from "./messages";
import { useMotion } from "./motion";
import { place, type Rect, type Side } from "./place";
import { bare } from "./styles";

const web = Platform.OS === "web";

/** What the picker sets: the due time, whether to remind, and how many minutes before. */
export interface DueChoice {
  due: Date;
  remind: boolean;
  remindBefore: number;
}

const BEFORE = [
  [0, "remindAtTime"],
  [10, "remind10m"],
  [60, "remind1h"],
  [1440, "remind1d"],
] as const;

export const SUGGESTION: Record<Suggestion, [icon: string, label: "dueIn1h" | "dueEvening" | "dueTomorrow" | "dueNextMonday"]> = {
  in1h: ["Clock3", "dueIn1h"],
  evening: ["Moon", "dueEvening"],
  tomorrow: ["Sunrise", "dueTomorrow"],
  nextMonday: ["CalendarDays", "dueNextMonday"],
};

interface Option {
  id: string;
  icon: string;
  label: string;
  right?: string;
  at?: Date;
  /** Read by AI: marked so. */
  ai?: boolean;
  /** Muted label (Clear due). */
  quiet?: boolean;
  /** Instead of setting a time (the calendar and clear rows). */
  run?(): void;
}

type KeyEvent = { key: string; isComposing?: boolean; keyCode?: number };

/** `color` at `alpha`, for #rgb and #rrggbb; other colour forms come back as they are. */
function tint(color: string, alpha: number) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return color;
  const full = hex.length === 3 ? [...hex].map((h) => h + h).join("") : hex;
  return `#${full}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")}`;
}

/** "in 29 hours", "3 days ago"; empty where Intl.RelativeTimeFormat is missing (older Hermes). */
function relative(d: Date, now: Date, locale: string) {
  if (typeof Intl.RelativeTimeFormat !== "function") return "";
  const f = new Intl.RelativeTimeFormat(locale, { numeric: "always" });
  const mins = Math.round((d.getTime() - now.getTime()) / 60_000);
  const a = Math.abs(mins);
  return a < 60 ? f.format(mins, "minute") : a < 48 * 60 ? f.format(Math.round(mins / 60), "hour") : f.format(Math.round(mins / 1440), "day");
}

const WIDTH = 264;
const shadow = web
  ? { boxShadow: "0 12px 32px rgba(0,0,0,.5), 0 2px 6px rgba(0,0,0,.35)" }
  : { shadowColor: "black", shadowOpacity: 0.45, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 12 };

/**
 * Pick the due time of a line: words typed in any app language, suggestions, a month calendar, and the reminder.
 * Floats over the chat next to `anchor` (below it when there is room, else above); pressing outside or Esc closes it.
 */
export function DuePicker({
  theme,
  workspaceId,
  anchor,
  value,
  onSet,
  onClear,
  onClose,
}: {
  theme: PluginTheme;
  /** Where an "Ask AI" agent runs. */
  workspaceId: string;
  /** The line the picker belongs to: it opens beside it without covering it, aligned to its left edge. */
  anchor: RefObject<View | null>;
  /** The line's current due and reminder, when it has one. */
  value?: Pick<MemoItem, "due" | "remind" | "remindBefore">;
  onSet(choice: DueChoice): void;
  /** Shown as "Clear due" when set. */
  onClear?(): void;
  onClose(): void;
}) {
  const c = theme.colors;
  const { t, locale } = useT();
  const now = useNow(30_000);
  const sm = theme.fontSize?.sm ?? 12;
  const [text, setText] = useState("");
  const [hi, setHi] = useState(0);
  const [cal, setCal] = useState(false);
  const [beforeOpen, setBeforeOpen] = useState(false);
  const imeEscape = useRef(false);
  const input = useRef<TextInput>(null);
  // react-native-web's Modal moves focus to its own frame after mounting, past autoFocus: take it back.
  useEffect(() => {
    const id = setTimeout(() => input.current?.focus(), 0);
    return () => clearTimeout(id);
  }, []);
  const current = value?.due ? new Date(value.due) : null;
  // A new due reminds by default; an existing one keeps its setting.
  const [remind, setRemind] = useState(current ? !!value?.remind : true);
  const [before, setBefore] = useState(value?.remindBefore ?? 0);

  // Placement: the anchor's rect in the window and the panel's height; hidden until both are known.
  const win = useWindowDimensions();
  const [rect, setRect] = useState<Rect | null>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    anchor.current?.measureInWindow((x, y, width, h) => setRect({ x, y, width, height: h }));
  }, [anchor, win.width, win.height]);
  const width = Math.min(WIDTH, win.width - 16);
  // The first side sticks while it fits, so typing (a shorter list) does not flip the panel across the line.
  const side = useRef<Side | undefined>(undefined);
  const pos = rect && height ? place(rect, { width, height }, win, side.current) : null;
  if (pos) side.current = pos.side;

  // Entrance: a short fade and 4px rise, none under Reduce Motion or Animation Off.
  const { still } = useMotion();
  const enter = useRef(new Animated.Value(still ? 1 : 0)).current;
  const shown = !!pos;
  useEffect(() => {
    if (!shown) return;
    if (still) return enter.setValue(1);
    Animated.timing(enter, { toValue: 1, duration: 140, easing: Easing.out(Easing.quad), useNativeDriver: !web }).start();
  }, [shown, still]);

  const time = (d: Date) => d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const md = (d: Date) => d.toLocaleDateString(locale, { month: "short", day: "numeric" });
  const sameDay = (d: Date) => d.toDateString() === now.toDateString();
  // Same day: the time; within the week: short weekday and time; later: short date and time.
  const short = (d: Date) =>
    sameDay(d)
      ? time(d)
      : `${d.getTime() - now.getTime() < 6 * 86_400_000 ? d.toLocaleDateString(locale, { weekday: "short" }) : md(d)} ${time(d)}`;
  const full = (d: Date) => `${d.toLocaleDateString(locale, { weekday: "short", month: "short", day: "numeric" })} ${time(d)}`;
  const parsed = text.trim() ? parseWhen(text, now, locale) : null;

  // Words the rules miss can be read by a background agent: only on request, one at a time, and
  // each text once while the picker is open. Closing the picker drops a pending answer.
  const askRpc = useRpc(parseWhenAI);
  const answers = useRef(new Map<string, Date | null>());
  const [asking, setAsking] = useState<string | null>(null);
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);
  const key = text.trim();
  const canAsk = !!parsed && !parsed.best && key.replace(/\s/g, "").length >= 3;
  const answered = canAsk && answers.current.has(key);
  const aiAt = answered ? answers.current.get(key)! : null;
  async function ask() {
    if (asking || answered) return;
    setAsking(key);
    let at: Date | null = null;
    try {
      const r = await askRpc({ text: key, now: new Date().toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, locale, workspaceId });
      at = r.iso ? new Date(r.iso) : null;
    } catch {
      at = null;
    }
    answers.current.set(key, at);
    if (alive.current) setAsking(null);
  }
  const best = parsed?.best ?? aiAt;
  const thinking = !!parsed && asking === key;

  const set = (due: Date) => onSet({ due, remind, remindBefore: remind ? before : 0 });
  const options: Option[] = parsed
    ? canAsk && !answered
      ? asking
        ? []
        : [{ id: "ai", icon: "Sparkles", label: t("askAi"), run: () => void ask() }]
      : (best ? [best, ...(parsed.alternatives ?? [])] : []).map((d, i) => ({
          id: String(d.getTime()),
          icon: i === 0 ? "CornerDownLeft" : "Clock",
          label: full(d),
          right: relative(d, now, locale),
          at: d,
          ai: !!aiAt,
        }))
    : [
        ...(current ? [{ id: "current", icon: "Check", label: `${md(current)} ${time(current)}`, right: relative(current, now, locale), at: current }] : []),
        ...suggestions(now).map(({ key, at }) => ({ id: key, icon: SUGGESTION[key][0], label: t(SUGGESTION[key][1]), right: short(at), at })),
        { id: "calendar", icon: "Calendar", label: t("dueCalendar"), run: () => setCal((v) => !v) },
        ...(onClear ? [{ id: "clear", icon: "X", label: t("slashClearDue"), quiet: true, run: onClear }] : []),
      ];
  const hiAt = Math.min(hi, Math.max(0, options.length - 1));
  const choose = (o: Option | undefined) => (o?.at ? set(o.at) : o?.run?.());

  const runs: [string, boolean][] = [];
  if (parsed) {
    let i = 0;
    for (const [s, e] of parsed.spans) {
      if (s > i) runs.push([text.slice(i, s), false]);
      runs.push([text.slice(s, e), true]);
      i = e;
    }
    if (i < text.length) runs.push([text.slice(i), false]);
  }
  const lineHeight = Math.round((sm + 1) * 1.45);
  const field = { fontSize: sm + 1, lineHeight, height: lineHeight, color: c.foreground };
  const divider = { borderTopWidth: 1, borderTopColor: c.border };
  const row = { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 28, paddingHorizontal: 8, borderRadius: 6 } as const;
  const beforeLabel = t(BEFORE.find(([m]) => m === before)?.[1] ?? "remindAtTime");

  return (
    // On web the Modal also closes on its own Escape (key up), which knows nothing of an IME.
    <Modal transparent visible onRequestClose={() => (imeEscape.current ? (imeEscape.current = false) : onClose())}>
      <Pressable accessibilityLabel={t("pickerClose")} onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View
        onLayout={(e) => setHeight(Math.round(e.nativeEvent.layout.height))}
        style={[
          {
            position: "absolute",
            left: pos?.left ?? 0,
            top: pos?.top ?? 0,
            width,
            backgroundColor: c.surface1,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 10,
            overflow: "hidden",
            opacity: pos ? enter : 0,
            transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [4, 0] }) }],
          },
          shadow,
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, minHeight: 36 }}>
          <Icon name="AlarmClock" size={13} color={c.foregroundMuted} />
          <View style={{ flex: 1, justifyContent: "center" }}>
            {/* Recognised words are tinted by a copy of the text behind the field: a TextInput cannot style parts of its value. */}
            {runs.some(([, hit]) => hit) ? (
              <Text pointerEvents="none" numberOfLines={1} style={{ position: "absolute", left: 0, right: 0, ...field, color: "transparent" }}>
                {runs.map(([s, hit], i) => (
                  <Text key={i} style={hit ? { backgroundColor: tint(c.accent, 0.22), borderRadius: 4 } : undefined}>
                    {s}
                  </Text>
                ))}
              </Text>
            ) : null}
            <TextInput
              value={text}
              onChangeText={(v) => {
                setText(v);
                setHi(0);
              }}
              ref={input}
              autoFocus
              spellCheck={false}
              autoCorrect={false}
              placeholder={t("whenPlaceholder")}
              placeholderTextColor={c.foregroundMuted}
              accessibilityLabel={t("due")}
              submitBehavior="submit"
              onSubmitEditing={() => choose(options[hiAt])}
              onKeyPress={(e) => {
                const k = e.nativeEvent as unknown as KeyEvent;
                // keyCode 229: an IME (Korean, Japanese…) is still composing; its Escape only cancels the syllable.
                if (k.isComposing || k.keyCode === 229) return void (k.key === "Escape" && (imeEscape.current = true));
                if (k.key === "ArrowDown" || k.key === "ArrowUp") {
                  e.preventDefault();
                  const n = options.length || 1;
                  return setHi((hiAt + (k.key === "ArrowDown" ? 1 : -1) + n) % n);
                }
                if (k.key === "Escape") return e.preventDefault(), onClose();
              }}
              style={[bare, field]}
            />
          </View>
          {thinking ? (
            <ActivityIndicator size="small" color={c.foregroundMuted} />
          ) : parsed && best ? (
            <Text numberOfLines={1} style={{ flexShrink: 1, maxWidth: "55%", color: c.foregroundMuted, fontSize: sm - 1, fontVariant: ["tabular-nums"] }}>
              {full(best)}
            </Text>
          ) : null}
        </View>

        {parsed && !best && !thinking ? (
          <Text numberOfLines={1} style={[divider, { color: c.foregroundMuted, fontSize: sm, lineHeight: 27, paddingHorizontal: 12 }]}>
            {answered ? t("aiFailed") : t("whenNone")}
          </Text>
        ) : null}

        {options.length ? (
          <View accessibilityRole="menu" style={[divider, { padding: 4 }]}>
            {options.map((o, i) => (
              <Pressable
                key={o.id}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: i === hiAt }}
                onPress={() => choose(o)}
                onHoverIn={() => setHi(i)}
                style={[row, { backgroundColor: i === hiAt ? c.surface2 : "transparent" }]}
              >
                <Icon name={o.icon} size={13} color={c.foregroundMuted} />
                <Text numberOfLines={1} style={{ flexShrink: 1, color: o.quiet ? c.foregroundMuted : c.foreground, fontSize: sm + 1 }}>
                  {o.label}
                </Text>
                {o.ai ? <AiBadge theme={theme} /> : null}
                <View style={{ flex: 1 }} />
                {o.right ? (
                  <Text numberOfLines={1} style={{ flexShrink: 0, color: c.foregroundMuted, fontSize: sm, fontVariant: ["tabular-nums"] }}>
                    {o.right}
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        ) : null}

        {cal && !parsed ? (
          <Month
            theme={theme}
            now={now}
            selected={current}
            onPick={(day) => {
              // The day at the current due's clock, else 9:00; today's past hours become an hour from now.
              const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), current?.getHours() ?? 9, current?.getMinutes() ?? 0);
              set(at.getTime() > now.getTime() ? at : new Date(Math.floor(now.getTime() / 60_000) * 60_000 + 3_600_000));
            }}
          />
        ) : null}

        <View style={[divider, { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 10, minHeight: 34 }]}>
          <Switch
            value={remind}
            onValueChange={setRemind}
            accessibilityLabel={t("remind")}
            trackColor={{ false: c.border, true: c.statusWarning }}
            thumbColor={c.surface0}
            {...(web ? ({ activeThumbColor: c.surface0 } as object) : {})}
          />
          <Text numberOfLines={1} style={{ flexShrink: 1, color: c.foreground, fontSize: sm }}>
            {t("remind")}
          </Text>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            aria-expanded={beforeOpen}
            onPress={() => setBeforeOpen((v) => !v)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 4,
              height: 22,
              paddingHorizontal: 7,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: c.border,
              opacity: remind ? 1 : 0.5,
            }}
          >
            <Text numberOfLines={1} style={{ color: c.foreground, fontSize: sm - 0.5 }}>
              {beforeLabel}
            </Text>
            <Icon name={beforeOpen ? "ChevronUp" : "ChevronDown"} size={12} color={c.foregroundMuted} />
          </Pressable>
        </View>
        {beforeOpen ? (
          <View accessibilityRole="menu" style={{ paddingHorizontal: 4, paddingBottom: 4 }}>
            {BEFORE.map(([mins, k]) => (
              <Pressable
                key={mins}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: before === mins }}
                onPress={() => (setBefore(mins), setRemind(true), setBeforeOpen(false))}
                style={({ pressed }) => [row, { backgroundColor: pressed ? c.surface2 : "transparent" }]}
              >
                <View style={{ width: 13 }}>{before === mins ? <Icon name="Check" size={13} color={c.foreground} /> : null}</View>
                <Text numberOfLines={1} style={{ color: c.foreground, fontSize: sm + 1 }}>
                  {t(k)}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </Animated.View>
    </Modal>
  );
}

const AiBadge = ({ theme }: { theme: PluginTheme }) => (
  <Text
    style={{
      alignSelf: "center",
      color: theme.colors.accent,
      fontSize: (theme.fontSize?.sm ?? 12) - 2,
      fontWeight: "600",
      borderWidth: 1,
      borderColor: theme.colors.accent,
      borderRadius: 4,
      paddingHorizontal: 4,
    }}
  >
    AI
  </Text>
);

/** A compact month: past days are muted, today is outlined, the line's due day is filled. */
function Month({ theme, now, selected, onPick }: { theme: PluginTheme; now: Date; selected: Date | null; onPick(day: Date): void }) {
  const c = theme.colors;
  const { t, locale } = useT();
  const sm = theme.fontSize?.sm ?? 12;
  const [month, setMonth] = useState(() => new Date((selected ?? now).getFullYear(), (selected ?? now).getMonth(), 1));
  // Weeks start on Monday where the calendars do, else Sunday.
  const first = /^(de|fr|es|pt)/.test(locale) ? 1 : 0;
  const lead = (month.getDay() - first + 7) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const same = (a: Date | null, b: Date) => !!a && a.toDateString() === b.toDateString();
  const step = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const cell = { width: 26, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 6 } as const;
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 10, paddingVertical: 6, alignItems: "center" }}>
      <View style={{ flexDirection: "row", alignItems: "center", width: 7 * 28 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t("prevMonth")} onPress={() => step(-1)} style={cell}>
          <Icon name="ChevronLeft" size={13} color={c.foregroundMuted} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: "center", color: c.foreground, fontSize: sm }}>
          {month.toLocaleDateString(locale, { year: "numeric", month: "long" })}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t("nextMonth")} onPress={() => step(1)} style={cell}>
          <Icon name="ChevronRight" size={13} color={c.foregroundMuted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", width: 7 * 28, gap: 2 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <View key={`w${i}`} style={[cell, { height: 18 }]}>
            <Text style={{ color: c.foregroundMuted, fontSize: sm - 2 }}>
              {new Date(2026, 0, 4 + first + i).toLocaleDateString(locale, { weekday: "narrow" })}
            </Text>
          </View>
        ))}
        {cells.map((n, i) => {
          if (n === null) return <View key={`b${i}`} style={cell} />;
          const day = new Date(month.getFullYear(), month.getMonth(), n);
          const past = day < today;
          const pick = same(selected, day);
          const isToday = same(now, day);
          return (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={day.toLocaleDateString(locale, { month: "long", day: "numeric" })}
              disabled={past}
              onPress={() => onPick(day)}
              style={[cell, pick ? { backgroundColor: c.statusWarning } : isToday ? { borderWidth: 1, borderColor: c.statusWarning } : null]}
            >
              <Text style={{ color: pick ? c.surface0 : past ? c.border : isToday ? c.statusWarning : c.foreground, fontSize: sm - 0.5, fontWeight: pick ? "600" : "400" }}>{n}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
