// Pure edits on the memo document: workspaceId -> lines. Each line is a note or a todo.
// Inputs are never mutated.
import { blockPrefix, clampIndent, type LineType, parseBlock } from "./blocks.ts";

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
  /** Minutes before `due` the reminder fires; absent means at `due`. */
  remindBefore?: number;
  /** Creation time, epoch ms. Lines from before 0.3.0 have none. */
  at?: number;
  /** Nesting level 1-3; absent means 0. */
  indent?: number;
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

/** A new line, or null when `text` is blank. */
export function newItem(
  text: string,
  id: string,
  kind: MemoKind,
  at?: number,
  { done = false, indent = 0 }: { done?: boolean; indent?: number } = {},
): MemoItem | null {
  // Only the ends: a line keeps the breaks typed inside it.
  const trimmed = text.trim();
  if (!trimmed) return null;
  const level = clampIndent(indent);
  return {
    id,
    kind,
    text: trimmed,
    done: kind === "todo" && done,
    ...(at === undefined ? {} : { at }),
    ...(level ? { indent: level } : {}),
  };
}

export function addItem(
  memos: Memos,
  workspaceId: string,
  text: string,
  id: string,
  kind: MemoKind,
  at?: number,
  opts?: { done?: boolean; indent?: number },
): Memos {
  const item = newItem(text, id, kind, at, opts);
  return item ? withItems(memos, workspaceId, [...(memos[workspaceId] ?? []), item]) : memos;
}

/** Puts `item` right after line `afterId`: first when null, last when that line is gone. */
export function insertItem(memos: Memos, workspaceId: string, afterId: string | null, item: MemoItem | null): Memos {
  if (!item) return memos;
  const items = memos[workspaceId] ?? [];
  const at = afterId === null ? 0 : items.findIndex((i) => i.id === afterId) + 1 || items.length;
  return withItems(memos, workspaceId, [...items.slice(0, at), item, ...items.slice(at)]);
}

export const toggleItem = (memos: Memos, workspaceId: string, id: string) =>
  mapItem(memos, workspaceId, id, (i) => (i.kind === "todo" ? { ...i, done: !i.done } : i));

export const setKind = (memos: Memos, workspaceId: string, id: string, kind: MemoKind) =>
  mapItem(memos, workspaceId, id, ({ due: _d, remind: _r, remindBefore: _b, ...i }) =>
    kind === "todo"
      ? { ...i, kind, ...(_d ? { due: _d } : {}), ...(_r ? { remind: _r } : {}), ...(_b ? { remindBefore: _b } : {}) }
      : { ...i, kind, done: false },
  );

/**
 * Set or clear (due null) a todo's due time and reminder. `remindBefore` in minutes: 0 fires at the
 * due time, undefined keeps what the line had.
 */
export const setDue = (memos: Memos, workspaceId: string, id: string, due: string | null, remind: boolean, remindBefore?: number) =>
  mapItem(memos, workspaceId, id, ({ due: _d, remind: _r, remindBefore: _b, ...i }) => {
    if (i.kind !== "todo" || !due) return i;
    const before = remindBefore ?? _b;
    return { ...i, due, ...(remind ? { remind: true } : {}), ...(before ? { remindBefore: before } : {}) };
  });

/** Rewrites the line as `type`: a note with that prefix, or a todo without one. */
export const setBlock = (memos: Memos, workspaceId: string, id: string, type: LineType) =>
  mapItem(memos, workspaceId, id, (i) => {
    const body = i.kind === "todo" ? i.text : parseBlock(i.text).body;
    if (type === "todo") return { ...(i.kind === "todo" ? i : { ...i, done: false }), kind: "todo", text: body };
    const { due: _d, remind: _r, remindBefore: _b, ...rest } = i;
    return { ...rest, kind: "note", done: false, text: blockPrefix(type) + body };
  });

/** Nesting level, clamped to 0-3; 0 drops the field. */
export const setIndent = (memos: Memos, workspaceId: string, id: string, indent: number) =>
  mapItem(memos, workspaceId, id, ({ indent: _, ...i }) => {
    const level = clampIndent(indent);
    return level ? { ...i, indent: level } : i;
  });

export const editItem = (memos: Memos, workspaceId: string, id: string, text: string) =>
  mapItem(memos, workspaceId, id, (i) => (text.trim() ? { ...i, text: text.trim() } : null));

export const removeItem = (memos: Memos, workspaceId: string, id: string) =>
  mapItem(memos, workspaceId, id, () => null);

/** `into`'s text with `from`'s body (its current draft `text`, block prefix dropped) appended. */
export const joinLines = (into: MemoItem, from: MemoItem, text: string) => into.text + (from.kind === "todo" ? text : parseBlock(text).body);

/** Appends line `id` (as `text`) to line `intoId`, which keeps its kind, and drops it: Backspace at a line's start. */
export function mergeLines(memos: Memos, workspaceId: string, intoId: string, id: string, text: string): Memos {
  const items = memos[workspaceId] ?? [];
  const into = items.find((i) => i.id === intoId);
  const from = items.find((i) => i.id === id);
  if (!into || !from) return memos;
  return removeItem(editItem(memos, workspaceId, intoId, joinLines(into, from, text)), workspaceId, id);
}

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

/** First line as plain text, for one-line previews: its first row, without a block prefix. */
export function preview(items: readonly MemoItem[] | undefined) {
  const text = parseBlock((items?.[0]?.text ?? "").split("\n")[0]).body;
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
