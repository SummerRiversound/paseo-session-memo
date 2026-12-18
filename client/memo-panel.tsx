import type { PluginTheme } from "@getpaseo/plugin";
import { type PluginWorkspaceLayout, type PluginWorkspacePanelProps, useComposers, useWorkspace } from "@getpaseo/plugin/client";
import { Icon, Loading, ScrollView, Shortcut } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import { z } from "zod";
import { clearDone, progress, removeWorkspace } from "../shared/memo-ops";
import { MemoList, Progress } from "./memo-list";
import { useT } from "./messages";
import { Squish } from "./motion";
import { useMemos } from "./use-memos";

export const PANEL_ID = "session-memo";
export const panelParams = z.object({ agentId: z.string().optional() });
type Params = z.infer<typeof panelParams>;

/** Opens the memo beside the chat, or closes it when it is the tab in focus. */
export function toggleMemo(layout: PluginWorkspaceLayout) {
  const state = layout.get();
  const mine = state.tabs.find((t) => t.panelId.endsWith(`/${PANEL_ID}`));
  if (mine && state.focusedTabId === mine.id) return layout.close(mine.id);
  // Remember the agent in focus, so lines can go into its prompt.
  const agentTab =
    state.tabs.find((t) => t.id === state.focusedTabId && t.panelId === "paseo/agent") ??
    state.tabs.find((t) => t.panelId === "paseo/agent");
  const agentId = typeof agentTab?.params.agentId === "string" ? agentTab.params.agentId : undefined;
  layout.open({ panelId: PANEL_ID, params: agentId ? { agentId } : {} }, { placement: { type: "beside" } });
}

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

export function MemoPanel({ theme, layout, workspaceId, params, revision, openScreen }: PluginWorkspacePanelProps<Params>) {
  const { t } = useT();
  const { status, error, memos, update } = useMemos();
  const name = useWorkspace(workspaceId, (w) => w.title ?? w.name);
  const [composer] = useComposers({ agentId: params.agentId ?? "" });
  const c = theme.colors;
  const sm = theme.fontSize?.sm ?? 12;
  if (status === "loading") return <Loading />;
  if (!memos) return <Text style={{ color: c.statusDanger, padding: 20 }}>{t("loadFailed", { error: error ?? "" })}</Text>;
  const items = memos[workspaceId] ?? [];
  const { done } = progress(items);
  const insert =
    params.agentId && composer
      ? (text: string) => {
          composer.insertText(text);
          void composer.focus();
        }
      : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: c.surface0 }}>
      <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, paddingHorizontal: layout.compact ? 16 : 24, paddingTop: 18, paddingBottom: 8 }}>
        <Icon name="StickyNote" size={16} color={c.statusWarning} />
        <View style={{ flex: 1, minWidth: 120 }}>
          <Text numberOfLines={1} style={{ color: c.foreground, fontSize: theme.fontSize?.lg ?? 16, fontWeight: "600" }}>
            {name ?? t("title")}
          </Text>
        </View>
        <Progress theme={theme} items={items} />
        {done > 0 ? <ConfirmButton theme={theme} label={t("clearDone")} confirm={t("confirmClear")} onConfirm={() => void update((m) => clearDone(m, workspaceId))} /> : null}
        {items.length > 0 ? (
          <ConfirmButton theme={theme} label={t("clearAll")} confirm={t("confirmClear")} onConfirm={() => void update((m) => removeWorkspace(m, workspaceId))} />
        ) : null}
        <Squish accessibilityRole="link" onPress={() => openScreen({ screenId: "memos" })} hitSlop={6} style={{ paddingHorizontal: 4 }}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm }}>{t("overview")}</Text>
        </Squish>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: layout.compact ? 16 : 24, paddingBottom: 24, maxWidth: 760 }}>
        <MemoList theme={theme} workspaceId={workspaceId} items={items} update={update} onInsert={insert} placeholder={t("sessionPlaceholder")} focusSignal={revision} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 }}>
          <Text style={{ color: c.foregroundMuted, fontSize: sm - 1 }}>{t("shortcutHint")}</Text>
          <Shortcut action="open" />
        </View>
      </ScrollView>
    </View>
  );
}
