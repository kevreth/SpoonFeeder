import type { Segment } from './types';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(s: string): string {
  return s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/**
 * Blocks whose content is not prose: replaced by an announcement, or by the
 * author's spoken form when marked `data-say="spoken form"`.
 */
const SPECIAL: Array<{ re: RegExp; word: string }> = [
  { re: /<pre\b[^>]*>[\s\S]*?<\/pre>/gi, word: 'code' },
  { re: /<table\b[^>]*>[\s\S]*?<\/table>/gi, word: 'table' },
  { re: /<(span|div)\b[^>]*class="[^"]*(?:math|arithmatex|stem)[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, word: 'formula' },
  { re: /\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$/g, word: 'formula' },
  { re: /<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, word: '' },
  { re: /<code\b[^>]*>[\s\S]*?<\/code>/gi, word: 'code' },
];

const SAY = /<(\w+)\b[^>]*\bdata-say="([^"]*)"[^>]*>[\s\S]*?<\/\1>/gi;
const BLOCK_END = /<\/(p|div|li|h[1-6]|tr|blockquote|ul|ol)>|<br\s*\/?>/gi;

/** Convert slide HTML into plain spoken text. Marked spans use their spoken form. */
export function htmlToSpoken(html: string): string {
  let h = html ?? '';
  h = h.replace(SAY, (_m, _t, say: string) => ` ${decode(say)} `);
  for (const { re, word } of SPECIAL) h = h.replace(re, ` ${word} `);
  h = h.replace(/<img\b[^>]*\balt="([^"]*)"[^>]*>/gi, ' $1 ');
  h = h.replace(BLOCK_END, '. ');
  h = h.replace(/<[^>]+>/g, ' ');
  h = decode(h);
  return h.replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').replace(/([.!?:;,])\s*\./g, '$1').replace(/(?:\.\s*){2,}/g, '. ').trim();
}

/** Split spoken text into sentence segments. */
export function toSegments(
  html: string,
  role: Segment['role'] = 'text',
  lang?: string,
): Segment[] {
  const text = htmlToSpoken(html);
  if (!text) return [];
  const out: Segment[] = [];
  // A stop followed by a non-space (13.8) does not end a sentence.
  const re = /(?:[^.!?]|[.!?](?=[^\s.!?]))+(?:[.!?]+|$)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const t = m[0].trim();
    if (!t || /^[.!?]+$/.test(t)) continue;
    const seg: Segment = { text: t, role, start: m.index, end: m.index + m[0].length };
    if (lang) seg.lang = lang;
    out.push(seg);
  }
  return out;
}
