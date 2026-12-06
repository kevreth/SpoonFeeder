<template>
  <div class="scrollable-course" id="courses">
    <q-item
      class="courseItem"
      clickable
      v-for="course in courses"
      :key="course"
      id="wrapCourses"
      @click="emit('select', course)"
      :class="{ selected: course === selectedCourse }"
    >
      <q-item-section
        class="courseItemSection"
        :id="createValidHtmlId(course)"
      >
        {{ $t('courseSelector.course', { course: course.toUpperCase() }) }}
      </q-item-section>
    </q-item>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { getCourseData } from '../../../../../mediator';
import { createValidHtmlId } from '../../../../../composables/createValidHtmlId';

// The list is read once, when this component is created. It lives apart from
// CourseSelector so the selector's own re-renders (selection, saved course,
// exit button) no longer re-read it from session storage (issue #167).
defineProps<{ selectedCourse: string | null }>();
const emit = defineEmits<{ (e: 'select', course: string): void }>();

const read = (): string[] => getCourseData().availableCourses;
const courses = ref<string[]>(read());
// The listing can arrive just after creation; look once more if it was empty.
onMounted(() => {
  if (courses.value.length === 0) courses.value = read();
});
</script>
