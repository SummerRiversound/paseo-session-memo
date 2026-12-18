import assert from "node:assert/strict";
import { test } from "node:test";
import { addItem, openCount, removeItem, removeWorkspace, toggleItem } from "../shared/memo-ops.ts";

test("adding a memo appends a trimmed open item to that workspace only", () => {
  const before: Record<string, { id: string; text: string; done: boolean }[]> = { other: [{ id: "x", text: "keep", done: false }] };
  const after = addItem(before, "ws1", "  reply before 4pm ", "a");
  assert.deepEqual(after.ws1, [{ id: "a", text: "reply before 4pm", done: false }]);
  assert.equal(after.other, before.other);
  assert.equal(before.ws1, undefined, "input is not mutated");
});

test("blank text adds nothing", () => {
  const before = {};
  assert.equal(addItem(before, "ws1", "   ", "a"), before);
});

test("toggling flips done for one item", () => {
  const m = { ws1: [{ id: "a", text: "t", done: false }, { id: "b", text: "u", done: false }] };
  const after = toggleItem(m, "ws1", "a");
  assert.deepEqual(after.ws1.map((i) => i.done), [true, false]);
});

test("removing the last item drops the workspace key", () => {
  const m = { ws1: [{ id: "a", text: "t", done: false }] };
  assert.deepEqual(removeItem(m, "ws1", "a"), {});
});

test("removing a closed workspace drops all its memos", () => {
  const m = { ws1: [{ id: "a", text: "t", done: false }], ws2: [] };
  assert.deepEqual(Object.keys(removeWorkspace(m, "ws1")), ["ws2"]);
});

test("open count ignores done items and missing workspaces", () => {
  assert.equal(openCount([{ id: "a", text: "t", done: true }, { id: "b", text: "u", done: false }]), 1);
  assert.equal(openCount(undefined), 0);
});
