// Inline Markdown for one memo line: **bold**, *italic* / _italic_, `code`, [text](http..), bare http urls.
// Block syntax (headings, lists, tables) is out of scope: a memo line is one line.
export type Run =
  | { type: "text" | "bold" | "italic" | "code"; text: string }
  | { type: "link"; text: string; href: string };

const TOKEN =
  /\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s]*[^\s.,;:!?)\]])/g;

export function parseInline(line: string): Run[] {
  const runs: Run[] = [];
  let last = 0;
  const text = (t: string) => {
    if (!t) return;
    const prev = runs[runs.length - 1];
    if (prev?.type === "text") prev.text += t;
    else runs.push({ type: "text", text: t });
  };
  for (const m of line.matchAll(TOKEN)) {
    text(line.slice(last, m.index));
    const [, bold, it1, it2, code, label, href, url] = m;
    if (bold) runs.push({ type: "bold", text: bold });
    else if (it1 ?? it2) runs.push({ type: "italic", text: (it1 ?? it2)! });
    else if (code) runs.push({ type: "code", text: code });
    else if (label) runs.push({ type: "link", text: label, href: href! });
    else runs.push({ type: "link", text: url!, href: url! });
    last = m.index! + m[0].length;
  }
  text(line.slice(last));
  return runs;
}
