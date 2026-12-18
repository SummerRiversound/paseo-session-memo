import assert from "node:assert/strict";
import { test } from "node:test";
import { caretOnFirstLine, caretOnLastLine, insertedText, isMultiLinePaste, numbering, parseBlock, splitPaste } from "../shared/blocks.ts";

test("a note's Markdown prefix gives its block type and the body after it", () => {
  assert.deepEqual(parseBlock("# Plan"), { type: "h1", body: "Plan" });
  assert.deepEqual(parseBlock("## Plan"), { type: "h2", body: "Plan" });
  assert.deepEqual(parseBlock("### Plan"), { type: "h3", body: "Plan" });
  assert.deepEqual(parseBlock("12. step"), { type: "numbered", body: "step" });
  assert.deepEqual(parseBlock("> said"), { type: "quote", body: "said" });
  assert.deepEqual(parseBlock("#### deep"), { type: "bullet", body: "#### deep" });
  assert.deepEqual(parseBlock("#tag"), { type: "bullet", body: "#tag" });
  assert.deepEqual(parseBlock("2.5 hours"), { type: "bullet", body: "2.5 hours" });
});

test("numbered lines count from their position, not the typed number", () => {
  const n = (text: string, indent?: number) => ({ kind: "note" as const, text, indent });
  const items = [n("7. a"), n("7. b"), n("1. sub", 1), n("1. sub", 1), n("9. c"), n("plain"), n("5. again")];
  assert.deepEqual(numbering(items), [1, 2, 1, 2, 3, undefined, 1]);
});

test("a todo is never numbered, even with a number in front", () => {
  assert.deepEqual(numbering([{ kind: "todo", text: "1. x" }]), [undefined]);
});

test("pasted lines become one line each, with task and bullet markers read", () => {
  const text = "- [ ] open\n* [x] shipped\n[ ] bare\n\n- bullet\n• dot\n# Head\n3. num\n> q\n  - child\n\t\tgrand\n        deep\r\nlast";
  assert.deepEqual(splitPaste(text), [
    { kind: "todo", text: "open", done: false, indent: 0 },
    { kind: "todo", text: "shipped", done: true, indent: 0 },
    { kind: "todo", text: "bare", done: false, indent: 0 },
    { kind: "note", text: "bullet", done: false, indent: 0 },
    { kind: "note", text: "dot", done: false, indent: 0 },
    { kind: "note", text: "# Head", done: false, indent: 0 },
    { kind: "note", text: "3. num", done: false, indent: 0 },
    { kind: "note", text: "> q", done: false, indent: 0 },
    { kind: "note", text: "child", done: false, indent: 1 },
    { kind: "note", text: "grand", done: false, indent: 2 },
    { kind: "note", text: "deep", done: false, indent: 3 },
    { kind: "note", text: "last", done: false, indent: 0 },
  ]);
});

test("bold text at a line's start is not taken for a bullet", () => {
  assert.equal(splitPaste("**bold** start")[0].text, "**bold** start");
});

test("a paste of several lines is told apart from a typed line break", () => {
  assert.equal(isMultiLinePaste("ab", "a\nb"), false, "Shift+Enter adds one break");
  assert.equal(isMultiLinePaste("", "x\ny"), true);
  assert.equal(isMultiLinePaste("note ", "note x\ny"), true);
  assert.equal(isMultiLinePaste("a", "a bc"), false, "a paste without a break stays one line");
  assert.equal(insertedText("aa", "aaa"), "a");
});

test("the caret is on a line's first line until a break comes before it, and on its last until one comes after", () => {
  assert.equal(caretOnFirstLine("one\ntwo", 3), true);
  assert.equal(caretOnFirstLine("one\ntwo", 4), false);
  assert.equal(caretOnLastLine("one\ntwo", 3), false);
  assert.equal(caretOnLastLine("one\ntwo", 4), true);
  assert.equal(caretOnFirstLine("", 0) && caretOnLastLine("", 0), true);
});
