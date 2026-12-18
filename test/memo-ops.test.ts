import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addItem,
  clearDone,
  editItem,
  insertItem,
  joinLines,
  type Memos,
  mergeLines,
  migrateFromV1,
  newItem,
  openCount,
  preview,
  progress,
  removeItem,
  removeWorkspace,
  setBlock,
  setDue,
  setIndent,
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

test("a line keeps the breaks typed inside it and trims only its ends", () => {
  const m = addItem({}, "ws1", "  first\nsecond  \n", "a", "note");
  assert.equal(m.ws1[0].text, "first\nsecond");
  assert.equal(editItem(m, "ws1", "a", " x\n y ").ws1[0].text, "x\n y");
});

test("the preview is the first row of the first line, without its block prefix", () => {
  assert.equal(preview([note("a", "# **Plan**\nmore")]), "Plan");
  assert.equal(preview([note("a", "1. step")]), "step");
});

test("setBlock writes the prefix, and a todo turns into a note and back", () => {
  let m: Memos = { ws1: [{ ...todo("a", "ship", true), due: "2026-01-01T00:00:00.000Z", remind: true, at: 5, indent: 2 }] };
  m = setBlock(m, "ws1", "a", "h2");
  assert.deepEqual(m.ws1[0], { id: "a", kind: "note", text: "## ship", done: false, at: 5, indent: 2 });
  m = setBlock(m, "ws1", "a", "quote");
  assert.equal(m.ws1[0].text, "> ship");
  m = setBlock(m, "ws1", "a", "numbered");
  assert.equal(m.ws1[0].text, "1. ship");
  m = setBlock(m, "ws1", "a", "bullet");
  assert.equal(m.ws1[0].text, "ship");
  m = setBlock(setBlock(m, "ws1", "a", "h1"), "ws1", "a", "todo");
  assert.deepEqual(m.ws1[0], { id: "a", kind: "todo", text: "ship", done: false, at: 5, indent: 2 });
});

test("setIndent clamps to 0-3 and drops the field at 0", () => {
  let m: Memos = { ws1: [note("a", "x")] };
  m = setIndent(m, "ws1", "a", 5);
  assert.equal(m.ws1[0].indent, 3);
  m = setIndent(m, "ws1", "a", -1);
  assert.deepEqual(m.ws1[0], note("a", "x"));
  assert.equal(addItem({}, "ws1", "y", "b", "note", undefined, { indent: 9 }).ws1[0].indent, 3);
});

test("every edit keeps a line's indent and creation time", () => {
  const base = { ...todo("a", "t"), at: 7, indent: 1 };
  const m: Memos = { ws1: [base] };
  const kept = (x: Memos) => assert.deepEqual([x.ws1[0].at, x.ws1[0].indent], [7, 1]);
  kept(toggleItem(m, "ws1", "a"));
  kept(setKind(m, "ws1", "a", "note"));
  kept(setDue(m, "ws1", "a", "2026-01-01T00:00:00.000Z", true));
  kept(editItem(m, "ws1", "a", "new"));
  kept(setBlock(m, "ws1", "a", "h1"));
  kept(clearDone(m, "ws1"));
});

test("a pasted done todo is added done; a note is never added done", () => {
  assert.equal(addItem({}, "ws1", "x", "a", "todo", 1, { done: true }).ws1[0].done, true);
  assert.equal(addItem({}, "ws1", "x", "a", "note", 1, { done: true }).ws1[0].done, false);
});

test("merging a line into another appends its body without the block prefix and drops it", () => {
  const m: Memos = { ws1: [note("a", "# Plan"), note("b", "> quoted"), note("c", "after")] };
  const after = mergeLines(m, "ws1", "a", "b", "> quoted");
  assert.deepEqual(after.ws1, [note("a", "# Planquoted"), note("c", "after")]);
  assert.equal(joinLines(m.ws1[0], m.ws1[1], "> quoted"), "# Planquoted");
});

test("merging uses the line's current draft and keeps the target's kind, even a finished todo", () => {
  const m: Memos = { ws1: [todo("a", "ship", true), note("b", "old")] };
  assert.deepEqual(mergeLines(m, "ws1", "a", "b", " it").ws1, [todo("a", "ship it", true)]);
  const n: Memos = { ws1: [note("a", "note"), todo("b", "# not a heading")] };
  assert.deepEqual(mergeLines(n, "ws1", "a", "b", "# not a heading").ws1, [note("a", "note# not a heading")]);
});

test("merging with a missing line changes nothing", () => {
  const m: Memos = { ws1: [note("a", "x")] };
  assert.equal(mergeLines(m, "ws1", "a", "gone", "y"), m);
});

test("inserting a line puts it right after the given line, first for null, last when that line is gone", () => {
  const memos: Memos = { ws: [note("a", "one"), note("b", "two")] };
  const ids = (m: Memos) => m.ws.map((i) => i.id);
  assert.deepEqual(ids(insertItem(memos, "ws", "a", newItem("mid", "n", "note"))), ["a", "n", "b"]);
  assert.deepEqual(ids(insertItem(memos, "ws", null, newItem("top", "n", "note"))), ["n", "a", "b"]);
  assert.deepEqual(ids(insertItem(memos, "ws", "gone", newItem("end", "n", "note"))), ["a", "b", "n"]);
  assert.deepEqual(insertItem({}, "ws", null, newItem(" x ", "n", "todo", undefined, { indent: 2 })).ws, [{ ...todo("n", "x"), indent: 2 }]);
});

test("inserting a blank line changes nothing", () => {
  const memos: Memos = { ws: [note("a", "one")] };
  assert.equal(insertItem(memos, "ws", "a", newItem("  ", "n", "note")), memos);
});

test("an early reminder is kept by every edit that keeps the due time, and goes with it", () => {
  const due = "2026-12-18T07:00:00.000Z";
  let m = setDue({ ws1: [todo("a", "t")] }, "ws1", "a", due, true, 10);
  assert.deepEqual(m.ws1[0], { ...todo("a", "t"), due, remind: true, remindBefore: 10 });
  const kept = (x: Memos) => assert.equal(x.ws1[0].remindBefore, 10);
  kept(toggleItem(m, "ws1", "a"));
  kept(editItem(m, "ws1", "a", "new"));
  kept(setIndent(m, "ws1", "a", 1));
  kept(setKind(m, "ws1", "a", "todo"));
  kept(setBlock(m, "ws1", "a", "todo"));
  // Moving the due time or toggling the bell keeps it unless a new one is given.
  kept(setDue(m, "ws1", "a", "2026-12-19T07:00:00.000Z", false));
  assert.equal(setDue(m, "ws1", "a", due, true, 0).ws1[0].remindBefore, undefined);
  assert.equal(setDue(m, "ws1", "a", null, false).ws1[0].remindBefore, undefined);
  assert.equal(setBlock(m, "ws1", "a", "bullet").ws1[0].remindBefore, undefined);
  m = setKind(m, "ws1", "a", "note");
  assert.equal(m.ws1[0].remindBefore, undefined);
});
