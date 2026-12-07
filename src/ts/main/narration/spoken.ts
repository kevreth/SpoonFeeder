import { htmlToSpoken, toSegments } from './segments';
import type { Segment } from './types';

/** The parts of a slide narration needs; `SlideInterface` satisfies this. */
export interface SpeakableSlide {
  type: string;
  txt: string;
  o?: string[];
  exp?: string;
}

/** Types whose options are discrete and read after the stem. */
export const OPTION_TYPES: ReadonlySet<string> = new Set(['mc', 'ma', 'ema', 'bool', 'select']);

const BLANK = /_{2,}|\[\s*\.{2,}\s*\]|\{\{[^}]*\}\}/g;

function optionText(o: string): string {
  const alt = /<img\b[^>]*\bsrc="([^"]+)"/i.exec(o);
  if (alt) {
    const stem = (alt[1] as string).split(/[\\/]/).pop()?.replace(/\.[^.]+$/, '') ?? '';
    return stem.replace(/[-_]+/g, ' ');
  }
  return htmlToSpoken(o);
}

/** Spoken form of a slide as it first appears: stem, then options where the type has them. */
export function spokenForm(slide: SpeakableSlide): Segment[] {
  let stem = slide.txt ?? '';
  if (slide.type === 'gap' || slide.type === 'cloze-text') stem = stem.replace(BLANK, ' blank ');
  const out = toSegments(stem, 'text');
  if (slide.type === 'info') return out;
  if (OPTION_TYPES.has(slide.type) && slide.o) {
    slide.o.forEach((o, i) => {
      const t = optionText(o);
      if (t) out.push({ text: `${i + 1}. ${t}`, role: 'option', start: -1, end: -1 });
    });
  }
  return out;
}

export function explanationForm(slide: SpeakableSlide): Segment[] {
  return toSegments(slide.exp ?? '', 'explanation');
}
