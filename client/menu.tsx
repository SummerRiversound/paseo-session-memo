import type { PluginTheme } from "@getpaseo/plugin";
import { Icon } from "@getpaseo/plugin/client/ui";
import { type ReactNode, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Appear } from "./motion";

export interface Anchor {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where `target` sits inside `root`, for placing a menu under it. */
export function measureIn(target: View | null, root: View | null): Promise<Anchor | null> {
  return new Promise((resolve) => {
    if (!target || !root) return resolve(null);
    root.measureInWindow((rx, ry) => target.measureInWindow((x, y, w, h) => resolve({ x: x - rx, y: y - ry, w, h })));
  });
}

/**
 * A small menu drawn at the screen's root, under its anchor. A transparent layer behind it closes
 * it on any outside press; the screen closes it on Escape. Render it last in the root View.
 */
export function Menu({
  theme,
  anchor,
  rootWidth,
  width = 260,
  align = "left",
  label,
  onClose,
  children,
}: {
  theme: PluginTheme;
  anchor: Anchor;
  rootWidth: number;
  width?: number;
  align?: "left" | "right";
  label: string;
  onClose(): void;
  children: ReactNode;
}) {
  const c = theme.colors;
  const w = Math.min(width, rootWidth - 16);
  const wanted = align === "right" ? anchor.x + anchor.w - w : anchor.x;
  const left = Math.max(8, Math.min(wanted, rootWidth - w - 8));
  return (
    <>
      <Pressable accessibilityLabel={label} onPress={onClose} style={StyleSheet.absoluteFill} />
      <Appear style={{ position: "absolute", top: anchor.y + anchor.h + 6, left, width: w }}>
        <View
          accessibilityRole="menu"
          accessibilityLabel={label}
          style={{
            backgroundColor: c.surface2,
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 10,
            padding: 6,
            shadowColor: "#000",
            shadowOpacity: 0.3,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          {children}
        </View>
      </Appear>
    </>
  );
}

export function MenuHeader({ theme, label }: { theme: PluginTheme; label: string }) {
  return (
    <Text style={{ color: theme.colors.foregroundMuted, fontSize: (theme.fontSize?.sm ?? 12) - 1, paddingHorizontal: 8, paddingTop: 6, paddingBottom: 4 }}>
      {label}
    </Text>
  );
}

/** One row. `checked` draws a check for picks and switches; `trailing` is a count or a hint. */
export function MenuItem({
  theme,
  label,
  checked,
  trailing,
  icon,
  onPress,
}: {
  theme: PluginTheme;
  label: ReactNode;
  checked?: boolean;
  trailing?: ReactNode;
  icon?: string;
  onPress(): void;
}) {
  const c = theme.colors;
  const [hover, setHover] = useState(false);
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityState={checked === undefined ? undefined : { checked }}
      onPress={onPress}
      onHoverIn={() => setHover(true)}
      onHoverOut={() => setHover(false)}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 8,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: hover ? c.surface1 : "transparent",
      }}
    >
      {icon ? <Icon name={icon} size={13} color={c.foregroundMuted} /> : null}
      <Text numberOfLines={1} style={{ flex: 1, color: c.foreground, fontSize: theme.fontSize?.sm ?? 12 }}>
        {label}
      </Text>
      {trailing}
      {checked !== undefined ? <Icon name="Check" size={13} color={checked ? c.accent : "transparent"} /> : null}
    </Pressable>
  );
}
