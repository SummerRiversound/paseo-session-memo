import assert from "node:assert/strict";
import { test } from "node:test";
import { parseDueQuery, removeToken, slashToken } from "../shared/slash.ts";

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

test("a slash at the start of the line opens a command", () => {
  assert.deepEqual(slashToken("/tod", 4), { start: 0, end: 4, query: "tod" });
  assert.deepEqual(slashToken("/", 1), { start: 0, end: 1, query: "" });
});

test("a slash after a space, tab or line break opens a command", () => {
  assert.deepEqual(slashToken("buy milk /due", 13), { start: 9, end: 13, query: "due" });
  assert.deepEqual(slashToken("a\t/h1", 5), { start: 2, end: 5, query: "h1" });
  assert.deepEqual(slashToken("a\n/q", 4), { start: 2, end: 4, query: "q" });
});

test("the command runs from the slash to the caret, not to the end of the text", () => {
  assert.deepEqual(slashToken("x /to rest", 5), { start: 2, end: 5, query: "to" });
});

test("a slash glued to other characters is plain text", () => {
  assert.equal(slashToken("src/foo", 7), null);
  assert.equal(slashToken("see https://x.dev/a", 19), null);
  assert.equal(slashToken("due 12/20", 9), null);
  assert.equal(slashToken("and/or", 6), null);
});

test("whitespace after the slash ends the command", () => {
  assert.equal(slashToken("/todo buy", 9), null);
  assert.equal(slashToken("/a\nb", 4), null);
  assert.equal(slashToken("no slash here", 5), null);
});

test("a tomorrow word may take one space before its time", () => {
  assert.deepEqual(slashToken("call /tomorrow 9", 16), { start: 5, end: 16, query: "tomorrow 9" });
  assert.deepEqual(slashToken("/내일 9시", 6), { start: 0, end: 6, query: "내일 9시" });
  assert.deepEqual(slashToken("/내일 ", 4), { start: 0, end: 4, query: "내일 " });
  assert.equal(slashToken("/tomorrow 9 x", 13), null);
  assert.equal(slashToken("/later 9", 8), null);
});

test("removing the command keeps the rest of the line and puts the caret where it was", () => {
  assert.deepEqual(removeToken("/todo", slashToken("/todo", 5)!), { text: "", caret: 0 });
  assert.deepEqual(removeToken("buy /due milk", slashToken("buy /due milk", 8)!), { text: "buy milk", caret: 4 });
  assert.deepEqual(removeToken("buy milk /due", slashToken("buy milk /due", 13)!), { text: "buy milk ", caret: 9 });
  assert.deepEqual(removeToken("/h1 title", slashToken("/h1 title", 3)!), { text: "title", caret: 0 });
});

test("a typed clock time is a due time", () => {
  const now = at(18, 10);
  assert.deepEqual(parseDueQuery("15:30", now), at(18, 15, 30));
  assert.deepEqual(parseDueQuery("9:00", now), at(19, 9));
  assert.equal(parseDueQuery("todo", now), null);
  assert.equal(parseDueQuery("9", now), null);
});

test("a tomorrow word with an hour is that hour tomorrow, in any app language", () => {
  const now = at(18, 22);
  assert.deepEqual(parseDueQuery("tomorrow 9", now), at(19, 9));
  assert.deepEqual(parseDueQuery("내일 9시", now), at(19, 9));
  assert.deepEqual(parseDueQuery("내일9시", now), at(19, 9));
  assert.deepEqual(parseDueQuery("demain 14:30", now), at(19, 14, 30));
  assert.deepEqual(parseDueQuery("明日 9時", now), at(19, 9));
  assert.equal(parseDueQuery("tomorrow", now), null);
  assert.equal(parseDueQuery("tomorrow 25", now), null);
});
