<template>
  <div v-if="mastery.total > 0" class="mastery" :data-cy="`mastery-${scopeKey}`">
    <div class="mastery-bar" role="img" :aria-label="ariaLabel" :data-cy="`mastery-bar-${scopeKey}`">
      <span
        v-for="seg in segments"
        :key="seg.bucket"
        class="mastery-seg"
        :class="`mastery-seg-${seg.bucket}`"
        :style="{ width: seg.pct + '%' }"
      />
    </div>
    <div class="mastery-text" :data-cy="`mastery-text-${scopeKey}`">{{ summary }}</div>
    <div v-if="mastery.due > 0" class="mastery-text mastery-due" :data-cy="`mastery-due-${scopeKey}`">
      {{ mastery.due }} ready for another look
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { MasteryBucket, ScopeMastery } from '../../../ts/main/review/masteryView';

const props = defineProps<{ scopeKey: string; mastery: ScopeMastery }>();

const ORDER: MasteryBucket[] = ['mastered', 'comfortable', 'learning', 'notStarted'];

const segments = computed(() =>
  ORDER.map((bucket) => ({
    bucket,
    pct: props.mastery.total > 0 ? (props.mastery[bucket] / props.mastery.total) * 100 : 0,
  })).filter((s) => s.pct > 0),
);

const summary = computed(() => {
  const m = props.mastery;
  if (m.notStarted === m.total) return 'Not started yet';
  return `${m.mastered} of ${m.total} mastered`;
});

const ariaLabel = computed(() => {
  const m = props.mastery;
  return `${m.mastered} mastered, ${m.comfortable} getting comfortable, ${m.learning} learning, ${m.notStarted} not started yet, of ${m.total}`;
});
</script>

<style scoped>
.mastery {
  margin-top: 4px;
}

.mastery-bar {
  display: flex;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.08);
}

.mastery-seg {
  display: block;
  height: 100%;
}

.mastery-seg-mastered {
  background: #00e5a0;
}

.mastery-seg-comfortable {
  background: #00bfff;
}

/* Diagonal stripes keep "learning" distinguishable without relying on colour. */
.mastery-seg-learning {
  background: repeating-linear-gradient(
    45deg,
    #5c7cfa,
    #5c7cfa 3px,
    rgba(92, 124, 250, 0.35) 3px,
    rgba(92, 124, 250, 0.35) 6px
  );
}

.mastery-seg-notStarted {
  background: transparent;
}

.mastery-text {
  font-size: 0.75rem;
  color: #888;
  margin-top: 3px;
}

.mastery-due {
  color: #00bfff;
}
</style>
