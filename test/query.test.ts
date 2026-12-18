import assert from "node:assert/strict";
import { test } from "node:test";
import type { MemoItem } from "../shared/memo-ops.ts";
import {
  dueBucket,
  filterLines,
  freeTerms,
  groupLines,
  type Line,
  matchRanges,
  normalize,
  parseQuery,
  serializeQuery,
  sortLines,
  toggleInQuery,
  suggest,
  acceptSuggestion,
} from "../shared/query.ts";

// Thursday 17 Dec 2026, 10:00 local time. The week runs Mon 14 – Sun 20.
const NOW = new Date(2026, 11, 17, 10, 0);
const at = (day: number, h = 12) => new Date(2026, 11, day, h, 0).toISOString();

function line(id: string, over: Partial<MemoItem> = {}, ws: Partial<Line> = {}): Line {
  return {
    workspaceId: "w1",
    sessionName: "CI cache slow",
    project: "api-server",
    closed: false,
    ...ws,
    item: { id, kind: "todo", text: id, done: false, ...over },
  };
}
const ids = (ls: Line[]) => ls.map((l) => l.item.id);
const run = (ls: Line[], q: string) => ids(filterLines(ls, parseQuery(q), NOW));

test("parsing splits known keys, negation, quoted values and free text", () => {
  assert.deepEqual(parseQuery('is:todo -is:done project:"my app" cache'), [
    { key: "is", value: "todo", neg: false },
    { key: "is", value: "done", neg: true },
    { key: "project", value: "my app", neg: false },
    { key: "text", value: "cache", neg: false },
  ]);
});

test("unknown keys and invalid values stay free text", () => {
  assert.deepEqual(parseQuery("foo:bar is:weird http://x.dev"), [
    { key: "text", value: "foo:bar", neg: false },
    { key: "text", value: "is:weird", neg: false },
    { key: "text", value: "http://x.dev", neg: false },
  ]);
});

test("a quoted phrase is one free-text term and enum values ignore case", () => {
  assert.deepEqual(parseQuery('"lock file" DUE:Today'), [
    { key: "text", value: "lock file", neg: false },
    { key: "due", value: "today", neg: false },
  ]);
});

test("serializing round-trips and quotes values with spaces", () => {
  const q = 'is:todo -due:none project:"my app" "two words" word';
  assert.equal(serializeQuery(parseQuery(q)), q);
  assert.equal(normalize("  is:todo    cache  "), "is:todo cache");
});

test("toggling a token adds it once and removes it on the second toggle", () => {
  const on = toggleInQuery("cache", { key: "project", value: "infra", neg: false });
  assert.equal(on, "cache project:infra");
  assert.equal(toggleInQuery(on, { key: "project", value: "INFRA", neg: false }), "cache");
});

test("a key typed without a value yet filters nothing", () => {
  const ls = [line("a"), line("b", { kind: "note" })];
  assert.deepEqual(run(ls, "project:"), ["a", "b"]);
});

test("is: filters open todos, done todos, notes and session state", () => {
  const ls = [
    line("open"),
    line("done", { done: true }),
    line("note", { kind: "note" }),
    line("gone", {}, { closed: true }),
  ];
  assert.deepEqual(run(ls, "is:todo"), ["open", "gone"]);
  assert.deepEqual(run(ls, "is:done"), ["done"]);
  assert.deepEqual(run(ls, "is:note"), ["note"]);
  assert.deepEqual(run(ls, "is:closed"), ["gone"]);
  assert.deepEqual(run(ls, "is:live -is:done"), ["open", "note"]);
});

test("same-key tokens OR together and different keys AND", () => {
  const ls = [
    line("a", {}, { project: "api" }),
    line("b", { kind: "note" }, { project: "api" }),
    line("c", {}, { project: "web" }),
    line("d", {}, { project: "infra" }),
  ];
  assert.deepEqual(run(ls, "project:api project:web"), ["a", "b", "c"]);
  assert.deepEqual(run(ls, "project:api project:web is:todo"), ["a", "c"]);
});

test("due: today, overdue, this week, none and any", () => {
  const ls = [
    line("past", { due: at(16) }),
    line("earlier-today", { due: new Date(2026, 11, 17, 8).toISOString() }),
    line("today", { due: at(17, 15) }),
    line("sunday", { due: at(20, 23) }),
    line("next-monday", { due: at(21, 9) }),
    line("none"),
    line("done-past", { due: at(15), done: true }),
  ];
  assert.deepEqual(run(ls, "due:today"), ["earlier-today", "today"]);
  assert.deepEqual(run(ls, "due:overdue"), ["past", "earlier-today"]);
  assert.deepEqual(run(ls, "due:week"), ["past", "earlier-today", "today", "sunday", "done-past"]);
  assert.deepEqual(run(ls, "due:none"), ["none"]);
  assert.equal(run(ls, "due:any").length, 6);
});

test("created: uses the creation time and skips lines without one", () => {
  const ls = [
    line("today", { at: new Date(2026, 11, 17, 9).getTime() }),
    line("monday", { at: new Date(2026, 11, 14, 9).getTime() }),
    line("last-week", { at: new Date(2026, 11, 13, 9).getTime() }),
    line("old"),
  ];
  assert.deepEqual(run(ls, "created:today"), ["today"]);
  assert.deepEqual(run(ls, "created:week"), ["today", "monday"]);
});

