import { ref } from 'vue';
import type { ReviewBoundary, ReviewType } from '../../ts/main/review/reviewTypes';

export interface ReviewLaunchRequest {
  boundary: ReviewBoundary;
  type: ReviewType;
}

export const reviewMenuOpen = ref(false);
export const reviewLaunchPending = ref<ReviewLaunchRequest | null>(null);

/** Items ready for another look, kept current by the schedule service (PRD-007). */
export const dueCount = ref(0);
