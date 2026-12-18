import type { PluginTheme } from "@getpaseo/plugin";
import { useEffect, useRef, useState } from "react";
import { Text } from "react-native";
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
