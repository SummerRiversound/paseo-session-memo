// The `/` command token in a memo line, and due times typed into it.
import { parseClock } from "./due.ts";

export interface SlashToken {
  /** Index of the `/`. */
  start: number;
  /** The caret: the token runs up to it. */
  end: number;
  /** What follows the `/`, lower-cased. */
  query: string;
}

/** "Tomorrow" in the app languages, so `/내일 9` or `/demain 9` read as a due time. */
export const TOMORROW = ["tomorrow", "tmr", "내일", "明日", "明天", "mañana", "manana", "amanhã", "amanha", "morgen", "demain"];

// The tomorrow word, one optional space, then an hour with optional minutes and an hour mark (시, 時, 点, h).
const TOMORROW_TIME = /^(\S+?) ?(\d{1,2})(?::(\d{2}))?(?:시|時|点|h)?$/;
// While typing: the tomorrow word, one space and the start of a time.
const TOMORROW_TYPING = /^(\S+) [\d:시時点h]*$/;

/**
 * The `/query` the caret is in: a `/` at the start of the text or right after whitespace, up to the
 * caret, with no whitespace inside except the one space of "tomorrow 9". A `/` glued to other
 * characters (`src/foo`, `https://x`, `12/20`) is not a command.
 */
export function slashToken(text: string, caret: number, words = TOMORROW): SlashToken | null {
  const before = text.slice(0, caret);
  const start = before.lastIndexOf("/");
  if (start < 0 || (start > 0 && !/\s/.test(text[start - 1]))) return null;
  const query = before.slice(start + 1).toLowerCase();
  if (/[\t\n\r/]/.test(query)) return null;
  if (query.includes(" ")) {
    const m = TOMORROW_TYPING.exec(query);
    if (!m || !words.includes(m[1])) return null;
  }
  return { start, end: caret, query };
}

/** `text` without the token; drops one space next to it when that would leave a double or leading space. */
export function removeToken(text: string, token: SlashToken): { text: string; caret: number } {
  const before = text.slice(0, token.start);
  let after = text.slice(token.end);
  if ((before === "" || /\s$/.test(before)) && after.startsWith(" ")) after = after.slice(1);
  return { text: before + after, caret: before.length };
}

/** A query that names a due time: "15:30", "930", or a tomorrow word with an hour ("tomorrow 9", "내일 9시"). */
export function parseDueQuery(query: string, now: Date, words = TOMORROW): Date | null {
  const q = query.trim().toLowerCase();
  const m = TOMORROW_TIME.exec(q);
  if (m && words.includes(m[1])) {
    const h = Number(m[2]);
    const min = Number(m[3] ?? 0);
    if (h > 23 || min > 59) return null;
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, h, min);
  }
  return parseClock(q, now);
}
