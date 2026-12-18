// Pure edits on the memo document: workspaceId -> checklist items. Inputs are never mutated.
export interface MemoItem {
  id: string;
  text: string;
  done: boolean;
}
export type Memos = Record<string, MemoItem[]>;

function withItems(memos: Memos, workspaceId: string, items: MemoItem[]): Memos {
  if (items.length > 0) return { ...memos, [workspaceId]: items };
  const { [workspaceId]: _, ...rest } = memos;
  return rest;
}

export function addItem(memos: Memos, workspaceId: string, text: string, id: string): Memos {
  const trimmed = text.trim();
  if (!trimmed) return memos;
  return withItems(memos, workspaceId, [...(memos[workspaceId] ?? []), { id, text: trimmed, done: false }]);
}

export function toggleItem(memos: Memos, workspaceId: string, id: string): Memos {
  const items = (memos[workspaceId] ?? []).map((i) => (i.id === id ? { ...i, done: !i.done } : i));
  return withItems(memos, workspaceId, items);
}

export function removeItem(memos: Memos, workspaceId: string, id: string): Memos {
  return withItems(memos, workspaceId, (memos[workspaceId] ?? []).filter((i) => i.id !== id));
}

export function removeWorkspace(memos: Memos, workspaceId: string): Memos {
  return withItems(memos, workspaceId, []);
}

export const openCount = (items: readonly MemoItem[] | undefined) =>
  items?.filter((i) => !i.done).length ?? 0;
