import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  isInlineSvg,
  parseOverlay,
} from '../../main/slidetype/types/imap/imapOverlay';
import type { ImapArea } from '../../main/slidetype/types/imap/imapOverlay';
import { validateLabel } from '../../main/slidetype/types/label/labelOverlay';

// Content check (PRD-011): every `label` exercise in every shipped course has
// its image and map, region ids 1..N matching `ans`, and sound distractors.

interface LabelSlide {
  txt?: unknown;
  img?: unknown;
  map?: unknown;
  ans?: unknown;
  distractors?: unknown;
}

function collect(node: unknown, out: LabelSlide[]): void {
  if (Array.isArray(node)) {
    node.forEach((n) => collect(n, out));
  } else if (node !== null && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj['type'] === 'label') out.push(obj as LabelSlide);
    Object.values(obj).forEach((v) => collect(v, out));
  }
}

const COURSES_DIR = 'src/courses';
const found: { course: string; slide: LabelSlide }[] = [];
for (const d of readdirSync(COURSES_DIR, { withFileTypes: true })) {
  const file = `${COURSES_DIR}/${d.name}/course.yml`;
  if (!d.isDirectory() || !existsSync(file)) continue;
  const text = readFileSync(file, 'utf8');
  if (!text.includes('type: label')) continue;
  const slides: LabelSlide[] = [];
  collect(load(text), slides);
  slides.forEach((slide) => found.push({ course: d.name, slide }));
}

describe('label exercises in shipped courses', () => {
  it('finds the test-course example (so this suite is not vacuous)', () => {
    expect(found.some((f) => f.course === 'test')).toBe(true);
  });

  it.each(found.map((f, i) => [`${f.course} #${i + 1}`, f] as const))(
    '%s is valid',
    (_name, { slide }) => {
      expect(typeof slide.txt === 'string' && slide.txt !== '').toBe(true);
      expect(typeof slide.img === 'string' && existsSync(slide.img)).toBe(true);
      let map = slide.map;
      expect(map).toBeTruthy();
      if (typeof map === 'string' && !isInlineSvg(map)) {
        expect(existsSync(map)).toBe(true);
        map = readFileSync(map, 'utf8');
      }
      const overlay = parseOverlay(map as string | ImapArea[]);
      expect(() => validateLabel(overlay, slide.ans, slide.distractors)).not.toThrow();
    }
  );
});
