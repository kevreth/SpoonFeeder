import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { load } from 'js-yaml';
import { describe, expect, it } from 'vitest';
import { process } from '../../main/course/courseFileProcessor';
import { JsonProcessor } from '../../main/course/courseData/jsonProcessor';
import type { Course, SlideInterface } from '../../main/course/index';
import { COURSE_NAME } from '../../main/dataaccess/webstorage/webStorage';
import { collectUtterances, pronounce } from '../../main/narration';

// Lists a course's clips through the same loader the app uses (PRD-023).
// `make voice` sets VOICE_EXPORT; a plain test run only checks the listing.
const course = globalThis.process.env.VOICE_EXPORT ?? 'history';

describe(`voice utterances for ${course}`, () => {
  it('lists every clip', () => {
    COURSE_NAME.set(course);
    const yml = load(readFileSync(`src/courses/${course}/course.yml`, 'utf8')) as Course;
    const slides = process(yml, new JsonProcessor(), new Array<SlideInterface>());
    const list = collectUtterances(slides).map((text) => ({ text, say: pronounce(text) }));
    expect(list.length).toBeGreaterThan(3);
    if (globalThis.process.env.VOICE_EXPORT) {
      mkdirSync(`voice-packs/${course}`, { recursive: true });
      writeFileSync(`voice-packs/${course}/utterances.json`, JSON.stringify(list, null, 1));
    }
  });
});