test("free text matches the line or the session name, case-insensitively, every word", () => {
  const ls = [
    line("Cache key", {}, { sessionName: "x" }),
    line("other", {}, { sessionName: "Cache work" }),
    line("nothing", {}, { sessionName: "x" }),
  ];
  assert.deepEqual(run(ls, "CACHE"), ["Cache key", "other"]);
  assert.deepEqual(run(ls, "cache key"), ["Cache key"]);
  assert.deepEqual(run(ls, "-cache"), ["nothing"]);
  assert.deepEqual(run(ls, "session:work"), ["other"]);
});

test("sorting by due puts soonest first and lines without due last, both directions", () => {
  const ls = [line("none"), line("late", { due: at(19) }), line("soon", { due: at(18) }), line("none2")];
  assert.deepEqual(ids(sortLines(ls, "due", NOW)), ["soon", "late", "none", "none2"]);
  assert.deepEqual(ids(sortLines(ls, "due", NOW, "desc")), ["late", "soon", "none", "none2"]);
});

test("sorting by recent puts newest first and lines without a creation time last", () => {
  const ls = [line("old", { at: 1 }), line("none"), line("new", { at: 5 })];
  assert.deepEqual(ids(sortLines(ls, "recent", NOW)), ["new", "old", "none"]);
});

test("sorting by open count puts sessions with most open todos first, keeping their order", () => {
  const ls = [
    line("a1", {}, { workspaceId: "a" }),
    line("b1", {}, { workspaceId: "b" }),
    line("b2", {}, { workspaceId: "b" }),
    line("a2", { done: true }, { workspaceId: "a" }),
  ];
  assert.deepEqual(ids(sortLines(ls, "openCount", NOW)), ["b1", "b2", "a1", "a2"]);
});

test("sorting by progress puts the least done first and sessions without todos last", () => {
  const ls = [
    line("full", { done: true }, { workspaceId: "full" }),
    line("note", { kind: "note" }, { workspaceId: "notes" }),
    line("half1", { done: true }, { workspaceId: "half" }),
    line("half2", {}, { workspaceId: "half" }),
  ];
  assert.deepEqual(ids(sortLines(ls, "progress", NOW)), ["half1", "half2", "full", "note"]);
});

test("sorting by name orders sessions alphabetically; manual keeps stored order", () => {
  const ls = [line("z", {}, { sessionName: "zeta" }), line("a", {}, { sessionName: "Alpha" }), line("m", {}, { sessionName: "mid" })];
  assert.deepEqual(ids(sortLines(ls, "name", NOW)), ["a", "m", "z"]);
  assert.deepEqual(ids(sortLines(ls, "manual", NOW)), ["z", "a", "m"]);
});

test("due grouping goes overdue, today, tomorrow, rest of the week by day, later, no due", () => {
  const ls = [
    line("none"),
    line("next-week", { due: at(22) }),
    line("sat", { due: at(19) }),
    line("tomorrow", { due: at(18) }),
    line("past", { due: at(16) }),
    line("today", { due: at(17, 18) }),
    line("sun", { due: at(20) }),
  ];
  assert.deepEqual(
    groupLines(ls, "due", NOW).map((g) => [g.key, ids(g.lines)]),
    [
      ["overdue", ["past"]],
      ["today", ["today"]],
      ["tomorrow", ["tomorrow"]],
      ["day:2026-12-19", ["sat"]],
      ["day:2026-12-20", ["sun"]],
      ["later", ["next-week"]],
      ["none", ["none"]],
    ],
  );
});

test("on Sunday the next day is tomorrow even though it starts a new week", () => {
  const sunday = new Date(2026, 11, 20, 10);
  assert.equal(dueBucket({ id: "x", kind: "todo", text: "", done: false, due: at(21) }, sunday), "tomorrow");
  assert.equal(dueBucket({ id: "x", kind: "todo", text: "", done: false, due: at(22) }, sunday), "later");
});

test("kind grouping orders todo, done, note; session grouping keeps first appearance", () => {
  const ls = [line("n", { kind: "note" }, { workspaceId: "b" }), line("d", { done: true }), line("t", {}, { workspaceId: "b" })];
  assert.deepEqual(groupLines(ls, "kind", NOW).map((g) => g.key), ["todo", "done", "note"]);
  assert.deepEqual(groupLines(ls, "session", NOW).map((g) => g.key), ["b", "w1"]);
  assert.deepEqual(groupLines(ls, "none", NOW).map((g) => g.lines.length), [3]);
});

test("match ranges cover every case-insensitive hit, merged", () => {
  assert.deepEqual(matchRanges("Cache the cache", ["cache"]), [[0, 5], [10, 15]]);
  assert.deepEqual(matchRanges("lockfile", ["lock", "kfi"]), [[0, 6]]);
  assert.deepEqual(matchRanges("abc", []), []);
  assert.deepEqual(freeTerms(parseQuery("is:todo Cache -skip")), ["cache"]);
});

test("suggestions complete a key, its values and known projects for the last word", () => {
  assert.deepEqual(suggest("cache du", []), ["due:", "due:today", "due:overdue", "due:week", "due:none", "due:any"]);
  assert.deepEqual(suggest("project:", ["api", "my app"]), ["project:api", 'project:"my app"']);
  assert.deepEqual(suggest("cache ", ["api"]), []);
  assert.deepEqual(suggest("due:today", []), []);
});

test("accepting a suggestion replaces the last word and keeps its negation", () => {
  assert.equal(acceptSuggestion("cache -is:d", "is:done"), "cache -is:done ");
  assert.equal(acceptSuggestion("pro", "project:"), "project:");
});
