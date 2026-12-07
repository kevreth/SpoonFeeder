import type { Access, CourseType } from './types';

/** ADR-032: who needs audio, as a pure function of course type, access and preference. */
export function audioNeeded(type: CourseType, access: Access, audioOn: boolean): boolean {
  if (access === 'VISUAL' || access === 'TACTILE') return false;
  if (access === 'AUDIO') return true;
  if (type === 'CHILD' || type === 'LANGUAGE' || type === 'READING') return true;
  return audioOn;
}
