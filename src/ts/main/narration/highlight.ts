/**
 * Sentence-level read-along (PRD-014). Finds the displayed text of a spoken
 * sentence inside a root element and marks it with the CSS Custom Highlight
 * API. Code, tables, scripts and math are skipped: they are announced, not
 * highlighted. Where the API is missing nothing is marked.
 */
import type { Segment } from './types';

const EXEMPT = 'pre, code, table, script, style, .math, .arithmatex, [data-say]';

interface Mapped {
  text: string;
  /** For each character of `text`, its text node and offset. */
  map: Array<{ node: Text; offset: number }>;
}

function collect(root: Element): Mapped {
  const walker = root.ownerDocument.createTreeWalker(root, 5 /* SHOW_ELEMENT | SHOW_TEXT */);
  let text = '';
  const map: Mapped['map'] = [];
  let prevSpace = true;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeName === 'BR') {
      // A line break separates words. The space is never the first or last
      // character of a match, so it can borrow the previous position.
      const last = map[map.length - 1];
      if (!prevSpace && last) {
        text += ' ';
        map.push(last);
        prevSpace = true;
      }
      continue;
    }
    if (node.nodeType !== 3 /* TEXT_NODE */ || node.parentElement?.closest(EXEMPT)) continue;
    const n = node as Text;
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
export const WORD_HIGHLIGHT_NAME = 'sf-read-word';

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
  registry.delete(WORD_HIGHLIGHT_NAME);
  if (!sentence) return false;
  const range = findSentenceRange(root, sentence);
  if (!range) return false;
  registry.set(HIGHLIGHT_NAME, new HighlightCtor(range));
  return true;
}

/** Mark characters `from` to `to` of `sentence`, over the sentence mark. */
export function markWord(
  root: Element,
  sentence: string,
  from: number,
  to: number,
  registry: HighlightRegistry | undefined = (globalThis as unknown as { CSS?: { highlights?: HighlightRegistry } }).CSS
    ?.highlights,
  HighlightCtor: (new (...r: Range[]) => unknown) | undefined = (
    globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }
  ).Highlight,
): boolean {
  if (!registry || !HighlightCtor) return false;
  registry.delete(WORD_HIGHLIGHT_NAME);
  const { text, map } = collect(root);
  const at = text.indexOf(norm(sentence).replace(/[.!?]+$/, ''));
  const a = map[at + from];
  // Punctuation the splitter added may not be on screen.
  const b = map[at + Math.min(to, norm(sentence).replace(/[.!?]+$/, '').length) - 1];
  if (at < 0 || !a || !b) return false;
  const range = root.ownerDocument.createRange();
  range.setStart(a.node, a.offset);
  range.setEnd(b.node, b.offset + 1);
  registry.set(WORD_HIGHLIGHT_NAME, new HighlightCtor(range));
  return true;
}

/**
 * Where a segment appears on the slide: its sentence in the card, or an
 * answer's own button. Word offsets are relative to `text`.
 */
export function readAlongTarget(surface: Element, seg: Segment): { root: Element; text: string } | null {
  if (seg.role === 'text') return { root: surface, text: seg.text };
  const option = seg.role === 'option' ? /^(\d+)\. (.+)$/.exec(seg.text) : null;
  const button = option ? surface.querySelectorAll('.sf-option')[Number(option[1]) - 1] : undefined;
  return option && button ? { root: button, text: option[2] as string } : null;
}
