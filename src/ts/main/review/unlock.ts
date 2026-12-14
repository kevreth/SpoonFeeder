/**
 * Which lessons and units review may draw from (ADR-037): those whose slides
 * are all finished, and those the highest-reached mark already covers.
 */
import type { SectionRange } from '../slide/slideInterface';
import { allFinished, type Answer, type Slideish } from '../course/position/position';
import type { ReviewBoundary } from './reviewTypes';

function rangeOf(boundary: ReviewBoundary, sections: SectionRange[]): SectionRange | undefined {
  const path =
    boundary.scopeType === 'lesson'
      ? [boundary.unitIndex, boundary.lessonIndex ?? 0]
      : boundary.scopeType === 'unit'
        ? [boundary.unitIndex]
        : [];
  return sections.find((s) => s.path.join('.') === path.join('.'));
}

export function isUnlocked(
  boundary: ReviewBoundary,
  highest: number,
  slides: Slideish[],
  sections: SectionRange[],
  answers: Answer[],
): boolean {
  if (highest >= boundary.slideIndex) return true;
  const range = rangeOf(boundary, sections);
  return !!range && allFinished(slides, range, answers);
}

/** The scopes that finishing the slide at `index` has just completed. */
export function completedBy(
  boundaries: ReviewBoundary[],
  index: number,
  slides: Slideish[],
  sections: SectionRange[],
  answers: Answer[],
): ReviewBoundary[] {
  return boundaries.filter((boundary) => {
    const range = rangeOf(boundary, sections);
    return !!range && index >= range.start && index < range.end && allFinished(slides, range, answers);
  });
}
