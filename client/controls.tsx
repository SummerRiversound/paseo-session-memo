import type { PluginTheme } from "@getpaseo/plugin";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@getpaseo/plugin/client/ui";
import { Text, View } from "react-native";
import { Squish } from "./motion";

export const OPEN_ACTION = "open";

/** A button that asks once more before doing something it cannot undo. */
export function ConfirmButton({ theme, label, confirm, onConfirm }: { theme: PluginTheme; label: string; confirm: string; onConfirm(): void }) {
  const c = theme.colors;
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  return (
    <Squish
      accessibilityRole="button"
      accessibilityLabel={armed ? confirm : label}
      hitSlop={6}
      onPress={() => {
        if (timer.current) clearTimeout(timer.current);
        if (armed) {
          setArmed(false);
          return onConfirm();
        }
        setArmed(true);
        timer.current = setTimeout(() => setArmed(false), 3000);
      }}
      style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: armed ? c.statusDanger : "transparent" }}
    >
      <Text style={{ color: armed ? c.surface0 : c.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12, fontWeight: armed ? "600" : "400" }}>
        {armed ? confirm : label}
      </Text>
    </Squish>
  );
}

type ClearChoice = { label: string; danger?: boolean; onPress(): void };

/**
 * A muted trash icon; the first press turns it into red choices (e.g. clear done / clear all) and a
 * press on one of them clears. Left alone for 3 s it goes back to the icon. `onArmed` tells the row
 * around it, so neighbours can step aside while the wider choices show.
 */
export function ClearMenu({ theme, label, choices, onArmed }: { theme: PluginTheme; label: string; choices: ClearChoice[]; onArmed?(armed: boolean): void }) {
  const c = theme.colors;
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  useEffect(() => onArmed?.(armed), [armed]);
  // Unmounted while armed (the card folds or its lines are cleared): the neighbours come back.
  useEffect(() => () => onArmed?.(false), []);
  if (!armed) {
    return (
      <Squish
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={8}
        onPress={() => {
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 3000);
        }}
        style={{ padding: 2, borderRadius: 5 }}
      >
        <Icon name="Trash2" size={14} color={c.foregroundMuted} />
      </Squish>
    );
  }
  return (
    <View style={{ flexDirection: "row", flexShrink: 1, gap: 4 }}>
      {choices.map((ch) => (
        <Squish
          key={ch.label}
          accessibilityRole="button"
          accessibilityLabel={ch.label}
          hitSlop={4}
          onPress={() => {
            if (timer.current) clearTimeout(timer.current);
            setArmed(false);
            ch.onPress();
          }}
          style={{
            paddingHorizontal: 8,
            paddingVertical: 2,
            borderRadius: 6,
            borderWidth: 1,
            borderColor: c.statusDanger,
            backgroundColor: ch.danger ? c.statusDanger : "transparent",
          }}
        >
          <Text style={{ color: ch.danger ? c.surface0 : c.statusDanger, fontSize: theme.fontSize?.sm ?? 12, fontWeight: "600" }}>{ch.label}</Text>
        </Squish>
      ))}
    </View>
  );
}
