import assert from "node:assert/strict";
import { test } from "node:test";
import { dueState, remindersDue } from "../shared/due.ts";

// Local times, so the tests hold in any time zone.
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

test("due state compares against now and calendar days", () => {
  const now = at(18, 14, 0);
  assert.equal(dueState(at(18, 13).toISOString(), now), "overdue");
  assert.equal(dueState(at(18, 23).toISOString(), now), "today");
  assert.equal(dueState(at(19, 1).toISOString(), now), "tomorrow");
  assert.equal(dueState(at(22, 9).toISOString(), now), "later");
});

test("reminders fire once, for open reminded todos whose due falls in the window", () => {
  const due = at(18, 16).toISOString();
  const memos = {
    ws1: [
      { id: "a", kind: "todo" as const, text: "ping", done: false, due, remind: true },
      { id: "b", kind: "todo" as const, text: "no bell", done: false, due },
      { id: "c", kind: "todo" as const, text: "done", done: true, due, remind: true },
      { id: "d", kind: "note" as const, text: "note", done: false, due, remind: true },
    ],
  };
  const t = at(18, 16).getTime();
  assert.deepEqual(remindersDue(memos, t - 20_000, t).map((r) => r.item.id), ["a"]);
  assert.deepEqual(remindersDue(memos, t, t + 20_000), [], "already past at the window start");
});

test("an early reminder fires that many minutes before the due time, not at it", () => {
  const memos = { ws1: [{ id: "a", kind: "todo" as const, text: "x", done: false, due: at(18, 16).toISOString(), remind: true, remindBefore: 10 }] };
  const early = at(18, 15, 50).getTime();
  assert.deepEqual(remindersDue(memos, early - 20_000, early).map((r) => r.item.id), ["a"]);
  const due = at(18, 16).getTime();
  assert.deepEqual(remindersDue(memos, due - 20_000, due), []);
});
