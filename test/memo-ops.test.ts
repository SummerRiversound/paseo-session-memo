import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addItem,
  clearDone,
  editItem,
  type Memos,
  migrateFromV1,
  openCount,
  preview,
  progress,
  removeItem,
  removeWorkspace,
  setDue,
  setKind,
  toggleItem,
} from "../shared/memo-ops.ts";

const note = (id: string, text: string) => ({ id, kind: "note" as const, text, done: false });
const todo = (id: string, text: string, done = false) => ({ id, kind: "todo" as const, text, done });

test("adding a line appends a trimmed item of the chosen kind to that workspace only", () => {
  const before: Memos = { other: [note("x", "keep")] };
  const after = addItem(before, "ws1", "  reply before **4pm** ", "a", "todo");
  assert.deepEqual(after.ws1, [todo("a", "reply before **4pm**")]);
  assert.equal(after.other, before.other);
  assert.equal(before.ws1, undefined, "input is not mutated");
});

test("blank text adds nothing", () => {
  const before: Memos = {};
  assert.equal(addItem(before, "ws1", "   ", "a", "note"), before);
});

test("toggling flips done on a todo and leaves a note alone", () => {
  const m: Memos = { ws1: [todo("a", "t"), note("b", "n")] };
  assert.equal(toggleItem(m, "ws1", "a").ws1[0].done, true);
  assert.equal(toggleItem(m, "ws1", "b").ws1[1].done, false);
});

test("turning a done todo into a note clears done", () => {
  const m: Memos = { ws1: [todo("a", "t", true)] };
  assert.deepEqual(setKind(m, "ws1", "a", "note").ws1, [note("a", "t")]);
});

test("editing to blank text removes the line", () => {
  const m: Memos = { ws1: [note("a", "t"), note("b", "u")] };
  assert.deepEqual(editItem(m, "ws1", "a", " changed ").ws1[0].text, "changed");
  assert.deepEqual(editItem(m, "ws1", "a", "  ").ws1, [note("b", "u")]);
});

test("removing the last line drops the workspace key", () => {
  assert.deepEqual(removeItem({ ws1: [note("a", "t")] }, "ws1", "a"), {});
});

test("removing a closed workspace drops all its lines", () => {
  const m: Memos = { ws1: [note("a", "t")], ws2: [note("b", "u")] };
  assert.deepEqual(Object.keys(removeWorkspace(m, "ws1")), ["ws2"]);
});

test("counts and progress only look at todos", () => {
  const items = [note("n", "n"), todo("a", "a", true), todo("b", "b")];
  assert.equal(openCount(items), 1);
  assert.deepEqual(progress(items), { done: 1, total: 2 });
  assert.equal(openCount(undefined), 0);
});

test("preview is the first line with markdown marks stripped", () => {
  assert.equal(preview([note("a", "**Ship** the `fix` [today](https://x.y)")]), "Ship the fix today");
  assert.equal(preview([]), "");
});

test("v1 memos (todo-only, no kind) migrate to todos with done kept", () => {
  const v1 = { memos: { ws1: [{ id: "a", text: "t", done: true }] } };
  assert.deepEqual(migrateFromV1(v1), { memos: { ws1: [todo("a", "t", true)] } });
  assert.deepEqual(migrateFromV1({}), { memos: {} });
});

test("a due time and reminder attach to todos only, and clearing removes both", () => {
  const m: Memos = { ws1: [todo("a", "t"), note("b", "n")] };
  const set = setDue(m, "ws1", "a", "2026-12-18T07:00:00.000Z", true);
  assert.deepEqual(set.ws1[0], { ...todo("a", "t"), due: "2026-12-18T07:00:00.000Z", remind: true });
  assert.deepEqual(setDue(m, "ws1", "b", "2026-12-18T07:00:00.000Z", true).ws1[1], note("b", "n"));
  assert.deepEqual(setDue(set, "ws1", "a", null, false).ws1[0], todo("a", "t"));
});

test("turning a todo with a due time into a note drops the due time", () => {
  const m: Memos = { ws1: [{ ...todo("a", "t"), due: "2026-12-18T07:00:00.000Z", remind: true }] };
  assert.deepEqual(setKind(m, "ws1", "a", "note").ws1[0], note("a", "t"));
});

test("clearing done keeps notes and open todos, and drops the key when nothing is left", () => {
  const m: Memos = { ws1: [note("n", "n"), todo("a", "a", true), todo("b", "b")], ws2: [todo("c", "c", true)] };
  assert.deepEqual(clearDone(m, "ws1").ws1.map((i) => i.id), ["n", "b"]);
  assert.equal(clearDone(m, "ws2").ws2, undefined);
});

test("a new line records its creation time, and edits, toggles, kind and due changes keep it", () => {
  let m = addItem({}, "ws1", "ship it", "a", "todo", 1234);
  assert.equal(m.ws1[0].at, 1234);
  m = editItem(m, "ws1", "a", "ship it now");
  m = toggleItem(m, "ws1", "a");
  m = setDue(m, "ws1", "a", "2026-12-17T10:00:00.000Z", true);
  m = setKind(m, "ws1", "a", "note");
  m = setKind(m, "ws1", "a", "todo");
  assert.equal(m.ws1[0].at, 1234);
});
