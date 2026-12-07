import type { SlideInterface } from '../../dataaccess/index';
export abstract class Division {
  name = '';
}
export class Course extends Division {
  /** ADULT (default), CHILD, LANGUAGE or READING; validated at load (PRD-014). */
  course_type?: string;
  units: Array<Unit> = [];
}
export class Unit extends Division {
  lessons: Array<Lesson> = [];
}
export class Lesson extends Division {
  modules: Array<Module> = [];
}
export class Module extends Division {
  inst: Array<SlideInterface> = [];
  exercises: Array<SlideInterface> = [];
}
