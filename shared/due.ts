// Due times for todo lines. All calendar maths is in the local time zone of the device or daemon.
import type { MemoItem, Memos } from "./memo-ops";

export type DueState = "overdue" | "today" | "tomorrow" | "later";

const MIN = 60_000;

function atClock(base: Date, h: number, m: number, dayOffset = 0) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, h, m);
}

export function dueState(iso: string, now: Date): DueState {
  const due = new Date(iso);
  if (due.getTime() <= now.getTime()) return "overdue";
  const days = Math.round((atClock(due, 0, 0).getTime() - atClock(now, 0, 0).getTime()) / (24 * 60 * MIN));
  return days === 0 ? "today" : days === 1 ? "tomorrow" : "later";
}

/** When a todo's reminder fires: its due time, or `remindBefore` minutes ahead of it. */
export const remindAt = (item: Pick<MemoItem, "due" | "remindBefore">) => new Date(item.due!).getTime() - (item.remindBefore ?? 0) * MIN;

/** Open, reminded todos whose reminder time falls in (from, to]: each crossing notifies once. */
export function remindersDue(memos: Memos, from: number, to: number) {
  const out: { workspaceId: string; item: MemoItem }[] = [];
  for (const [workspaceId, items] of Object.entries(memos)) {
    for (const item of items) {
      if (item.kind !== "todo" || item.done || !item.remind || !item.due) continue;
      const t = remindAt(item);
      if (t > from && t <= to) out.push({ workspaceId, item });
    }
  }
  return out;
}
