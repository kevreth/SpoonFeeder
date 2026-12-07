import type { Course } from '../index';
import { Json } from '../../dataaccess/saveData/saveFile';
import { getYaml2 } from '../../dataaccess/persistence/filePersistence';
import { showSlides } from '../../quiz/slideDispatcher';
import { CourseFile } from './courseFile';
import { ProcessJson } from './processJson';
import { activeCourseType, parseCourseType } from '../../narration/courseType';
import { courseOverrides, parseCourseOverrides } from '../../narration/overrides';
import { fireCourseLoaded } from '../../review/reviewBridge';
export const PREFIX_COURSE_FILE = '/courses/';
const LISTING_FILE_NAME = PREFIX_COURSE_FILE + 'listing.yml';
export function loadCourse(yamlFilename: string, doc: Document) {
  const load = (course: Course) => {
    activeCourseType.set(parseCourseType(course.course_type, course.name));
    courseOverrides.set(parseCourseOverrides(course.narration, course.name));
    CourseFile.set(course);
    const { slides, sections } = ProcessJson.processWithSections(course);
    Json.set(slides, sections);
    showSlides(doc);
    fireCourseLoaded(course);
  };
  loadFile(yamlFilename, load);
}
export function loadFile<T>(filename: string, f: (data: T) => void) {
  getYaml2<T>(filename).then((list) => f(list));
}
export function loadCourseListing(f: (data: string[]) => void) {
  loadFile<string[]>(LISTING_FILE_NAME, f);
}
