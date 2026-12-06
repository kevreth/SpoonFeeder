import type { Course, SectionRange, SlideInterface } from '../index';
import type { SaveData } from '../../dataaccess/saveData/saveData';

/** One step of a section's heading: course, unit n, lesson n or module n. */
export interface Crumb {
  label: 'CRS' | 'UNT' | 'LSN' | 'MOD';
  n?: number;
  name: string;
}

export function pathKey(path: number[]): string {
  return path.join('.');
}

export function findSection(
  sections: SectionRange[],
  path: number[]
): SectionRange | undefined {
  const key = pathKey(path);
  return sections.find((s) => pathKey(s.path) === key);
}

/**
 * A section can be deleted or restarted only once the learner has been through
 * all of it: every slide has a saved record and the last one was continued
 * past. (The score lines cannot say this, since they count answered questions
 * only.)
 */
export function isSectionComplete(
  slides: SlideInterface[],
  range: SectionRange | undefined,
  saves: Pick<SaveData, 'txt' | 'cont'>[]
): boolean {
  if (range === undefined) return false;
  const inside = slides.slice(range.start, range.end);
  if (inside.length === 0) return false;
  const saved = new Map(saves.map((s) => [s.txt, s]));
  if (!inside.every((s) => saved.has(s.txt))) return false;
  return saved.get(inside[inside.length - 1]!.txt)!.cont === true;
}

/** Heading for a section: the course, then each enclosing division down to it. */
export function sectionCrumbs(course: Course, path: number[]): Crumb[] {
  const crumbs: Crumb[] = [{ label: 'CRS', name: course.name }];
  const unit = path.length > 0 ? course.units?.[path[0]!] : undefined;
  if (unit === undefined) return crumbs;
  crumbs.push({ label: 'UNT', n: path[0]! + 1, name: unit.name });
  const lesson = path.length > 1 ? unit.lessons?.[path[1]!] : undefined;
  if (lesson === undefined) return crumbs;
  crumbs.push({ label: 'LSN', n: path[1]! + 1, name: lesson.name });
  const mod = path.length > 2 ? lesson.modules?.[path[2]!] : undefined;
  if (mod === undefined) return crumbs;
  crumbs.push({ label: 'MOD', n: path[2]! + 1, name: mod.name });
  return crumbs;
}

export function sectionSlides(
  slides: SlideInterface[],
  range: SectionRange
): SlideInterface[] {
  return slides.slice(range.start, range.end);
}

/**
 * Save keys (txt) a section owns outright: those on its slides that no slide
 * outside `keep` also uses. Titles are the save key, so two slides can share
 * one record, and removing it would wipe the other slide's answer.
 *
 * `scope` 'section' covers the section alone (DELETE); 'onward' covers it and
 * everything after it (RESTART), keeping only what comes before.
 */
export function ownedKeys(
  slides: SlideInterface[],
  range: SectionRange,
  scope: 'section' | 'onward'
): Set<string> {
  const end = scope === 'section' ? range.end : slides.length;
  const target = new Set(slides.slice(range.start, end).map((s) => s.txt));
  const kept = new Set([
    ...slides.slice(0, range.start).map((s) => s.txt),
    ...(scope === 'section' ? slides.slice(range.end).map((s) => s.txt) : []),
  ]);
  const owned = new Set<string>();
  target.forEach((txt) => {
    if (txt !== '' && !kept.has(txt)) owned.add(txt);
  });
  return owned;
}
