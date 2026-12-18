import assert from "node:assert/strict";
import { test } from "node:test";
import { atStart, atToken, removeToken, slashDue, slashToken } from "../shared/slash.ts";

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

test("a typed clock time or day word is a due time; a bare number is not", () => {
  const now = at(18, 10);
  assert.deepEqual(slashDue("15:30", now, "en"), at(18, 15, 30));
  assert.deepEqual(slashDue("9:00", now, "en"), at(19, 9));
  assert.equal(slashDue("todo", now, "en"), null);
  assert.equal(slashDue("9", now, "en"), null);
  assert.equal(slashDue("1", now, "en"), null);
  assert.equal(slashDue("h1", now, "en"), null);
});

test("a tomorrow word with an hour is that hour tomorrow, in any app language", () => {
  const now = at(18, 22);
  assert.deepEqual(slashDue("tomorrow 9", now, "en"), at(19, 9));
  assert.deepEqual(slashDue("내일 9시", now, "ko"), at(19, 9));
  assert.deepEqual(slashDue("내일9시", now, "ko"), at(19, 9));
  assert.deepEqual(slashDue("demain 14:30", now, "fr"), at(19, 14, 30));
  assert.deepEqual(slashDue("明日 9時", now, "ja"), at(19, 9));
  assert.deepEqual(slashDue("tomorrow", now, "en"), at(19, 9));
  assert.deepEqual(slashDue("tomorrow 25", now, "en"), at(19, 9), "25 is no hour");
});

const NOW = at(18, 10);
const tok = (text: string, caret = text.length, dismissed?: number) => {
  const t = atToken(text, caret, NOW, "ko", dismissed);
  return t && { phrase: text.slice(t.start, t.end), best: t.parsed.best };
};

test("an @ at the start or after a space opens a due phrase", () => {
  assert.deepEqual(tok("@내일 오후 3시"), { phrase: "@내일 오후 3시", best: at(19, 15) });
  assert.deepEqual(tok("회의 @내일 3시"), { phrase: "@내일 3시", best: at(19, 15) });
  assert.deepEqual(tok("call @friday 7pm"), { phrase: "@friday 7pm", best: at(18, 19) });
  assert.deepEqual(tok("@2시간 뒤"), { phrase: "@2시간 뒤", best: at(18, 12) });
  assert.deepEqual(tok("@friday at 7pm"), { phrase: "@friday at 7pm", best: at(18, 19) });
});

test("an @ glued to text, or naming no time, stays plain text", () => {
  assert.equal(tok("mail a@b.com"), null);
  assert.equal(tok("foo@bar"), null);
  assert.equal(tok("@다나"), null);
  assert.equal(tok("@here"), null);
  assert.equal(tok("@todo"), null);
  assert.equal(tok("@"), null);
  assert.equal(tok("@ 내일"), null);
  assert.equal(tok("@다나 내일"), null, "the first word must name a time");
});

test("the phrase ends at its last time word and stops growing after two other words", () => {
  assert.deepEqual(tok("@내일 회의 준비"), { phrase: "@내일", best: at(19, 9) });
  assert.deepEqual(tok("@내일 회의 준비 3시"), { phrase: "@내일", best: at(19, 9) }, "too far to join");
  assert.deepEqual(tok("@내일 회의 3시"), { phrase: "@내일 회의 3시", best: at(19, 15) }, "one word between still joins");
  assert.deepEqual(tok("@내일까지 보내기"), { phrase: "@내일까지", best: at(19, 9) });
  // Only up to the caret.
  assert.deepEqual(tok("@내일 3시 회의", 4), { phrase: "@내일", best: at(19, 9) });
});

test("accepting removes only the phrase, tidying one space", () => {
  const text = "회의 @내일 준비";
  const t = atToken(text, text.length, NOW, "ko")!;
  assert.deepEqual(removeToken(text, t), { text: "회의 준비", caret: 3 });
});

test("an @ dismissed with Escape does not reopen while its phrase grows", () => {
  assert.equal(tok("@내일", 3, 0), null);
  assert.equal(tok("@내일 3시", 6, 0), null);
  assert.notEqual(tok("x @내일", 5, 0), null, "another @ still opens");
});

test("an @ at the start or after a space opens at once, before the phrase names a time", () => {
  assert.deepEqual(atStart("@", 1), { start: 0, phrase: "" });
  assert.deepEqual(atStart("회의 @내", 6), { start: 3, phrase: "내" });
  assert.equal(atStart("mail a@b", 8), null);
  assert.equal(atStart("@ 표시", 2), null);
  assert.equal(atStart("@내일", 3, 0), null);
});
