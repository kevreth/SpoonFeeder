import type { Course } from '../course/courseData/course';
import type { SlideInterface } from '../slide/slideInterface';
import { buildBoundaryMap, extractPool } from './reviewExtractor';
import { deserializeSlides, serializeSlides } from './reviewSelector';
import { DUE_BOUNDARY } from './reviewTypes';
import type {
  ReviewBoundary,
  ReviewDraftState,
  ReviewType,
  SlideResult,
} from './reviewTypes';

export function buildDraft(
  boundary: ReviewBoundary,
  reviewType: ReviewType,
  slides: SlideInterface[],
  currentIndex: number,
  results: SlideResult[],
): ReviewDraftState {
  return {
    scopeKey: boundary.scopeKey,
    scopeType: boundary.scopeType,
    unitIndex: boundary.unitIndex,
    unitName: boundary.unitName,
    lessonIndex: boundary.lessonIndex,
    lessonName: boundary.lessonName,
    reviewType,
    slides: serializeSlides(slides),
    currentIndex,
    results,
  };
}

export interface RestoredReview {
  boundary: ReviewBoundary;
  reviewType: ReviewType;
  slides: SlideInterface[];
  currentIndex: number;
  results: SlideResult[];
}

/** Rebuild a session from a draft, or null when it no longer matches the live course. */
export function restoreDraft(draft: ReviewDraftState, course: Course): RestoredReview | null {
  try {
    const bmap = buildBoundaryMap(course);
    const boundary =
      draft.scopeType === 'due'
        ? DUE_BOUNDARY
        : bmap.find((b) => b.scopeKey === draft.scopeKey);
    const whole = bmap.find((b) => b.scopeType === 'course');
    if (!boundary || !whole) return null;
    const pool = extractPool(course, whole, 'focused').flatMap((s) =>
      s.type === 'cluster' ? (s.set ?? []) : [s],
    );
    const slides = deserializeSlides(draft.slides, pool);
    if (slides.length === 0 || draft.currentIndex < 0) return null;
    return {
      boundary,
      reviewType: draft.reviewType,
      slides,
      currentIndex: Math.min(draft.currentIndex, slides.length),
      results: draft.results,
    };
  } catch {
    return null;
  }
}

/** Human label for a draft's scope, for the resume prompt. */
export function describeDraft(draft: ReviewDraftState): string {
  if (draft.scopeType === 'due') return 'items ready for another look';
  if (draft.scopeType === 'lesson') {
    return `Lesson ${(draft.lessonIndex ?? 0) + 1}${draft.lessonName ? ` — ${draft.lessonName}` : ''}`;
  }
  if (draft.scopeType === 'unit') {
    return `Unit ${draft.unitIndex + 1}${draft.unitName ? ` — ${draft.unitName}` : ''}`;
  }
  return 'the full course';
}
