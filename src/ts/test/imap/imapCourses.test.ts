import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import {
  isInlineSvg,
  parseOverlay,
  validateOverlay,
} from '../../main/slidetype/types/imap/imapOverlay';
import type { ImapArea } from '../../main/slidetype/types/imap/imapOverlay';

// Content check: every `imap` exercise in every shipped course must load with
// the overlay format (PRD-010) - its image and map exist, the map parses, and
// the answer names a region. Catches a half-migrated or hand-broken course
// that no other test would notice, since the component only reports a bad map
// to the learner at runtime.

interface ImapSlide {
  txt?: unknown;
  img?: unknown;
  map?: unknown;
  ans?: unknown;
}

function collectImap(node: unknown, out: ImapSlide[]): void {
  if (Array.isArray(node)) {
    node.forEach((n) => collectImap(n, out));
  } else if (node !== null && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj['type'] === 'imap') out.push(obj as ImapSlide);
    Object.values(obj).forEach((v) => collectImap(v, out));
  }
}

const COURSES_DIR = 'src/courses';
const courses = readdirSync(COURSES_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(`${COURSES_DIR}/${d.name}/course.yml`))
  .map((d) => d.name);

const found: { course: string; slide: ImapSlide }[] = [];
for (const course of courses) {
  const text = readFileSync(`${COURSES_DIR}/${course}/course.yml`, 'utf8');
  if (!text.includes('type: imap')) continue; // skip parsing the large courses that have none
  const slides: ImapSlide[] = [];
  collectImap(load(text), slides);
  slides.forEach((slide) => found.push({ course, slide }));
}

describe('imap exercises in shipped courses', () => {
  it('finds at least one (so this suite is not vacuous)', () => {
    expect(found.length).toBeGreaterThan(0);
    expect(found.some((f) => f.course === 'test')).toBe(true);
  });

  it.each(found.map((f, i) => [`${f.course} #${i + 1}`, f] as const))(
    '%s uses the overlay format',
    (_name, { slide }) => {
      expect(typeof slide.txt === 'string' && slide.txt !== '').toBe(true);
      expect(typeof slide.img === 'string' && slide.img !== '').toBe(true);
      expect(existsSync(slide.img as string)).toBe(true);

      let map = slide.map;
      expect(map).toBeTruthy();
      if (typeof map === 'string' && !isInlineSvg(map)) {
        expect(existsSync(map)).toBe(true);
        map = readFileSync(map, 'utf8');
      }
      const overlay = parseOverlay(map as string | ImapArea[]);
      expect(() => validateOverlay(overlay, slide.ans)).not.toThrow();
    }
  );

  it('no course still references the removed src/svg folder', () => {
    for (const course of courses) {
      const text = readFileSync(`${COURSES_DIR}/${course}/course.yml`, 'utf8');
      expect(text, course).not.toContain('src/svg/');
    }
  });
});
