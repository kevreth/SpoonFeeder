import type { SlideInterface } from '../../dataaccess/index';
export abstract class Division {
  name = '';
}
export class Course extends Division {
  /** ADULT (default), CHILD, LANGUAGE or READING; validated at load (PRD-014). */
  course_type?: string;
  /** Stage id to module file in the course folder (PRD-013). */
  stages?: Record<string, string>;
  /** Optional narration overrides: audio_on, read_along, voice, speed, start_delay; never access (PRD-014). */
  narration?: Record<string, unknown>;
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
