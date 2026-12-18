import type { PluginTheme } from "@getpaseo/plugin";
import { Icon, TextInput } from "@getpaseo/plugin/client/ui";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { addItem, type MemoItem, type Memos, removeItem, toggleItem } from "../shared/memo-ops";
import { newId } from "./use-memos";

interface Props {
  theme: PluginTheme;
  workspaceId: string;
  items: readonly MemoItem[];
  update(edit: (memos: Memos) => Memos): Promise<void>;
  /** Shown as a per-row button when set, e.g. "put this into the composer". */
  onInsert?(text: string): void;
}

export function Checklist({ theme, workspaceId, items, update, onInsert }: Props) {
  const [draft, setDraft] = useState("");
  const c = theme.colors;
  const fs = theme.fontSize?.base ?? 14;

  function add() {
    const text = draft;
    setDraft("");
    void update((m) => addItem(m, workspaceId, text, newId()));
  }

  return (
    <View style={{ gap: 2 }}>
      {items.map((item) => (
        <View key={item.id} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 }}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.done }}
            accessibilityLabel={item.text}
            onPress={() => void update((m) => toggleItem(m, workspaceId, item.id))}
            style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 }}
          >
            <Icon
              name={item.done ? "SquareCheck" : "Square"}
              size={16}
              color={item.done ? c.foregroundMuted : c.statusWarning}
            />
            <Text
              style={{
                flex: 1,
                fontSize: fs,
                color: item.done ? c.foregroundMuted : c.foreground,
                textDecorationLine: item.done ? "line-through" : "none",
              }}
            >
              {item.text}
            </Text>
          </Pressable>
          {onInsert && !item.done ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`입력창에 넣기: ${item.text}`}
              onPress={() => onInsert(item.text)}
              hitSlop={8}
            >
              <Icon name="CornerDownLeft" size={15} color={c.foregroundMuted} />
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`삭제: ${item.text}`}
            onPress={() => void update((m) => removeItem(m, workspaceId, item.id))}
            hitSlop={8}
          >
            <Icon name="X" size={15} color={c.foregroundMuted} />
          </Pressable>
        </View>
      ))}
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        submitBehavior="submit"
        placeholder="할 일 추가 후 Enter"
        placeholderTextColor={c.foregroundMuted}
        accessibilityLabel="메모 추가"
        style={{
          marginTop: 4,
          paddingHorizontal: 10,
          paddingVertical: 8,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: c.border,
          color: c.foreground,
          fontSize: 16,
        }}
      />
    </View>
  );
}
