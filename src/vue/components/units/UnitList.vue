<template>
  <div class="sf-units" data-cy="unit-list">
    <h2 class="sf-units__title">{{ t('units.title') }}</h2>
    <ul>
      <li v-for="unit in units" :key="unit.index">
        <button type="button" class="sf-units__unit" :data-cy="`unit-${unit.index}`" @click="choose(unit)">
          <span class="sf-units__name">{{ unit.index + 1 }}. {{ unit.name }}</span>
          <span class="sf-units__progress">{{
            unit.target === undefined ? t('units.finished') : t('units.progress', unit.progress)
          }}</span>
        </button>
        <div v-if="pending === unit.index" class="sf-units__confirm" role="alertdialog" data-cy="unit-confirm">
          <p>{{ t('units.restartWarning') }}</p>
          <button type="button" class="sf-units__btn sf-units__btn--restart" data-cy="unit-restart" @click="restart(unit)">
            {{ t('sectionSummary.restart') }}
          </button>
          <button type="button" class="sf-units__btn" data-cy="unit-cancel" @click="pending = null">
            {{ t('sectionSummary.cancel') }}
          </button>
        </div>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  CourseFile,
  Json,
  SaveData,
  findSection,
  progress,
  restartSection,
  showSlides,
  unitTarget,
  writePosition,
  type SectionRange,
} from '../../mediator';
import { useSlideStore } from '../../stores/slideStore';

interface UnitRow {
  index: number;
  name: string;
  range: SectionRange;
  target: number | undefined;
  progress: { finished: number; total: number };
}

const emit = defineEmits<{ (e: 'chosen'): void }>();
const { t } = useI18n();
const store = useSlideStore();
const pending = ref<number | null>(null);

const units = computed<UnitRow[]>(() => {
  // Read again after every saved or removed answer.
  void store.answers;
  const saves = SaveData.getSaved();
  return (CourseFile.get()?.units ?? []).flatMap((unit, index) => {
    const range = findSection(Json.sections(), [index]);
    if (!range) return [];
    return [
      {
        index,
        name: unit.name,
        range,
        target: unitTarget(Json.get(), range, saves),
        progress: progress(Json.get(), range, saves),
      },
    ];
  });
});

async function show(): Promise<void> {
  pending.value = null;
  emit('chosen');
  await showSlides(document, true);
}

async function choose(unit: UnitRow): Promise<void> {
  // A finished unit is only reopened by restarting it, which asks first.
  if (unit.target === undefined) {
    pending.value = unit.index;
    return;
  }
  writePosition(unit.target);
  await show();
}

async function restart(unit: UnitRow): Promise<void> {
  await restartSection(Json.get(), unit.range);
  store.answerSaved();
  await show();
}
</script>

<style>
.sf-units {
  min-width: min(90vw, 420px);
  max-height: 90vh;
  overflow: auto;
  padding: 12px 16px;
  background: rgba(5, 10, 18, 0.97);
  border: 1px solid rgba(0, 191, 255, 0.3);
  border-radius: 8px;
  color: #ccc;
}
.sf-units__title {
  margin: 0 0 8px;
  font-size: 16px;
  line-height: 1.4;
  color: #00bfff;
}
.sf-units ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.sf-units__unit,
.sf-units__btn {
  min-height: var(--sf-min-touch, 44px);
  border: 1px solid #00bfff44;
  border-radius: 4px;
  background: transparent;
  color: #ccc;
  cursor: pointer;
}
.sf-units__unit {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-bottom: 6px;
  padding: 6px 12px;
  text-align: left;
}
.sf-units__progress {
  color: #999;
  font-size: 12px;
  white-space: nowrap;
}
.sf-units__confirm {
  margin-bottom: 8px;
}
.sf-units__btn {
  margin-right: 8px;
  padding: 0 14px;
}
.sf-units__btn--restart {
  border-color: #fc3d08;
  color: #fc3d08;
}
</style>
