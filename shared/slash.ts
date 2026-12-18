// The `/` command and `@` due tokens in a memo line.
import { parseWhen, TOMORROW, type When } from "./when.ts";

export interface SlashToken {
  /** Index of the `/`. */
  start: number;
  /** The caret: the token runs up to it. */
  end: number;
  /** What follows the `/`, lower-cased. */
  query: string;
}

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
export function removeToken(text: string, token: { start: number; end: number }): { text: string; caret: number } {
  const before = text.slice(0, token.start);
  let after = text.slice(token.end);
  if ((before === "" || /\s$/.test(before)) && after.startsWith(" ")) after = after.slice(1);
  return { text: before + after, caret: before.length };
}

/** A `/query` that names a due time ("15:30", "내일 9시", "tomorrow"); a bare number is left to the menu ("/1"). */
export function slashDue(query: string, now: Date, locale: string): Date | null {
  return /^\d*$/.test(query.trim()) ? null : parseWhen(query, now, locale).best;
}

export interface AtToken {
  /** Index of the `@`. */
  start: number;
  /** End of the due phrase: the last recognised word, which may be before the caret. */
  end: number;
  parsed: When;
}

/**
 * An `@` the caret has just started a phrase after (at the start or after whitespace), whether or not
 * the phrase names a time yet: the `@` menu opens on it at once, as `/` does. Null for a glued `@`
 * (`a@b.com`), a phrase that starts with a space or crosses a line, and the `@` at `dismissed`.
 */
export function atStart(text: string, caret: number, dismissed?: number | null): { start: number; phrase: string } | null {
  const before = text.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start < 0 || start === dismissed || (start > 0 && !/\s/.test(text[start - 1]))) return null;
  const phrase = before.slice(start + 1);
  return /^\s|[\n\r\t]/.test(phrase) ? null : { start, phrase };
}

// Words that join a due phrase without naming a time: "@friday at 7pm", "@내일 전에".
const FILLERS = ["까지", "전에", "전", "에", "쯤", "by", "at", "on", "before", "until", "till", "due", "around"];

/**
 * The `@due phrase` the caret is in: an `@` at the start or after whitespace, then words up to the
 * caret that name a time. The phrase stops at the last recognised word, and stops growing once two
 * words in a row are not part of it (`@내일 회의 준비` is `@내일`). Null when the phrase names no time
 * (`@다나`, `@here`), for a glued `@` (`a@b.com`), and for the `@` at `dismissed`.
 */
export function atToken(text: string, caret: number, now: Date, locale: string, dismissed?: number | null): AtToken | null {
  const before = text.slice(0, caret);
  const start = before.lastIndexOf("@");
  if (start < 0 || start === dismissed || (start > 0 && !/\s/.test(text[start - 1]))) return null;
  const phrase = before.slice(start + 1);
  if (!phrase || /^\s|[\n\r\t]/.test(phrase)) return null;
  const { spans } = parseWhen(phrase, now, locale);
  let end = 0;
  let gap = 0;
  for (const w of phrase.matchAll(/\S+/g)) {
    const s = w.index!;
    const e = s + w[0].length;
    if (spans.some(([a, b]) => a < e && b > s) || FILLERS.includes(w[0].toLowerCase())) {
      end = e;
      gap = 0;
    } else if (!end || ++gap >= 2) break;
  }
  if (!end) return null;
  const parsed = parseWhen(phrase.slice(0, end), now, locale);
  return parsed.best ? { start, end: start + 1 + end, parsed } : null;
}
