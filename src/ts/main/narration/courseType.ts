import { COURSE_TYPES, type CourseType } from './types';

/** Read `course_type` from course.yml: absent means ADULT; an unknown value fails naming the course. */
export function parseCourseType(value: unknown, courseName: string): CourseType {
  if (value === undefined || value === null) return 'ADULT';
  if (typeof value === 'string' && (COURSE_TYPES as readonly string[]).includes(value))
    return value as CourseType;
  throw new Error(
    `Course "${courseName}": unknown course_type ${JSON.stringify(value)}; expected one of ${COURSE_TYPES.join(', ')}`,
  );
}

let current: CourseType = 'ADULT';
/** The loaded course's type, set by course loading. */
export const activeCourseType = {
  get: (): CourseType => current,
  set: (t: CourseType): void => {
    current = t;
  },
};
