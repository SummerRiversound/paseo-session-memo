import type { PluginTheme } from "@getpaseo/plugin";
import { type PluginComposerPillPopoverProps, useActionHandler, useComposers, useWorkspace } from "@getpaseo/plugin/client";
import { Icon, Loading, ScrollView, Shortcut } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { clearDone, progress, removeWorkspace } from "../shared/memo-ops";
import { MemoList, Progress } from "./memo-list";
import { useT } from "./messages";
import { Squish } from "./motion";
import { useMemos } from "./use-memos";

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

// Opens above the composer at full popover size even when empty, so writing starts with room.
export function MemoPopover({ theme, layout, workspaceId, agentId, close, openScreen }: PluginComposerPillPopoverProps) {
  const { t } = useT();
  const { status, error, memos, update } = useMemos();
  const name = useWorkspace(workspaceId, (w) => w.title ?? w.name);
  const [composer] = useComposers({ agentId: agentId ?? "" });
  // The same shortcut that opened it closes it.
  useActionHandler(OPEN_ACTION, () => close());
  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  const frame = { flex: 1, minHeight: layout.compact ? 320 : 440 } as const;
  if (status === "loading") return <View style={frame}><Loading /></View>;
  if (!memos) return <Text style={{ color: c.statusDanger, padding: 20 }}>{t("loadFailed", { error: error ?? "" })}</Text>;
  const items = memos[workspaceId] ?? [];
  const { done } = progress(items);
  const insert =
    composer
      ? (text: string) => {
          composer.insertText(text);
          void composer.focus();
          close();
        }
      : undefined;

  return (
    <View style={frame}>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 6 }}>
        <Icon name="StickyNote" size={14} color={c.statusWarning} />
        <View style={{ flex: 1, minWidth: 90 }}>
          <Text numberOfLines={1} style={{ color: c.foreground, fontSize: theme.fontSize?.base ?? 14, fontWeight: "600" }}>
            {name ?? t("title")}
          </Text>
        </View>
        <Progress theme={theme} items={items} />
        <Squish accessibilityRole="link" onPress={() => openScreen({ screenId: "memos" })} hitSlop={6} style={{ paddingHorizontal: 4 }}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm }}>{t("overview")}</Text>
        </Squish>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 12 }}>
        <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} onInsert={insert} placeholder={t("sessionPlaceholder")} focusSignal={0} />
      </ScrollView>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, borderColor: c.border }}>
        <Text style={{ color: c.foregroundMuted, fontSize: sm - 1 }}>{t("shortcutHint")}</Text>
        <Shortcut action={OPEN_ACTION} />
        <View style={{ flex: 1 }} />
        {done > 0 ? <ConfirmButton theme={theme} label={t("clearDone")} confirm={t("confirmClear")} onConfirm={() => void update((m) => clearDone(m, workspaceId))} /> : null}
        {items.length > 0 ? (
          <ConfirmButton theme={theme} label={t("clearAll")} confirm={t("confirmClear")} onConfirm={() => void update((m) => removeWorkspace(m, workspaceId))} />
        ) : null}
      </View>
    </View>
  );
}
