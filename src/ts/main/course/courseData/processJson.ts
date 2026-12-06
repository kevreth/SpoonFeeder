import type { Course, SlideInterface } from '../index';
import { process } from '../courseFileProcessor';
import { JsonProcessor } from './jsonProcessor';
export class ProcessJson {
  public static processJson(course: Course) {
    return ProcessJson.processWithSections(course).slides;
  }
  /** The slide list plus where each course, unit, lesson and module sits in it. */
  public static processWithSections(course: Course) {
    const processor = new JsonProcessor();
    const slides = process(course, processor, new Array<SlideInterface>());
    _checkForDuplicateText(slides);
    return { slides, sections: [...processor.sections] };
  }
}

function _checkForDuplicateText(slides: SlideInterface[]) {
  const seen = new Set<string>();
  slides.forEach((slide) => {
    if (slide.txt && seen.has(slide.txt)) {
      console.warn(
        `Duplicate slide text detected: "${slide.txt}". This may cause navigation and saving issues.`
      );
    }
    seen.add(slide.txt);
  });
}
