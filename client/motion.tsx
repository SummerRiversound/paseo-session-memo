import { useSettings } from "@getpaseo/plugin/client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  View,
  type ViewStyle,
} from "react-native";

import { prefSettings } from "../shared/memos";

// Small juice kit on React Native's Animated, so it runs on web, iOS and Android.
// Every effect scales with the Animation setting, and jumps to its end state when it is Off
// or the system's Reduce Motion is on.

const native = Platform.OS !== "web";
const FACTOR = { off: 0, subtle: 0.5, normal: 1, lively: 1.7 } as const;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => live && setReduced(v), () => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

/** How strongly to move: 0 means no motion at all. */
export function useMotion() {
  const reduced = useReducedMotion();
  const prefs = useSettings(prefSettings);
  const level = prefs.status === "ready" ? prefs.values.motion : "normal";
  const f = reduced ? 0 : FACTOR[level];
  return { f, still: f === 0, lively: level === "lively" };
}

/** A scale that springs 1 → peak → 1 each time `trigger` changes (not on first render). */
export function usePop(trigger: unknown, peak = 1.3) {
  const { f, still, lively } = useMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (still) return;
    scale.setValue(1 + (peak - 1) * f);
    Animated.spring(scale, { toValue: 1, friction: lively ? 3 : 4, tension: 220, useNativeDriver: native }).start();
  }, [trigger]);
  return scale;
}

/** Fades and slides its children in on mount; `delay` staggers lists. */
export function Appear({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { f, still, lively } = useMotion();
  const t = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return t.setValue(1);
    Animated.spring(t, { toValue: 1, delay, friction: lively ? 5 : 7, tension: 90, useNativeDriver: native }).start();
  }, [still]);
  return (
    <Animated.View
      style={[
        style,
        { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [8 * Math.max(f, 0.3), 0], extrapolate: "clamp" }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const SPARKS = 8;

/** A ring of sparks that bursts from its centre each time `fire` increases. Sits in a relative box. */
export function Burst({ fire, color, radius: base = 16 }: { fire: number; color: string; radius?: number }) {
  const { f, still: reduced, lively } = useMotion();
  const radius = base * f;
  const count = lively ? 12 : SPARKS;
  const t = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (fire === 0 || reduced) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: 480, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [fire]);
  if (fire === 0 || reduced) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: "50%", top: "50%", width: 0, height: 0 }}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const to = (k: number) => t.interpolate({ inputRange: [0, 1], outputRange: [0, radius * k] });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: -2,
              top: -2,
              width: 4,
              height: 4,
              borderRadius: 2,
              backgroundColor: color,
              opacity: t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.8, 0] }),
              transform: [
                { translateX: to(Math.cos(a)) },
                { translateY: to(Math.sin(a)) },
                { scale: t.interpolate({ inputRange: [0, 1], outputRange: [1.2, 0.4] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

/** Pressable that sinks a little while held and springs back. */
export function Squish({ children, style, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { f, still } = useMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    !still && Animated.spring(scale, { toValue: v, friction: 5, tension: 300, useNativeDriver: native }).start();
  return (
    <Pressable {...rest} onPressIn={() => to(1 - 0.06 * f)} onPressOut={() => to(1)}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** 0 → 1 over `ms`, restarting when `trigger` changes; 1 at once under Reduce Motion. */
export function useSweep(trigger: unknown, ms = 240) {
  const { still: reduced } = useMotion();
  const t = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reduced) return t.setValue(1);
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: ms, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  }, [trigger]);
  return t;
}

/** Animated value that eases toward `to` whenever it changes (progress bars, rotations). */
export function useEased(to: number, ms = 260) {
  const { still: reduced } = useMotion();
  const v = useRef(new Animated.Value(to)).current;
  useEffect(() => {
    if (reduced) return v.setValue(to);
    Animated.timing(v, { toValue: to, duration: ms, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [to, reduced]);
  return v;
}

/** Runs `done` after a short exit animation (or at once under Reduce Motion). */
export function useExit() {
  const { still: reduced } = useMotion();
  const t = useRef(new Animated.Value(1)).current;
  const leave = (done: () => void) => {
    if (reduced) return done();
    Animated.timing(t, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: native }).start(done);
  };
  const style = {
    opacity: t,
    transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }],
  };
  return { leave, style };
}
