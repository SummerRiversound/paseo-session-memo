import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, Markdown, TextInput } from "@getpaseo/plugin/client/ui";
import { useEffect, useRef, useState } from "react";
import { Animated, Platform, Pressable, Text, View } from "react-native";
import {
  addItem,
  editItem,
  type MemoItem,
  type MemoKind,
  type Memos,
  preview,
  progress,
  removeItem,
  setKind,
  toggleItem,
} from "../shared/memo-ops";
import { Appear, Burst, Squish, useEased, useExit, usePop, useSweep } from "./motion";
import { newId } from "./use-memos";

type Update = (edit: (memos: Memos) => Memos) => Promise<void>;

interface ListProps {
  theme: PluginTheme;
  workspaceId: string;
  items: readonly MemoItem[];
  update: Update;
  /** Per-row "put this into the composer" button when set. */
  onInsert?(text: string): void;
  /** Hide the add line (e.g. in a read-mostly card). */
  readOnly?: boolean;
}

export function MemoList({ theme, workspaceId, items, update, onInsert, readOnly }: ListProps) {
  return (
    <View style={{ gap: 1 }}>
      {items.map((item, i) => (
        <Appear key={item.id} delay={Math.min(i, 8) * 28}>
          <Row theme={theme} workspaceId={workspaceId} item={item} update={update} onInsert={onInsert} />
        </Appear>
      ))}
      {readOnly ? null : <AddLine theme={theme} workspaceId={workspaceId} update={update} />}
    </View>
  );
}

function Row({ theme, workspaceId, item, update, onInsert }: Omit<ListProps, "items" | "readOnly"> & { item: MemoItem }) {
  const c = theme.colors;
  const fs = theme.fontSize?.base ?? 14;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const [sparks, setSparks] = useState(0);
  const checkPop = usePop(item.done);
  const kindPop = usePop(item.kind, 1.15);
  const strike = useSweep(item.done, 260);
  const exit = useExit();
  const todo = item.kind === "todo";

  function toggle() {
    if (!item.done) setSparks((n) => n + 1);
    void update((m) => toggleItem(m, workspaceId, item.id));
  }
  function save() {
    setEditing(false);
    if (draft !== item.text) void update((m) => editItem(m, workspaceId, item.id, draft));
  }
  const other: MemoKind = todo ? "note" : "todo";

  return (
    <Animated.View style={[{ flexDirection: "row", alignItems: "flex-start", gap: 8, paddingVertical: 4 }, exit.style]}>
      <Animated.View style={{ width: 18, height: 22, alignItems: "center", justifyContent: "center", transform: [{ scale: kindPop }] }}>
        {todo ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
            accessibilityLabel={preview([item])}
            onPress={toggle}
            hitSlop={10}
          >
            <Animated.View style={{ transform: [{ scale: checkPop }] }}>
              <Icon name={item.done ? "SquareCheck" : "Square"} size={16} color={item.done ? c.statusSuccess : c.statusWarning} />
            </Animated.View>
            <Burst fire={sparks} color={c.statusSuccess} />
          </Pressable>
        ) : (
          <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.foregroundMuted }} />
        )}
      </Animated.View>

      <View style={{ flex: 1, minHeight: 22, justifyContent: "center" }}>
        {editing ? (
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={save}
            onBlur={save}
            autoFocus
            accessibilityLabel="줄 고치기"
            style={{ color: c.foreground, fontSize: 16, paddingVertical: 2, borderBottomWidth: 1, borderColor: c.accent }}
          />
        ) : (
          <Pressable accessibilityRole="button" accessibilityHint="눌러서 고치기" onPress={() => { setDraft(item.text); setEditing(true); }}>
            {todo && item.done ? (
              <View>
                <Text style={{ color: c.foregroundMuted, fontSize: fs, textDecorationLine: "line-through" }}>{preview([item])}</Text>
                <Animated.View
                  pointerEvents="none"
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "50%",
                    height: 2,
                    borderRadius: 1,
                    backgroundColor: c.statusSuccess,
                    width: strike.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                    opacity: strike.interpolate({ inputRange: [0, 0.98, 1], outputRange: [1, 1, 0] }),
                  }}
                />
              </View>
            ) : (
              <Markdown>{item.text}</Markdown>
            )}
          </Pressable>
        )}
      </View>

      <View style={{ flexDirection: "row", gap: 10, paddingTop: 3 }}>
        {onInsert && !(todo && item.done) ? (
          <Squish accessibilityRole="button" accessibilityLabel="입력창에 넣기" onPress={() => onInsert(item.text)} hitSlop={8}>
            <Icon name="CornerDownLeft" size={14} color={c.foregroundMuted} />
          </Squish>
        ) : null}
        <Squish
          accessibilityRole="button"
          accessibilityLabel={todo ? "메모로 바꾸기" : "할 일로 바꾸기"}
          onPress={() => void update((m) => setKind(m, workspaceId, item.id, other))}
          hitSlop={8}
        >
          <Icon name={todo ? "Text" : "ListChecks"} size={14} color={c.foregroundMuted} />
        </Squish>
        <Squish
          accessibilityRole="button"
          accessibilityLabel="지우기"
          onPress={() => exit.leave(() => void update((m) => removeItem(m, workspaceId, item.id)))}
          hitSlop={8}
        >
          <Icon name="X" size={14} color={c.foregroundMuted} />
        </Squish>
      </View>
    </Animated.View>
  );
}

