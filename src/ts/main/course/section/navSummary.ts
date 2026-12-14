import type { SectionRange, SlideInterface } from '../index';
import type { ISummaryLine } from '../score/summaryLine';
import type { SaveData } from '../../dataaccess/saveData/saveData';
import { findSection, isSectionComplete, pathKey } from './sectionData';

export interface NavRow {
  level: 'crs' | 'unt' | 'les' | 'mod';
  /** "2/5": which one of its parent's divisions. */
  position: string;
  score: string;
  completion: string;
}

const LEVELS: NavRow['level'][] = ['crs', 'unt', 'les', 'mod'];
const NONE = '–';

function findLine(root: ISummaryLine, path: number[]): ISummaryLine | undefined {
  return path.reduce<ISummaryLine | undefined>(
    (line, i) => line?.children?.find((c) => c.path[c.path.length - 1] === i),
    root,
  );
}

/**
 * Rows for the scoreboard: the module the learner is in and the lesson, unit
 * and course containing it, as of the latest answer. `done` names the last
 * completed module (empty until there is one) so the view can mark milestones.
 */
export function navSummary(
  slides: SlideInterface[],
  sections: SectionRange[],
  saves: Pick<SaveData, 'txt' | 'cont'>[],
  summary: ISummaryLine,
  current?: string,
): { done: string; rows: NavRow[] } {
  const modules = sections.filter((s) => s.path.length === 3);
  // The module completed most recently, which out of order need not be the latest one.
  const when = new Map(saves.map((s, i) => [s.txt, i]));
  const savedAt = (s: SectionRange) => when.get(slides[s.end - 1]?.txt ?? '') ?? -1;
  const last = modules
    .filter((s) => isSectionComplete(slides, s, saves))
    .sort((a, b) => savedAt(b) - savedAt(a) || b.end - a.end)[0];
  const at = slides.findIndex((s) => s.txt === current);
  // Course, unit and lesson title slides are in no module: keep the last one.
  const here = modules.find((s) => at >= s.start && at < s.end) ?? last;
  const passed = new Set(saves.map((s) => s.txt));

  const rows = LEVELS.map((level, depth): NavRow => {
    const empty = { level, position: NONE, score: NONE, completion: NONE };
    if (!here) return empty;
    const path = here.path.slice(0, depth);
    const range = findSection(sections, path);
    if (!range) return empty;
    const inside = slides.slice(range.start, range.end);
    const line = findLine(summary, path);
    const siblings = sections.filter(
      (s) => s.path.length === depth && pathKey(s.path.slice(0, -1)) === pathKey(path.slice(0, -1)),
    );
    return {
      level,
      position: depth === 0 ? NONE : `${path[depth - 1]! + 1}/${siblings.length}`,
      score: line && line.complete > 0 ? line.pctCorrect : NONE,
      completion: `${Math.round((100 * inside.filter((s) => passed.has(s.txt)).length) / inside.length)}%`,
    };
  });
  return { done: last ? pathKey(last.path) : '', rows };
}
