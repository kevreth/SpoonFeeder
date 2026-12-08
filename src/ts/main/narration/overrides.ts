import { READ_ALONG_VALUES, type CourseOverrides } from './types';

const ALLOWED = ['audio_on', 'read_along', 'voice', 'speed', 'start_delay'];

/**
 * Read the optional `narration:` map from course.yml. Every learner setting
 * except `access` may be overridden; `access` or an unknown key fails naming
 * the course, so an author cannot override the learner's own access setting.
 */
export function parseCourseOverrides(value: unknown, courseName: string): CourseOverrides {
  if (value === undefined || value === null) return {};
  const fail = (why: string): never => {
    throw new Error(`Course "${courseName}": invalid narration setting: ${why}`);
  };
  if (typeof value !== 'object' || Array.isArray(value)) return fail('expected a map');
  const v = value as Record<string, unknown>;
  for (const k of Object.keys(v)) {
    if (k === 'access') fail('access is the learner\'s own setting and cannot be set by a course');
    if (!ALLOWED.includes(k)) fail(`unknown key "${k}"; expected ${ALLOWED.join(', ')}`);
  }
  const out: CourseOverrides = {};
  if (v.audio_on !== undefined) {
    if (typeof v.audio_on !== 'boolean') fail('audio_on must be true or false');
    out.audioOn = v.audio_on as boolean;
  }
  if (v.read_along !== undefined) {
    if (!READ_ALONG_VALUES.includes(v.read_along as never)) fail(`read_along must be ${READ_ALONG_VALUES.join(', ')}`);
    out.readAlong = v.read_along as CourseOverrides['readAlong'];
  }
  if (v.voice !== undefined) {
    if (typeof v.voice !== 'string') fail('voice must be text');
    out.voice = v.voice as string;
  }
  if (v.speed !== undefined) {
    if (typeof v.speed !== 'number' || v.speed < 0.5 || v.speed > 2) fail('speed must be a number from 0.5 to 2');
    out.speed = v.speed as number;
  }
  if (v.start_delay !== undefined) {
    if (typeof v.start_delay !== 'number' || v.start_delay < 0 || v.start_delay > 10)
      fail('start_delay must be a number of seconds from 0 to 10');
    out.startDelay = v.start_delay as number;
  }
  return out;
}

let current: CourseOverrides = {};
export const courseOverrides = {
  get: (): CourseOverrides => current,
  set: (o: CourseOverrides): void => {
    current = o;
  },
};
