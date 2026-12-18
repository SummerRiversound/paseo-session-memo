// The overview's one source of truth: a query string such as `is:todo due:week -is:done "cache key"`.
// Views, filter chips and the search box all edit this string. Pure; all calendar maths is local time.
import type { MemoItem } from "./memo-ops";

export const ENUM_VALUES = {
  is: ["todo", "done", "note", "closed", "live"],
  due: ["today", "overdue", "week", "none", "any"],
  created: ["today", "week"],
} as const;
export const KEYS = ["is", "due", "created", "project", "session"] as const;
export type Key = (typeof KEYS)[number];

export interface Token {
  /** "text" is free text: matched against the line and its session name. */
  key: Key | "text";
  value: string;
  neg: boolean;
}

export interface Line {
  workspaceId: string;
  item: MemoItem;
  sessionName: string;
  project: string;
  closed: boolean;
}

export const SORTS = ["due", "recent", "openCount", "progress", "name", "manual"] as const;
export type Sort = (typeof SORTS)[number];
export const GROUPS = ["session", "project", "due", "kind", "none"] as const;
export type Group = (typeof GROUPS)[number];

const isKey = (k: string): k is Key => (KEYS as readonly string[]).includes(k);
const enumOk = (k: Key, v: string) => !(k in ENUM_VALUES) || ENUM_VALUES[k as keyof typeof ENUM_VALUES].some((x) => x === v);

