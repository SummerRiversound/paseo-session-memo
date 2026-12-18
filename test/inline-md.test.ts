import assert from "node:assert/strict";
import { test } from "node:test";
import { parseInline } from "../shared/inline-md.ts";

test("plain text stays one text run", () => {
  assert.deepEqual(parseInline("just text"), [{ type: "text", text: "just text" }]);
});

test("bold, italic, code and links become their own runs", () => {
  assert.deepEqual(parseInline("**Ship** the `fix` *now* via [PR](https://x.y/1)"), [
    { type: "bold", text: "Ship" },
    { type: "text", text: " the " },
    { type: "code", text: "fix" },
    { type: "text", text: " " },
    { type: "italic", text: "now" },
    { type: "text", text: " via " },
    { type: "link", text: "PR", href: "https://x.y/1" },
  ]);
});

test("bare urls are links; trailing punctuation stays text", () => {
  assert.deepEqual(parseInline("see https://a.b/c."), [
    { type: "text", text: "see " },
    { type: "link", text: "https://a.b/c", href: "https://a.b/c" },
    { type: "text", text: "." },
  ]);
});

test("non-http link targets are not clickable", () => {
  assert.deepEqual(parseInline("[x](javascript:alert(1))"), [{ type: "text", text: "[x](javascript:alert(1))" }]);
});

test("unclosed marks are literal", () => {
  assert.deepEqual(parseInline("a **b"), [{ type: "text", text: "a **b" }]);
});
