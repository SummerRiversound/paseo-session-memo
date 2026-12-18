// Due times for todo lines. All calendar maths is in the local time zone of the device or daemon.
import type { MemoItem, Memos } from "./memo-ops";

export type Quick = "30m" | "1h" | "evening" | "tomorrow";
export type DueState = "overdue" | "today" | "tomorrow" | "later";

const MIN = 60_000;

function atClock(base: Date, h: number, m: number, dayOffset = 0) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, h, m);
}

export function quickDue(q: Quick, now: Date): Date {
  if (q === "30m") return new Date(Math.floor(now.getTime() / MIN) * MIN + 30 * MIN);
  if (q === "1h") return new Date(Math.floor(now.getTime() / MIN) * MIN + 60 * MIN);
  if (q === "tomorrow") return atClock(now, 9, 0, 1);
  // "This evening" is 18:00 today, or tomorrow's once it is within half an hour of it.
  const evening = atClock(now, 18, 0);
  return evening.getTime() - now.getTime() < 30 * MIN ? atClock(now, 18, 0, 1) : evening;
}

/** "16:30", "9:05" or "0930" → the next time the clock shows it (today, else tomorrow). */
export function parseClock(text: string, now: Date): Date | null {
  const m = text.trim().match(/^(\d{1,2}):?(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const today = atClock(now, h, min);
  return today.getTime() > now.getTime() ? today : atClock(now, h, min, 1);
}

export function dueState(iso: string, now: Date): DueState {
  const due = new Date(iso);
  if (due.getTime() <= now.getTime()) return "overdue";
  const days = Math.round((atClock(due, 0, 0).getTime() - atClock(now, 0, 0).getTime()) / (24 * 60 * MIN));
  return days === 0 ? "today" : days === 1 ? "tomorrow" : "later";
}

/** Open, reminded todos whose due time falls in (from, to]: each crossing notifies once. */
export function remindersDue(memos: Memos, from: number, to: number) {
  const out: { workspaceId: string; item: MemoItem }[] = [];
  for (const [workspaceId, items] of Object.entries(memos)) {
    for (const item of items) {
      if (item.kind !== "todo" || item.done || !item.remind || !item.due) continue;
      const t = new Date(item.due).getTime();
      if (t > from && t <= to) out.push({ workspaceId, item });
    }
  }
  return out;
}