const PART = /(-?)(?:([A-Za-z]+):(?:"([^"]*)"?|(\S*))|"([^"]*)"?|(\S+))/g;

export function parseQuery(q: string): Token[] {
  const out: Token[] = [];
  for (const m of q.matchAll(PART)) {
    const [whole, dash, key, quoted, bare, phrase, word] = m;
    const neg = dash === "-";
    if (key !== undefined) {
      const k = key.toLowerCase();
      const raw = quoted ?? bare ?? "";
      const value = k in ENUM_VALUES ? raw.toLowerCase() : raw;
      // An empty value is a token still being typed: kept, but it filters nothing.
      if (isKey(k) && (value === "" || enumOk(k, value))) {
        out.push({ key: k, value, neg });
        continue;
      }
      out.push({ key: "text", value: neg ? whole.slice(1) : whole, neg });
      continue;
    }
    const value = phrase ?? word ?? "";
    if (value) out.push({ key: "text", value, neg });
  }
  return out;
}

function quote(v: string) {
  return /[\s"]/.test(v) ? `"${v.replace(/"/g, "")}"` : v;
}

export function serializeQuery(tokens: readonly Token[]): string {
  return tokens
    .map((t) => `${t.neg ? "-" : ""}${t.key === "text" ? quote(t.value) : `${t.key}:${t.value === "" ? "" : quote(t.value)}`}`)
    .join(" ");
}

export const normalize = (q: string) => serializeQuery(parseQuery(q));

const same = (a: Token, b: Token) => a.key === b.key && a.neg === b.neg && a.value.toLowerCase() === b.value.toLowerCase();

export const hasToken = (tokens: readonly Token[], t: Token) => tokens.some((x) => same(x, t));
export const addToken = (tokens: readonly Token[], t: Token) => (hasToken(tokens, t) ? [...tokens] : [...tokens, t]);
export const removeToken = (tokens: readonly Token[], t: Token) => tokens.filter((x) => !same(x, t));
export const toggleToken = (tokens: readonly Token[], t: Token) => (hasToken(tokens, t) ? removeToken(tokens, t) : addToken(tokens, t));
/** String-level toggle for chips and sidebar rows. */
export const toggleInQuery = (q: string, t: Token) => serializeQuery(toggleToken(parseQuery(q), t));

/** Positive free-text terms, lowercased, for highlighting. */
export const freeTerms = (tokens: readonly Token[]) =>
  tokens.filter((t) => t.key === "text" && !t.neg && t.value).map((t) => t.value.toLowerCase());

// Calendar helpers. The week starts on Monday.
const DAY = 24 * 60 * 60_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
function startOfWeek(now: Date) {
  const s = startOfDay(now);
  return new Date(s.getFullYear(), s.getMonth(), s.getDate() - ((s.getDay() + 6) % 7));
}
const endOfWeek = (now: Date) => {
  const s = startOfWeek(now);
  return new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7);
};
const dayDiff = (iso: string, now: Date) => Math.round((startOfDay(new Date(iso)).getTime() - startOfDay(now).getTime()) / DAY);
const isOverdue = (i: MemoItem, now: Date) => i.kind === "todo" && !i.done && !!i.due && new Date(i.due).getTime() <= now.getTime();

function matches(line: Line, t: Token, now: Date): boolean {
  const { item } = line;
  const v = t.value.toLowerCase();
  switch (t.key) {
    case "is":
      if (v === "todo") return item.kind === "todo" && !item.done;
      if (v === "done") return item.kind === "todo" && item.done;
      if (v === "note") return item.kind === "note";
      if (v === "closed") return line.closed;
      return !line.closed;
    case "due":
      if (v === "none") return !item.due;
      if (!item.due) return false;
      if (v === "any") return true;
      if (v === "overdue") return isOverdue(item, now);
      if (v === "today") return dayDiff(item.due, now) === 0;
      // "This week": due before the week ends, overdue lines included.
      return new Date(item.due).getTime() < endOfWeek(now).getTime();
    case "created":
      if (item.at === undefined) return false;
      return item.at >= (v === "today" ? startOfDay(now) : startOfWeek(now)).getTime();
    case "project":
      return line.project.toLowerCase() === v;
    case "session":
      return line.sessionName.toLowerCase().includes(v);
    case "text":
      return item.text.toLowerCase().includes(v) || line.sessionName.toLowerCase().includes(v);
  }
}

/**
 * Same-key tokens OR together and different keys AND. Free-text words all have to match (AND),
 * as in any search box. Negated tokens each exclude.
 */
export function filterLines(lines: readonly Line[], tokens: readonly Token[], now: Date): Line[] {
  const live = tokens.filter((t) => t.value !== "");
  const byKey = new Map<string, Token[]>();
  for (const t of live) {
    if (t.neg || t.key === "text") continue;
    byKey.set(t.key, [...(byKey.get(t.key) ?? []), t]);
  }
  const words = live.filter((t) => t.key === "text" && !t.neg);
  const negs = live.filter((t) => t.neg);
  return lines.filter(
    (l) =>
      [...byKey.values()].every((ts) => ts.some((t) => matches(l, t, now))) &&
      words.every((t) => matches(l, t, now)) &&
      negs.every((t) => !matches(l, t, now)),
  );
}

type Cmp = (a: Line, b: Line) => number;

function perSession(lines: readonly Line[]) {
  const m = new Map<string, { open: number; done: number; total: number }>();
  for (const { workspaceId, item } of lines) {
    const s = m.get(workspaceId) ?? { open: 0, done: 0, total: 0 };
    if (item.kind === "todo") {
      s.total++;
      if (item.done) s.done++;
      else s.open++;
    }
    m.set(workspaceId, s);
  }
  return m;
}

/** Comparator for present values plus a "missing" test; missing values always sort last. */
function keyed(get: (l: Line) => number | string | undefined): { cmp: Cmp; missing(l: Line): boolean } {
  return {
    missing: (l) => get(l) === undefined,
    cmp: (a, b) => {
      const x = get(a)!;
      const y = get(b)!;
      return typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
    },
  };
}

/**
 * Stable. Session-level sorts (openCount, progress) count over the lines passed in, so sort the
 * full set first and filter afterwards. Missing values (no due, no creation time) stay last in
 * both directions.
 */
export function sortLines(lines: readonly Line[], sort: Sort, _now: Date, dir: "asc" | "desc" = "asc"): Line[] {
  if (sort === "manual") return dir === "asc" ? [...lines] : [...lines].reverse();
  const s = perSession(lines);
  const k =
    sort === "due"
      ? keyed((l) => (l.item.due ? new Date(l.item.due).getTime() : undefined))
      : sort === "recent"
        ? keyed((l) => (l.item.at === undefined ? undefined : -l.item.at))
        : sort === "openCount"
          ? keyed((l) => -s.get(l.workspaceId)!.open)
          : sort === "progress"
            ? keyed((l) => {
                const p = s.get(l.workspaceId)!;
                return p.total ? p.done / p.total : undefined;
              })
            : keyed((l) => l.sessionName.toLowerCase() || undefined);
  const sign = dir === "asc" ? 1 : -1;
  return lines
    .map((l, i) => ({ l, i }))
    .sort((a, b) => {
      const ma = k.missing(a.l);
      const mb = k.missing(b.l);
      if (ma || mb) return ma === mb ? a.i - b.i : ma ? 1 : -1;
      return sign * k.cmp(a.l, b.l) || a.i - b.i;
    })
    .map((x) => x.l);
}

/** Due bucket key: overdue, today, tomorrow, day:YYYY-MM-DD (rest of this week), later, none. */
export function dueBucket(item: MemoItem, now: Date): string {
  if (!item.due) return "none";
  const d = dayDiff(item.due, now);
  if (d < 0 || isOverdue(item, now)) return "overdue";
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  const due = new Date(item.due);
  if (due.getTime() < endOfWeek(now).getTime()) {
    const p = (n: number) => String(n).padStart(2, "0");
    return `day:${due.getFullYear()}-${p(due.getMonth() + 1)}-${p(due.getDate())}`;
  }
  return "later";
}

const kindKey = (i: MemoItem) => (i.kind === "note" ? "note" : i.done ? "done" : "todo");
const FIXED: Partial<Record<Group, string[]>> = { kind: ["todo", "done", "note"] };

export interface LineGroup {
  key: string;
  lines: Line[];
}

/** Groups in a fixed order for due and kind, else in order of first appearance. Keys, not labels. */
export function groupLines(lines: readonly Line[], group: Group, now: Date): LineGroup[] {
  const keyOf: (l: Line) => string =
    group === "session"
      ? (l) => l.workspaceId
      : group === "project"
        ? (l) => l.project
        : group === "due"
          ? (l) => dueBucket(l.item, now)
          : group === "kind"
            ? (l) => kindKey(l.item)
            : () => "all";
  const m = new Map<string, Line[]>();
  for (const l of lines) {
    const k = keyOf(l);
    m.set(k, [...(m.get(k) ?? []), l]);
  }
  const groups = [...m].map(([key, ls]) => ({ key, lines: ls }));
  const rank = (k: string) => {
    if (group === "due") {
      const order = ["overdue", "today", "tomorrow"];
      if (order.includes(k)) return order.indexOf(k);
      if (k.startsWith("day:")) return 3;
      return k === "later" ? 4 : 5;
    }
    return FIXED[group]?.indexOf(k) ?? 0;
  };
  return groups
    .map((g, i) => ({ g, i }))
    .sort((a, b) => rank(a.g.key) - rank(b.g.key) || (group === "due" ? a.g.key.localeCompare(b.g.key) : a.i - b.i))
    .map((x) => x.g);
}

/** [start, end) ranges of every case-insensitive match of any term, merged and sorted. */
export function matchRanges(text: string, terms: readonly string[]): [number, number][] {
  const hay = text.toLowerCase();
  const found: [number, number][] = [];
  for (const term of terms) {
    const t = term.toLowerCase();
    if (!t) continue;
    for (let i = hay.indexOf(t); i !== -1; i = hay.indexOf(t, i + t.length)) found.push([i, i + t.length]);
  }
  found.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const r of found) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}

const LAST_WORD = /(-?)(\S*)$/;

/** Tokens that complete the word being typed at the end of `q`: keys, enum values and projects. */
export function suggest(q: string, projects: readonly string[], limit = 8): string[] {
  const word = (q.match(LAST_WORD)?.[2] ?? "").toLowerCase();
  if (!word) return [];
  const all = [
    ...KEYS.map((k) => `${k}:`),
    ...Object.entries(ENUM_VALUES).flatMap(([k, vs]) => vs.map((v) => `${k}:${v}`)),
    ...projects.map((p) => `project:${quote(p)}`),
  ];
  return all.filter((c) => c.toLowerCase().startsWith(word) && c.toLowerCase() !== word).slice(0, limit);
}

/** Replaces the word being typed with `token`; a full token gets a trailing space. */
export function acceptSuggestion(q: string, token: string) {
  const m = q.match(LAST_WORD)!;
  return `${q.slice(0, q.length - m[0].length)}${m[1]}${token}${token.endsWith(":") ? "" : " "}`;
}
