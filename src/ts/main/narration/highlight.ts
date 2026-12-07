/**
 * Sentence-level read-along (PRD-014). Finds the displayed text of a spoken
 * sentence inside a root element and marks it with the CSS Custom Highlight
 * API. Code, tables, scripts and math are skipped: they are announced, not
 * highlighted. Where the API is missing nothing is marked.
 */
const EXEMPT = 'pre, code, table, script, style, .math, .arithmatex, [data-say]';

interface Mapped {
  text: string;
  /** For each character of `text`, its text node and offset. */
  map: Array<{ node: Text; offset: number }>;
}

function collect(root: Element): Mapped {
  const walker = root.ownerDocument.createTreeWalker(root, 4 /* SHOW_TEXT */);
  let text = '';
  const map: Mapped['map'] = [];
  let prevSpace = true;
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    if (n.parentElement?.closest(EXEMPT)) continue;
    const v = n.nodeValue ?? '';
    for (let i = 0; i < v.length; i++) {
      const space = /\s/.test(v[i] as string);
      if (space && prevSpace) continue;
      text += space ? ' ' : (v[i] as string);
      map.push({ node: n, offset: i });
      prevSpace = space;
    }
  }
  return { text, map };
}

const norm = (s: string) => s.replace(/\s+/g, ' ').trim();

/** The DOM range holding `sentence`, or null when it is not displayed verbatim. */
export function findSentenceRange(root: Element, sentence: string): Range | null {
  const target = norm(sentence).replace(/[.!?]+$/, '');
  if (!target) return null;
  const { text, map } = collect(root);
  const at = text.indexOf(target);
  if (at < 0) return null;
  const a = map[at];
  const b = map[at + target.length - 1];
  if (!a || !b) return null;
  const r = root.ownerDocument.createRange();
  r.setStart(a.node, a.offset);
  r.setEnd(b.node, b.offset + 1);
  return r;
}

interface HighlightRegistry {
  set(name: string, h: unknown): void;
  delete(name: string): void;
}

export const HIGHLIGHT_NAME = 'sf-read-along';

/** Mark `sentence` under `root`; returns false when nothing was marked. */
export function markSentence(
  root: Element,
  sentence: string | null,
  registry: HighlightRegistry | undefined = (globalThis as unknown as { CSS?: { highlights?: HighlightRegistry } }).CSS
    ?.highlights,
  HighlightCtor: (new (...r: Range[]) => unknown) | undefined = (
    globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }
  ).Highlight,
): boolean {
  if (!registry || !HighlightCtor) return false;
  registry.delete(HIGHLIGHT_NAME);
  if (!sentence) return false;
  const range = findSentenceRange(root, sentence);
  if (!range) return false;
  registry.set(HIGHLIGHT_NAME, new HighlightCtor(range));
  return true;
}
