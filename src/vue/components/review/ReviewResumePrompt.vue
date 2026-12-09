<template>
  <div class="review-prompt-overlay" data-cy="review-resume">
    <div class="review-prompt-box">
      <div class="review-prompt-header">
        <p class="review-prompt-title" data-cy="review-resume-text">{{ message }}</p>
      </div>
      <template v-if="mode === 'offer'">
        <button
          data-cy="review-resume-confirm"
          class="review-prompt-btn review-prompt-btn--primary"
          @click="emit('resume')"
        >
          <span class="review-prompt-btn-label">Resume</span>
        </button>
        <button
          data-cy="review-resume-discard"
          class="review-prompt-btn review-skip"
          @click="emit('discard')"
        >
          Discard
        </button>
      </template>
      <button
        v-else
        data-cy="review-resume-ok"
        class="review-prompt-btn review-prompt-btn--primary"
        @click="emit('discard')"
      >
        <span class="review-prompt-btn-label">OK</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  /** What was being reviewed, e.g. "Lesson 2 — Planets". */
  label: string;
  /** 'offer' asks resume or discard; 'stale' reports a draft that could not be restored. */
  mode: 'offer' | 'stale';
}>();

const emit = defineEmits<{ resume: []; discard: [] }>();

const message = computed(() =>
  props.mode === 'offer'
    ? `You have an unfinished review of ${props.label}. Resume or discard?`
    : `Your unfinished review of ${props.label} could not be restored because the course has changed. You can start a new one any time from Reviews.`,
);
</script>

<style scoped>
.review-prompt-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.6);
}

.review-prompt-box {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  width: min(420px, 92vw);
  padding: 1.5rem;
  border: 1px solid rgba(0, 229, 255, 0.2);
  border-radius: 12px;
  background: rgba(10, 15, 25, 0.97);
}

.review-prompt-title {
  margin: 0;
  color: #e0e0e0;
  font-size: 1rem;
}

.review-prompt-btn {
  padding: 0.7rem 1rem;
  border: 1px solid rgba(0, 191, 255, 0.3);
  border-radius: 8px;
  background: transparent;
  color: #00bfff;
  cursor: pointer;
}

.review-prompt-btn--primary {
  background: rgba(0, 191, 255, 0.12);
}

.review-skip {
  color: #888;
  border-color: rgba(255, 255, 255, 0.12);
}

/* Match the narration panel: readable text and visible boundaries. */
.review-prompt-box {
  background: var(--sf-color-surface);
  border: 1px solid var(--sf-color-primary);
}
.review-skip {
  color: #b8bccb;
  border-color: rgba(255, 255, 255, 0.35);
}
</style>
