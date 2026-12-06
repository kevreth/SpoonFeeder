<template>
  <div class="sf-info" data-cy="info-exercise">
    <q-card class="sf-info-card" flat>
      <!-- Location trail (PRD-012): display-only, read before the heading. -->
      <ul v-if="trail.length > 0" class="sf-trail" data-cy="title-trail">
        <li
          v-for="entry in trail"
          :key="entry.label"
          class="sf-trail-row"
          :data-cy="`trail-${entry.label.toLowerCase()}`"
        >
          <span class="sf-trail-label"
            ><span class="sf-sr-only">{{ t(`trail.full.${entry.label}`) }}</span
            ><span aria-hidden="true">{{ t(`trail.abbr.${entry.label}`) }}</span
            ><span v-if="entry.n !== undefined">&nbsp;{{ entry.n }}</span
            ><span aria-hidden="true">:</span></span
          >
          <span class="sf-trail-name">{{ entry.name }}</span>
        </li>
      </ul>
      <q-card-section ref="contentEl" v-html="slide.txt"></q-card-section>
    </q-card>
    <ContinueButton :visible="true" @click="emit('continue')" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import ContinueButton from './ContinueButton.vue';
import { postRender } from '../../mediator';
import type { SlideInterface, AnswerType } from '../../mediator';

const props = withDefaults(
  defineProps<{
    slide: SlideInterface;
    restored?: boolean;
  }>(),
  { restored: false },
);

const emit = defineEmits<{
  answer: [payload: { selected: AnswerType; correct: boolean }];
  continue: [];
}>();

const { t } = useI18n();
const trail = computed(() => props.slide.trail ?? []);
const contentEl = ref<{ $el: HTMLElement } | null>(null);

// `v-html` does not execute embedded script tags. Course-content directives
// like `html=<file>` expand to a div plus an inline `sfLoad(...)` script
// (course content — see adoc2html / PRD-002). Re-create each embedded script
// element so it runs, matching the legacy jQuery-append behaviour.
function runEmbeddedScripts(root: HTMLElement): void {
  root.querySelectorAll('script').forEach((old) => {
    const script = document.createElement('script');
    for (const attr of Array.from(old.attributes))
      script.setAttribute(attr.name, attr.value);
    script.textContent = old.textContent;
    old.replaceWith(script);
  });
}

onMounted(() => {
  const root = contentEl.value?.$el;
  if (root) runEmbeddedScripts(root);
  postRender(document);
  // Info slides require no answer (immediateConclusion). Emit on mount so the
  // host records the save (cont=false) exactly as the legacy conclude path did.
  // Audio is suppressed in the host for immediateConclusion slides.
  if (!props.restored)
    emit('answer', { selected: '' as AnswerType, correct: true });
});
</script>

<style scoped>
.sf-info {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--sf-gap-answer);
}
.sf-info-card {
  background: var(--sf-color-surface);
  color: var(--sf-color-on-surface);
  /* padding: var(--sf-gap-answer); */
}
.sf-trail {
  list-style: none;
  margin: 0;
  padding: 12px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.9em;
  opacity: 0.8;
}
.sf-trail-row {
  display: flex;
  gap: 0.75em;
  align-items: baseline;
}
.sf-trail-label {
  flex: 0 0 5.5em;
  font-weight: 600;
  letter-spacing: 0.04em;
  white-space: nowrap;
}
.sf-trail-name {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}
/* Visible to screen readers only: the full word for each abbreviation. */
.sf-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
</style>