const TODO_PREFIX = /^\[\s?\]\s/;

function AddLine({ theme, workspaceId, update }: Pick<ListProps, "theme" | "workspaceId" | "update">) {
  const c = theme.colors;
  const [kind, setKindState] = useState<MemoKind>("note");
  const [draft, setDraft] = useState("");
  const kindPop = usePop(kind, 1.25);
  const [flash, setFlash] = useState(0);
  const glow = useSweep(flash, 420);

  function change(text: string) {
    // "[ ] " at the start turns the line into a todo, like Markdown task lists.
    if (TODO_PREFIX.test(text)) {
      setKindState("todo");
      return setDraft(text.replace(TODO_PREFIX, ""));
    }
    setDraft(text);
  }
  function add() {
    if (!draft.trim()) return;
    const text = draft;
    setDraft("");
    setFlash((n) => n + 1);
    void update((m) => addItem(m, workspaceId, text, newId(), kind));
  }
  const flip = () => setKindState((k) => (k === "todo" ? "note" : "todo"));

  return (
    <Animated.View
      style={{
        marginTop: 6,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 10,
        borderRadius: 9,
        borderWidth: 1,
        borderColor: glow.interpolate({ inputRange: [0, 1], outputRange: [c.statusSuccess, c.border] }),
      }}
    >
      <Squish accessibilityRole="button" accessibilityLabel={kind === "todo" ? "할 일로 추가 중, 눌러서 메모로" : "메모로 추가 중, 눌러서 할 일로"} onPress={flip} hitSlop={8}>
        <Animated.View style={{ transform: [{ scale: kindPop }] }}>
          <Icon name={kind === "todo" ? "Square" : "Dot"} size={16} color={kind === "todo" ? c.statusWarning : c.foregroundMuted} />
        </Animated.View>
      </Squish>
      <TextInput
        value={draft}
        onChangeText={change}
        onSubmitEditing={add}
        submitBehavior="submit"
        onKeyPress={(e) => {
          if (Platform.OS === "web" && e.nativeEvent.key === "Tab") {
            e.preventDefault();
            flip();
          }
        }}
        placeholder={kind === "todo" ? "할 일 추가 · Enter" : "메모 추가 · Enter · Tab으로 할 일"}
        placeholderTextColor={c.foregroundMuted}
        accessibilityLabel="메모 줄 추가"
        style={{ flex: 1, paddingVertical: 8, color: c.foreground, fontSize: 16 }}
      />
    </Animated.View>
  );
}

/** "1/3" with a mini bar that eases; bursts and says so when the last todo is done. */
export function Progress({ theme, items }: { theme: PluginTheme; items: readonly MemoItem[] | undefined }) {
  const c = theme.colors;
  const { done, total } = progress(items);
  const all = total > 0 && done === total;
  const fill = useEased(total ? done / total : 0);
  const pop = usePop(done);
  const [party, setParty] = useState(0);
  const wasAll = useRef(all);
  useEffect(() => {
    if (all && !wasAll.current) setParty((n) => n + 1);
    wasAll.current = all;
  }, [all]);
  if (!total) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: c.surface2, overflow: "hidden" }}>
        <Animated.View
          style={{
            height: 4,
            borderRadius: 2,
            backgroundColor: all ? c.statusSuccess : c.statusWarning,
            width: fill.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
          }}
        />
      </View>
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Text style={{ color: all ? c.statusSuccess : c.foregroundMuted, fontSize: theme.fontSize?.sm ?? 12, fontVariant: ["tabular-nums"] }}>
          {all ? "다 했어요" : `${done}/${total}`}
        </Text>
        <Burst fire={party} color={c.statusSuccess} radius={26} />
      </Animated.View>
    </View>
  );
}
