<template>
  <transition :name="isEnable ? 'transitions' : ''" :duration="1000">
    <q-dialog
      v-model="showOverlay"
      class="summaryOverlay bg-secondary"
      :class="{ transition: isEnable }"
      @hide="emit('closeSummary')"
    >
      <div class="summaryPanel" data-cy="section-summary">
        <ol class="summaryCrumbs" data-cy="summary-crumbs">
          <li
            v-for="crumb in crumbs"
            :key="crumb.label"
            :data-cy="`summary-crumb-${crumb.label.toLowerCase()}`"
          >
            <span class="sf-sr-only">{{ t(`trail.full.${crumb.label}`) }}</span>
            <span aria-hidden="true">{{ t(`trail.abbr.${crumb.label}`) }}</span>
            <span v-if="crumb.n !== undefined">&nbsp;{{ crumb.n }}</span
            ><span aria-hidden="true">:</span>
            {{ crumb.name }}
          </li>
        </ol>

        <div class="summaryActions">
          <template v-if="pending === null">
            <button
              type="button"
              class="summaryBtn summaryBtn--delete"
              data-cy="summary-delete"
              :disabled="!complete"
              @click="pending = 'delete'"
            >
              {{ t('sectionSummary.delete') }}
            </button>
            <button
              type="button"
              class="summaryBtn summaryBtn--restart"
              data-cy="summary-restart"
              :disabled="!complete"
              @click="pending = 'restart'"
            >
              {{ t('sectionSummary.restart') }}
            </button>
          </template>
          <div v-else class="summaryConfirm" role="alertdialog" data-cy="summary-confirm">
            <p data-cy="summary-warning">{{ warning }}</p>
            <button
              type="button"
              class="summaryBtn summaryBtn--delete"
              data-cy="summary-confirm-yes"
              :disabled="busy"
              @click="confirm"
            >
              {{ t('sectionSummary.confirm') }}
            </button>
            <button
              type="button"
              class="summaryBtn"
              data-cy="summary-confirm-no"
              :disabled="busy"
              @click="pending = null"
            >
              {{ t('sectionSummary.cancel') }}
            </button>
          </div>
        </div>
        <p v-if="!complete" class="summaryNote" data-cy="summary-incomplete">
          {{ t('sectionSummary.notComplete') }}
        </p>

        <!-- Same evaluation screen as the end of a course, limited to this section. -->
        <div
          v-if="answeredCount > 0"
          class="summaryEvaluation"
          data-cy="summary-evaluation"
          v-html="evaluationHtml"
        ></div>
        <p v-else class="summaryNote" data-cy="summary-empty">
          {{ t('sectionSummary.empty') }}
        </p>

        <ExitBtn @click="closeSummary" />
      </div>
    </q-dialog>
  </transition>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ExitBtn from '../../../../../common/ExitBtn.vue';
import {
  CourseFile,
  Json,
  SaveData,
  deleteSection,
  evaluate,
  findSection,
  restartSection,
  sectionCrumbs,
  sectionSlides,
} from '../../../../../../mediator';
import reloadApp from '../../../../../../composables/reloadApp';

const props = defineProps<{
  /** Path of the selected division from the course root ([] is the course). */
  path: number[];
  /** True once every question in the section has been answered. */
  complete: boolean;
  isEnable?: boolean;
}>();

const emit = defineEmits<{
  (e: 'closeSummary'): void;
  (e: 'changed'): void;
}>();

const { t } = useI18n();
const showOverlay = ref(true);
const pending = ref<'delete' | 'restart' | null>(null);
const busy = ref(false);

const crumbs = computed(() => sectionCrumbs(CourseFile.get(), props.path));
const range = computed(() => findSection(Json.sections(), props.path));
const slides = computed(() => {
  const r = range.value;
  return r === undefined ? [] : sectionSlides(Json.get(), r);
});
// Only answered exercises: the evaluation reads each slide's saved answer, and
// a section can be opened before it is finished.
const answered = computed(() =>
  slides.value.filter((s) => s.isExercise && SaveData.getResults(s) !== '')
);
const answeredCount = computed(() => answered.value.length);
const evaluationHtml = computed(() => evaluate(answered.value));

const warning = computed(() => {
  if (pending.value === 'delete') return t('sectionSummary.deleteWarning');
  const r = range.value;
  const hasLater = r !== undefined && r.end < Json.get().length;
  return t(hasLater ? 'sectionSummary.restartWarningLater' : 'sectionSummary.restartWarning');
});

async function confirm(): Promise<void> {
  const r = range.value;
  const action = pending.value;
  if (r === undefined || action === null || !props.complete) return;
  busy.value = true;
  try {
    if (action === 'delete') {
      await deleteSection(Json.get(), r);
      pending.value = null;
      emit('changed');
      closeSummary();
    } else {
      await restartSection(Json.get(), r);
      reloadApp();
    }
  } finally {
    busy.value = false;
  }
}

function closeSummary() {
  emit('closeSummary');
  showOverlay.value = false;
}
</script>

<style>
.summaryPanel {
  position: relative;
  max-height: 90vh;
  overflow: auto;
  min-width: min(90vw, 480px);
  padding: 12px 16px;
  background: rgba(5, 10, 18, 0.97);
  border: 1px solid rgba(0, 191, 255, 0.3);
  border-radius: 8px;
  color: #ccc;
}
.summaryCrumbs {
  list-style: none;
  margin: 0 0 8px;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  color: #00bfff;
}
.summaryActions {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-bottom: 8px;
}
.summaryConfirm p {
  margin: 0 0 6px;
}
.summaryBtn {
  min-height: var(--sf-min-touch, 44px);
  padding: 0 14px;
  border: 1px solid #00bfff66;
  border-radius: 4px;
  background: transparent;
  color: #ccc;
  cursor: pointer;
}
.summaryBtn--delete {
  border-color: #fc3d08;
  color: #fc3d08;
}
.summaryBtn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.summaryNote {
  margin: 4px 0 8px;
  color: #999;
}
.fullscreen {
  border-radius: 8px !important;
}
.sf-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
