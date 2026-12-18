import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { useEffect, useState } from "react";
import { Animated, Text, View } from "react-native";
import { dueState } from "../shared/due";
import type { MemoItem } from "../shared/memo-ops";
import type { T } from "./messages";
import { Squish, usePop } from "./motion";

/** The short "how early" label next to the bell; other values have none. */
const EARLY = { 10: "remindShort10m", 60: "remindShort1h", 1440: "remindShort1d" } as const;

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

/**
 * The due line under a todo: time (press to change), a bell that toggles the reminder with how early
 * it fires, and an X when `onClear` is set.
 */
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
  item: Pick<MemoItem, "due" | "remind" | "remindBefore" | "done">;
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
  const early = item.remind ? EARLY[item.remindBefore as keyof typeof EARLY] : undefined;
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
        style={{ flexDirection: "row", alignItems: "center", gap: 3 }}
      >
        <Animated.View style={{ transform: [{ scale: bell }] }}>
          <Icon name={item.remind ? "BellRing" : "BellOff"} size={11} color={item.remind ? c.statusWarning : c.foregroundMuted} />
        </Animated.View>
        {early ? <Text style={{ color: c.statusWarning, fontSize: sm - 1, fontVariant: ["tabular-nums"] }}>{t(early)}</Text> : null}
      </Squish>
      {onClear ? (
        <Squish accessibilityRole="button" accessibilityLabel={t("slashClearDue")} onPress={onClear} hitSlop={6}>
          <Icon name="X" size={11} color={c.foregroundMuted} />
        </Squish>
      ) : null}
    </View>
  );
}
