// Pure edits on the memo document: workspaceId -> lines. Each line is a note or a todo.
// Inputs are never mutated.
export type MemoKind = "note" | "todo";
export interface MemoItem {
  id: string;
  kind: MemoKind;
  text: string;
  done: boolean;
  /** ISO time; todos only. */
  due?: string;
  /** Notify when `due` arrives; todos only. */
  remind?: boolean;
  /** Creation time, epoch ms. Lines from before 0.3.0 have none. */
  at?: number;
}
export type Memos = Record<string, MemoItem[]>;

function withItems(memos: Memos, workspaceId: string, items: MemoItem[]): Memos {
  if (items.length > 0) return { ...memos, [workspaceId]: items };
  const { [workspaceId]: _, ...rest } = memos;
  return rest;
}

function mapItem(memos: Memos, workspaceId: string, id: string, fn: (i: MemoItem) => MemoItem | null): Memos {
  const items = (memos[workspaceId] ?? []).flatMap((i) => (i.id === id ? (fn(i) ?? []) : [i]));
  return withItems(memos, workspaceId, items);
}

export function addItem(memos: Memos, workspaceId: string, text: string, id: string, kind: MemoKind, at?: number): Memos {
  const trimmed = text.trim();
  if (!trimmed) return memos;
  const item: MemoItem = { id, kind, text: trimmed, done: false, ...(at === undefined ? {} : { at }) };
  return withItems(memos, workspaceId, [...(memos[workspaceId] ?? []), item]);
}

export const toggleItem = (memos: Memos, workspaceId: string, id: string) =>
  mapItem(memos, workspaceId, id, (i) => (i.kind === "todo" ? { ...i, done: !i.done } : i));

export const setKind = (memos: Memos, workspaceId: string, id: string, kind: MemoKind) =>
  mapItem(memos, workspaceId, id, ({ due: _d, remind: _r, ...i }) =>
    kind === "todo" ? { ...i, kind, ...(_d ? { due: _d } : {}), ...(_r ? { remind: _r } : {}) } : { ...i, kind, done: false },
  );

/** Set or clear (due null) a todo's due time and reminder. */
export const setDue = (memos: Memos, workspaceId: string, id: string, due: string | null, remind: boolean) =>
  mapItem(memos, workspaceId, id, ({ due: _d, remind: _r, ...i }) =>
    i.kind === "todo" && due ? { ...i, due, ...(remind ? { remind: true } : {}) } : i,
  );

export const editItem = (memos: Memos, workspaceId: string, id: string, text: string) =>
  mapItem(memos, workspaceId, id, (i) => (text.trim() ? { ...i, text: text.trim() } : null));

export const removeItem = (memos: Memos, workspaceId: string, id: string) =>
  mapItem(memos, workspaceId, id, () => null);

export const removeWorkspace = (memos: Memos, workspaceId: string) => withItems(memos, workspaceId, []);

/** Drops finished todos and keeps notes and open todos. */
export const clearDone = (memos: Memos, workspaceId: string) =>
  withItems(memos, workspaceId, (memos[workspaceId] ?? []).filter((i) => !(i.kind === "todo" && i.done)));

export function progress(items: readonly MemoItem[] | undefined) {
  const todos = (items ?? []).filter((i) => i.kind === "todo");
  return { done: todos.filter((i) => i.done).length, total: todos.length };
}

export const openCount = (items: readonly MemoItem[] | undefined) => {
  const p = progress(items);
  return p.total - p.done;
};

/** First line as plain text, for one-line previews. */
export function preview(items: readonly MemoItem[] | undefined) {
  const text = items?.[0]?.text ?? "";
  return text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .trim();
}

/** v1 stored todo-only lines without `kind`. */
export function migrateFromV1(values: unknown): { memos: Memos } {
  const old = (values as { memos?: Record<string, { id: string; text: string; done: boolean }[]> })?.memos ?? {};
  const memos: Memos = {};
  for (const [ws, items] of Object.entries(old)) {
    memos[ws] = items.map((i) => ({ id: i.id, kind: "todo", text: i.text, done: i.done }));
  }
  return { memos };
}
