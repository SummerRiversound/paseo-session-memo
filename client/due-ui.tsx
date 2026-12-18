import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Animated, Platform, Text, TextInput, View } from "react-native";
import { dueState, parseClock, type Quick, quickDue } from "../shared/due";
import type { MemoItem } from "../shared/memo-ops";
import type { T } from "./messages";
import { bare } from "./styles";
import { Squish, usePop } from "./motion";

/** Re-renders every `ms` so "passed" labels flip on time. */
export function useNow(ms: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function dueLabel(iso: string, now: Date, t: T, locale: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  const state = dueState(iso, now);
  if (state === "overdue") return t("dueOverdue", { time });
  if (state === "tomorrow") return t("dueTomorrowLabel", { time });
  if (state === "today") return time;
  return `${d.toLocaleDateString(locale, { month: "numeric", day: "numeric" })} ${time}`;
}

/** The due line under a todo: time (press to change), a bell that toggles the reminder, and an X when `onClear` is set. */
export function DueChip({
  theme,
  item,
  t,
  locale,
  onEdit,
  onToggleRemind,
  onClear,
}: {
  theme: PluginTheme;
  item: Pick<MemoItem, "due" | "remind" | "done">;
  t: T;
  locale: string;
  onEdit?(): void;
  onToggleRemind(): void;
  onClear?(): void;
}) {
  const c = theme.colors;
  const now = useNow(30_000);
  const bell = usePop(item.remind ?? false, 1.4);
  if (!item.due) return null;
  const state = item.done ? "later" : dueState(item.due, now);
  const color = state === "overdue" ? c.statusDanger : state === "today" ? c.statusWarning : c.foregroundMuted;
  const sm = (theme.fontSize?.sm ?? 12) - 1;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 1 }}>
      <Squish accessibilityRole="button" accessibilityLabel={t("due")} onPress={onEdit} disabled={!onEdit} hitSlop={6} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Icon name="Clock" size={11} color={color} />
        <Text style={{ color, fontSize: sm, fontVariant: ["tabular-nums"] }}>{dueLabel(item.due, now, t, locale)}</Text>
      </Squish>
      <Squish
        accessibilityRole="switch"
        accessibilityState={{ checked: !!item.remind }}
        accessibilityLabel={t("remind")}
        onPress={onToggleRemind}
        hitSlop={6}
      >
        <Animated.View style={{ transform: [{ scale: bell }] }}>
          <Icon name={item.remind ? "BellRing" : "BellOff"} size={11} color={item.remind ? c.statusWarning : c.foregroundMuted} />
        </Animated.View>
      </Squish>
      {onClear ? (
        <Squish accessibilityRole="button" accessibilityLabel={t("slashClearDue")} onPress={onClear} hitSlop={6}>
          <Icon name="X" size={11} color={c.foregroundMuted} />
        </Squish>
      ) : null}
    </View>
  );
}

const QUICK: [Quick, "dueIn30" | "dueIn1h" | "dueEvening" | "dueTomorrow"][] = [
  ["30m", "dueIn30"],
  ["1h", "dueIn1h"],
  ["evening", "dueEvening"],
  ["tomorrow", "dueTomorrow"],
];

/** Quick picks, a typed HH:MM and Clear. Picking closes it. */
export function DueEditor({
  theme,
  t,
  hasDue,
  onPick,
  onClear,
}: {
  theme: PluginTheme;
  t: T;
  hasDue: boolean;
  onPick(due: Date): void;
  onClear(): void;
}) {
  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  const [clock, setClock] = useState("");
  const [bad, setBad] = useState(false);
  const chip = { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: c.surface2 };
  function typed() {
    const d = parseClock(clock, new Date());
    if (!d) return setBad(true);
    onPick(d);
  }
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, paddingTop: 4, paddingBottom: 2 }}>
      {QUICK.map(([q, key]) => (
        <Squish key={q} accessibilityRole="button" onPress={() => onPick(quickDue(q, new Date()))} style={chip}>
          <Text style={{ color: c.foreground, fontSize: sm }}>{t(key)}</Text>
        </Squish>
      ))}
      <View style={[chip, { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: bad ? c.statusDanger : "transparent" }]}>
        <Icon name="Clock" size={11} color={c.foregroundMuted} />
        <TextInput
          value={clock}
          onChangeText={(v) => {
            setClock(v);
            setBad(false);
          }}
          onSubmitEditing={typed}
          placeholder={t("dueTime")}
          placeholderTextColor={c.foregroundMuted}
          accessibilityLabel={bad ? t("badTime") : t("due")}
          keyboardType={Platform.OS === "web" ? "default" : "numbers-and-punctuation"}
          maxLength={5}
          style={{ width: 46, color: c.foreground, fontSize: sm, ...bare }}
        />
      </View>
      {hasDue ? (
        <Squish accessibilityRole="button" onPress={onClear} style={[chip, { backgroundColor: "transparent" }]}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm }}>{t("clearDue")}</Text>
        </Squish>
      ) : null}
      {bad ? <Text style={{ color: c.statusDanger, fontSize: sm - 1 }}>{t("badTime")}</Text> : null}
    </View>
  );
}
