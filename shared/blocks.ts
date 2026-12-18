// Line types written as Markdown prefixes inside a note's text ("# ", "1. ", "> "), so older plugin
// versions, which validate `kind` as note|todo, still load the document.
import type { MemoItem, MemoKind } from "./memo-ops";

export const BLOCKS = ["bullet", "h1", "h2", "h3", "numbered", "quote"] as const;
export type BlockType = (typeof BLOCKS)[number];
/** What a line can be turned into: a block type or a todo. */
export type LineType = BlockType | "todo";

const PREFIX = /^(?:(#{1,3}) |(\d+)\. |(>) )/;
const HEADINGS = ["h1", "h2", "h3"] as const;

export function parseBlock(text: string): { type: BlockType; body: string } {
  const m = PREFIX.exec(text);
  if (!m) return { type: "bullet", body: text };
  const body = text.slice(m[0].length);
  if (m[1]) return { type: HEADINGS[m[1].length - 1], body };
  return { type: m[2] ? "numbered" : "quote", body };
}

export const blockPrefix = (type: BlockType) =>
  type === "bullet" ? "" : type === "numbered" ? "1. " : type === "quote" ? "> " : `${"#".repeat(Number(type[1]))} `;

/** The line's type: todos ignore prefixes. */
export const lineType = (item: Pick<MemoItem, "kind" | "text">): LineType =>
  item.kind === "todo" ? "todo" : parseBlock(item.text).type;

export const MAX_INDENT = 3;
export const clampIndent = (n: number) => Math.max(0, Math.min(MAX_INDENT, Math.round(n)));

/**
 * The number each numbered note shows, from its position: consecutive numbered lines at one indent
 * count 1, 2, 3…; deeper lines in between do not break the count, any other line at that indent does.
 */
export function numbering(items: readonly Pick<MemoItem, "kind" | "text" | "indent">[]): (number | undefined)[] {
  const last: (number | undefined)[] = [];
  return items.map((item) => {
    const d = item.indent ?? 0;
    last.length = d + 1;
    const n = lineType(item) === "numbered" ? (last[d] ?? 0) + 1 : undefined;
    last[d] = n;
    return n;
  });
}

export interface Pasted {
  kind: MemoKind;
  text: string;
  done: boolean;
  indent: number;
}

const TASK = /^(?:[-*]\s+)?\[([ xX]?)\]\s+/;
const BULLET = /^[-*•]\s+/;

/** One line per non-empty pasted line, with Markdown task and bullet markers read and stripped. */
export function splitPaste(text: string): Pasted[] {
  return text.split(/\r?\n/).flatMap((raw): Pasted[] => {
    const lead = /^[ \t]*/.exec(raw)![0];
    const line = raw.slice(lead.length).trimEnd();
    if (!line) return [];
    const indent = clampIndent(lead.split("\t").length - 1 + Math.floor(lead.replace(/\t/g, "").length / 2));
    const task = TASK.exec(line);
    if (task) return [{ kind: "todo", text: line.slice(task[0].length), done: task[1] !== " " && task[1] !== "", indent }];
    return [{ kind: "note", text: line.replace(BULLET, ""), done: false, indent }];
  });
}

/** The text one change put in: what differs between `prev` and `next` after their common ends. */
export function insertedText(prev: string, next: string) {
  let a = 0;
  while (a < prev.length && a < next.length && prev[a] === next[a]) a++;
  let b = 0;
  while (b < prev.length - a && b < next.length - a && prev[prev.length - 1 - b] === next[next.length - 1 - b]) b++;
  return next.slice(a, next.length - b);
}

/** A paste of several lines, as opposed to one typed character or a Shift+Enter break. */
export const isMultiLinePaste = (prev: string, next: string) => {
  const added = insertedText(prev, next);
  return added.length > 1 && added.includes("\n");
};

/** No line break before the caret: ↑ leaves the line here. */
export const caretOnFirstLine = (text: string, pos: number) => !text.slice(0, pos).includes("\n");
/** No line break after the caret: ↓ leaves the line here. */
export const caretOnLastLine = (text: string, pos: number) => !text.slice(pos).includes("\n");
