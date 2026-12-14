//datalayer mediator;
export { isEqual, last } from '../index';
export { explanation } from '../slide/explanation';
export { showSlides } from '../quiz/slideDispatcher';
export { marked } from '../index';
export type { AnswerType, SectionRange, SlideInterface } from '../slide/slideInterface';
export { getYaml2 } from './persistence/filePersistence';
export { timestampNow } from './saveData/date';
export { SaveData } from './saveData/saveData';
export { Json } from './saveData/saveFile';
export {
  COURSE_NAME,
  MUTE,
  RANDOM,
  TRANSITION,
  clearCourseListing,
  getCourseListing,
  setCourseListing,
  clearSessionStorage,
} from './webstorage/webStorage';
