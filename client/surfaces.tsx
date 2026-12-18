import {
  type PluginChatFooterItemProps,
  type PluginComposerPillItemProps,
  type PluginComposerPillPopoverProps,
  type PluginScreenProps,
  type PluginSidebarItemProps,
  type PluginWorkspaceRowBadgeItemProps,
  useAgent,
  useComposers,
  useWorkspace,
} from "@getpaseo/plugin/client";
import {
  ComposerPill,
  Icon,
  Loading,
  ScrollView,
  SidebarRow,
  WorkspaceRowBadge,
} from "@getpaseo/plugin/client/ui";
import type { PluginTheme } from "@getpaseo/plugin";
import { Pressable, Text, View } from "react-native";
import { openCount, removeWorkspace } from "../shared/memo-ops";
import { Checklist } from "./checklist";
import { useMemos } from "./use-memos";

const ICON = "StickyNote";

function Title({ theme, text, count }: { theme: PluginTheme; text: string; count?: number }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <Icon name={ICON} size={15} color={theme.colors.statusWarning} />
      <Text style={{ color: theme.colors.foreground, fontWeight: "600", fontSize: theme.fontSize?.base ?? 14 }}>
        {text}
      </Text>
      {count ? (
        <Text style={{ color: theme.colors.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12 }}>{count}</Text>
      ) : null}
    </View>
  );
}

// D: a card at the bottom of each chat, only while the session has memos.
export function MemoFooter({ agentId, theme, layout }: PluginChatFooterItemProps) {
  const workspaceId = useAgent(agentId, (a) => a.workspaceId);
  const { memos, update } = useMemos();
  const items = workspaceId && memos ? memos[workspaceId] : undefined;
  if (!workspaceId || !items?.length) return null;
  return (
    <View
      style={{
        marginTop: 8,
        marginHorizontal: layout.compact ? 12 : 0,
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface1,
        gap: 6,
      }}
    >
      <Title theme={theme} text="이따 할 일" count={openCount(items)} />
      <Checklist theme={theme} workspaceId={workspaceId} items={items} update={update} />
    </View>
  );
}

// E: a pill above the composer; always shown so the first memo can be added from here.
export function MemoPill({ workspaceId, agentId, openPopover }: PluginComposerPillItemProps) {
  const { memos } = useMemos();
  if (!workspaceId || !agentId || !memos) return null;
  const open = openCount(memos[workspaceId]);
  return (
    <ComposerPill
      icon={ICON}
      label={open ? `메모 ${open}` : "메모"}
      title="이 세션 메모"
      onPress={() => openPopover(MemoPopover)}
    />
  );
}

function MemoPopover({ theme, workspaceId, agentId, close }: PluginComposerPillPopoverProps) {
  const { memos, update } = useMemos();
  const [composer] = useComposers({ agentId: agentId ?? "" });
  if (!workspaceId || !memos) return null;
  const insert = composer
    ? (text: string) => {
        composer.insertText(text);
        void composer.focus();
        close();
      }
    : undefined;
  return (
    <View style={{ flex: 1, minHeight: 0, padding: 14, gap: 8 }}>
      <Title theme={theme} text="이 세션 메모" />
      <ScrollView style={{ flex: 1 }}>
        <Checklist theme={theme} workspaceId={workspaceId} items={memos[workspaceId] ?? []} update={update} onInsert={insert} />
      </ScrollView>
    </View>
  );
}

// Sidebar meta line under each workspace title: open memo count.
export function MemoRowBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const { memos } = useMemos();
  const open = openCount(memos?.[workspaceId]);
  if (!open) return null;
  return <WorkspaceRowBadge icon={ICON} label={String(open)} tone="warning" accessibilityLabel={`메모 ${open}개`} />;
}

// F: sidebar row + a screen with every session's memos.
export function MemosSidebarItem({ theme, currentScreen, openScreen }: PluginSidebarItemProps) {
  const { memos } = useMemos();
  const open = memos ? Object.values(memos).reduce((n, items) => n + openCount(items), 0) : 0;
  return (
    <SidebarRow
      icon={ICON}
      label="세션 메모"
      active={currentScreen?.screenId === "memos"}
      onPress={() => openScreen({ screenId: "memos" })}
      trailing={open ? <Text style={{ color: theme.colors.statusWarning, fontSize: theme.fontSize?.sm ?? 12 }}>{open}</Text> : null}
    />
  );
}

export function MemosScreen({ theme, layout, navigation }: PluginScreenProps) {
  const { status, error, memos, update } = useMemos();
  const c = theme.colors;
  if (status === "loading") return <Loading />;
  if (!memos) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: c.surface0 }}>
        <Text style={{ color: c.statusDanger }}>메모를 불러오지 못했어요: {error}</Text>
      </View>
    );
  }
  const ids = Object.keys(memos);
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 16 : 28, gap: 22, maxWidth: 760 }}
    >
      {ids.length === 0 ? (
        <Text style={{ color: c.foregroundMuted, fontSize: theme.fontSize?.base ?? 14 }}>
          아직 메모가 없어요. 세션 입력창 위의 '메모' 알약에서 추가할 수 있어요.
        </Text>
      ) : (
        ids.map((id) => (
          <WorkspaceSection key={id} theme={theme} workspaceId={id} navigation={navigation} memos={memos} update={update} />
        ))
      )}
    </ScrollView>
  );
}

function WorkspaceSection({
  theme,
  workspaceId,
  navigation,
  memos,
  update,
}: Pick<PluginScreenProps, "theme" | "navigation"> & { workspaceId: string } & Pick<ReturnType<typeof useMemos>, "update"> & {
    memos: NonNullable<ReturnType<typeof useMemos>["memos"]>;
  }) {
  const ws = useWorkspace(workspaceId, (w) => ({ name: w.title ?? w.name, project: w.projectDisplayName }));
  const c = theme.colors;
  const link = { color: c.accent, fontSize: theme.fontSize?.sm ?? 12 };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Text style={{ color: c.foreground, fontWeight: "600", fontSize: theme.fontSize?.lg ?? 16 }}>
          {ws ? ws.name : "닫힌 세션"}
        </Text>
        {ws?.project ? <Text style={{ color: c.foregroundMuted }}>{ws.project}</Text> : null}
        <View style={{ flex: 1 }} />
        {ws && navigation ? (
          <Pressable accessibilityRole="link" onPress={() => navigation.openWorkspace({ workspaceId })} hitSlop={8}>
            <Text style={link}>세션 열기 →</Text>
          </Pressable>
        ) : null}
        {!ws ? (
          <Pressable accessibilityRole="button" onPress={() => void update((m) => removeWorkspace(m, workspaceId))} hitSlop={8}>
            <Text style={link}>메모 지우기</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={{ padding: 10, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface1 }}>
        <Checklist theme={theme} workspaceId={workspaceId} items={memos[workspaceId] ?? []} update={update} />
      </View>
    </View>
  );
}
