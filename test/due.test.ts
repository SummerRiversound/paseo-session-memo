import assert from "node:assert/strict";
import { test } from "node:test";
import { dueState, parseClock, quickDue, remindersDue } from "../shared/due.ts";

// Local times, so the tests hold in any time zone.
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

test("quick picks land on the expected local times", () => {
  const now = at(18, 10, 7);
  assert.deepEqual(quickDue("30m", now), at(18, 10, 37));
  assert.deepEqual(quickDue("1h", now), at(18, 11, 7));
  assert.deepEqual(quickDue("evening", now), at(18, 18));
  assert.deepEqual(quickDue("tomorrow", now), at(19, 9));
});

test("this evening rolls to tomorrow once it is nearly evening", () => {
  assert.deepEqual(quickDue("evening", at(18, 17, 45)), at(19, 18));
});

test("a typed clock time is today, or tomorrow when it already passed", () => {
  const now = at(18, 14, 0);
  assert.deepEqual(parseClock("16:30", now), at(18, 16, 30));
  assert.deepEqual(parseClock("9:05", now), at(19, 9, 5));
  assert.deepEqual(parseClock("0930", now), at(19, 9, 30));
  assert.equal(parseClock("25:00", now), null);
  assert.equal(parseClock("soon", now), null);
});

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
