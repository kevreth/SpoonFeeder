import type {
  Division,
  DivisionProcessor,
  Module,
  SlideInterface,
  SectionRange,
  TrailEntry,
} from '../index';
import { shuffle } from 'lodash';
import { RANDOM } from '../../dataaccess/webstorage/webStorage';
import { INFO } from '../../slidetype/types/info/factoryInfo';
import { initSlide } from '../../slidetype/misc/slideFactory';

export class JsonProcessor
  implements DivisionProcessor<void, void, SlideInterface[]>
{
  /**
   * Where each division's slides sit in the slide list (PRD-117), filled in as
   * divisions end. Paths use the same indexes as SummaryLine.path.
   */
  public readonly sections: SectionRange[] = [];
  private _open: { path: number[]; start: number }[] = [];
  private _begin(ctr: number | null, retval: SlideInterface[]): void {
    const parent = this._open[this._open.length - 1];
    const path = ctr === null || parent === undefined ? [] : [...parent.path, ctr];
    this._open.push({ path, start: retval.length });
  }
  private _finish(retval: SlideInterface[]): void {
    const done = this._open.pop();
    if (done !== undefined)
      this.sections.push({ path: done.path, start: done.start, end: retval.length });
  }
  // The traversal passes no parent, so the enclosing divisions are remembered
  // here as each one starts (PRD-012) and reset when a course starts.
  private _course: TrailEntry | null = null;
  private _unit: TrailEntry | null = null;
  private _lesson: TrailEntry | null = null;
  private _trail(): TrailEntry[] {
    return [this._course, this._unit, this._lesson].filter(
      (e): e is TrailEntry => e !== null
    );
  }
  private _addNewInfoSlide(
    name: string,
    ctr: number,
    child: Division,
    retval: SlideInterface[]
  ) {
    const title = _titleSlideText(name, ctr, child.name);
    const slide = _createTitleSlide(title, this._trail());
    retval.push(slide);
  }
  course_start(course: Division, retval: SlideInterface[]): void {
    this._open = [];
    this.sections.length = 0;
    this._begin(null, retval);
    this._course = { label: 'CRS', name: course.name };
    this._unit = null;
    this._lesson = null;
    // The course title slide has no trail.
    const slide = _createTitleSlide(course.name, []);
    retval.push(slide);
  }
  unit_start(
    child: Division,
    ctr: number,
    retval: SlideInterface[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _parent: void
  ): void {
    // A new unit ends the previous unit and its last lesson before its own
    // title slide is built, so neither can appear in this slide's trail.
    this._unit = null;
    this._lesson = null;
    this._begin(ctr, retval);
    this._addNewInfoSlide('Unit', ctr, child, retval);
    this._unit = { label: 'UNT', n: ctr + 1, name: child.name };
  }
  lesson_start(
    child: Division,
    ctr: number,
    retval: SlideInterface[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _parent: void
  ): void {
    this._lesson = null; // the previous lesson has ended
    this._begin(ctr, retval);
    this._addNewInfoSlide('Lesson', ctr, child, retval);
    this._lesson = { label: 'LSN', n: ctr + 1, name: child.name };
  }
  module_start(
    child: Module,
    ctr: number,
    retval: SlideInterface[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _parent: void
  ): void {
    this._begin(ctr, retval);
    this._addNewInfoSlide('Module', ctr, child, retval);
    if (child.inst != null)
      _loadQuestions(retval, child.inst, false);
    if (child.exercises != null) {
      if (RANDOM.is()) child.exercises = shuffle(child.exercises);
      _loadQuestions(retval, child.exercises, true);
    }
  }
  inst(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _slide: SlideInterface,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _ctr: number,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _retval: SlideInterface[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _parent: void
  ): SlideInterface[] {
    return new Array<SlideInterface>();
  }
  exercises(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _slide: SlideInterface,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _ctr: number,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _retval: SlideInterface[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _parent: void
  ): SlideInterface[] {
    return new Array<SlideInterface>();
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  module_end(_child: void, retval: SlideInterface[], _parent: void): void {
    this._finish(retval);
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  lesson_end(_child: void, retval: SlideInterface[], _parent: void): void {
    this._finish(retval);
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  unit_end(_child: void, retval: SlideInterface[], _parent: void): void {
    this._finish(retval);
  }
  course_end(_course: void, retval: SlideInterface[]): void {
    this._finish(retval);
  }
}

function _createTitleSlide(
  text: string,
  trail: TrailEntry[]
): SlideInterface {
  const slide = INFO() as SlideInterface;
  slide.immediateConclusion = true;
  slide.txt = text;
  slide.trail = trail;
  return slide;
}
function _titleSlideText(type: string, counter: number, name: string): string {
  counter++;
  return `${type} ${counter}:<br>${name}`;
}
function _loadQuestions(
  slides: Array<SlideInterface>,
  questions: Array<SlideInterface>,
  isExercise: boolean
): void {
  const processedSlides = new Array<SlideInterface>();
  questions.forEach((item) => _initSlide2(item, isExercise, processedSlides));
  slides.push(...processedSlides);
}
function _initSlide2(
  item: SlideInterface,
  isExercise: boolean,
  processedSlides: SlideInterface[]
) {
  item.isExercise = isExercise;
  if (item.type === 'cluster') {
    _expandCluster(item, isExercise, processedSlides);
    return;
  }
  const lides = initSlide(item);
  processedSlides.push(...(Array.isArray(lides) ? lides : [lides]));
}

let _clusterCounter = 0;
// Case-study/trend item cluster: `item.set` holds ordinary slide-YAML blocks
// (any existing type), each optionally carrying `groupContext` (only
// specified when the shared scenario text changes — "trending") and
// `groupTag` (e.g. a CJMM step label). Unlike Vocab's getSlideSet(), which
// flattens and forgets, each child here is run back through the normal
// initSlide() machinery and the result is stamped with shared group
// metadata so sibling slides stay correlated (and their shared/evolving
// context is preserved) once spliced into the flat slide list.
function _expandCluster(
  item: SlideInterface,
  isExercise: boolean,
  processedSlides: SlideInterface[]
) {
  const groupId = `cluster-${_clusterCounter++}`;
  const children = item.set ?? [];
  const total = children.length;
  let context = item.txt ?? '';
  children.forEach((child, idx) => {
    child.isExercise = isExercise;
    context = child.groupContext || context;
    const tag = child.groupTag ?? '';
    const lides = initSlide(child);
    const slidesArr = Array.isArray(lides) ? lides : [lides];
    slidesArr.forEach((s) => {
      s.groupId = groupId;
      s.groupContext = context;
      s.groupTag = tag;
      s.groupIndex = idx + 1;
      s.groupTotal = total;
    });
    processedSlides.push(...slidesArr);
  });
}
