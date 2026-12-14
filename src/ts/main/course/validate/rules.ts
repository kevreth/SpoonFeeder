import { COURSE_TYPES } from '../../narration/types';
import { parseCourseOverrides } from '../../narration/overrides';
import { parseStageRef } from '../../stage/ref';
import type { Context, PlacedSlide, RawSlide, Rule } from './types';

export const isMap = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const present = (v: unknown) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0);

/** Fields each slide type cannot work without. The keys are the known types. */
export const REQUIRED_FIELDS: Record<string, string[]> = {
  info: ['txt'],
  bool: ['txt', 'ans'],
  // mc takes its answer from the first option, ma and ema from the first `numans`.
  mc: ['txt', 'o'],
  ma: ['txt', 'o', 'numans'],
  ema: ['txt', 'o', 'numans'],
  gap: ['txt', 'ans'],
  select: ['txt', 'ans'],
  sort: ['ans'],
  vocab: ['list'],
  imap: ['img', 'map', 'ans'],
  label: ['img', 'map', 'ans'],
  bins: ['txt', 'o', 'bins', 'ans'],
  'cloze-text': ['txt', 'choices', 'ans'],
  'cloze-table': ['choices', 'ans'],
  'matrix-single': ['o', 'cols', 'ans'],
  'matrix-multi': ['o', 'cols', 'ans'],
  bowtie: ['o', 'bowtieActions', 'bowtieMonitors', 'ans'],
};

const parse: Rule = {
  id: 'parse',
  severity: 'error',
  check(data, _ctx, report) {
    if (!isMap(data)) return report('the file is not a YAML map');
    if (!present(data.name)) report('the course has no name');
    if (!Array.isArray(data.units) || data.units.length === 0) report('the course has no units');
  },
};

const LEVELS = ['units', 'lessons', 'modules'] as const;

const structure: Rule = {
  id: 'structure',
  severity: 'error',
  check(data, _ctx, report) {
    const walk = (node: unknown, depth: number, path: number[]) => {
      if (!isMap(node)) return report('a division is not a map', { path });
      const key = LEVELS[depth];
      if (!key) {
        for (const list of ['inst', 'exercises'])
          if (node[list] != null && !Array.isArray(node[list])) report(`${list} must be a list`, { path });
        return;
      }
      const children = node[key];
      if (children == null) return; // empty divisions are allowed, as the loader allows them
      if (!Array.isArray(children)) return report(`${key} must be a list`, { path });
      children.forEach((c, i) => walk(c, depth + 1, [...path, i]));
    };
    if (isMap(data)) walk(data, 0, []);
  },
};

const eachSlide = (ctx: Context, fn: (p: PlacedSlide, type: string) => void) =>
  ctx.slides.forEach((p) => fn(p, String(p.slide.type)));

const slideType: Rule = {
  id: 'slide-type',
  severity: 'error',
  check(_data, ctx, report) {
    eachSlide(ctx, ({ slide, path }, type) => {
      if (!(type in REQUIRED_FIELDS))
        report(`unknown slide type "${type}" (it would load as info)`, { path, slide: slide.txt });
    });
  },
};

const requiredFields: Rule = {
  id: 'required-fields',
  severity: 'error',
  check(_data, ctx, report) {
    eachSlide(ctx, ({ slide, path }, type) => {
      const missing = (REQUIRED_FIELDS[type] ?? []).filter((f) => !present(slide[f]));
      if (missing.length) report(`${type} is missing ${missing.join(', ')}`, { path, slide: slide.txt });
    });
  },
};

const duplicateTxt: Rule = {
  id: 'duplicate-txt',
  severity: 'error',
  check(_data, ctx, report) {
    if (ctx.processed === null) return report('the course could not be processed into slides');
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const txt of ctx.processed) {
      if (!txt) continue;
      if (seen.has(txt) && !reported.has(txt)) {
        reported.add(txt);
        report('duplicate slide text; txt is the save key', { slide: txt });
      }
      seen.add(txt);
    }
  },
};

const answerInOptions: Rule = {
  id: 'answer-in-options',
  severity: 'error',
  check(_data, ctx, report) {
    eachSlide(ctx, ({ slide, path }, type) => {
      if (!['mc', 'ma', 'ema'].includes(type) || !Array.isArray(slide.o)) return;
      const options = (slide.o as unknown[]).map(String);
      const at = { path, slide: slide.txt };
      if (type === 'mc') {
        // An authored `ans` is ignored by the loader, so one that disagrees is a silent error.
        if (present(slide.ans) && String(slide.ans) !== options[0])
          report(`ans "${String(slide.ans)}" is ignored; the first option is the answer`, at);
        return;
      }
      const n = slide.numans;
      if (present(n) && (!Number.isInteger(n) || (n as number) < 1 || (n as number) > options.length))
        report(`numans ${String(n)} must be from 1 to ${options.length}`, at);
    });
  },
};

/** An AsciiDoc image macro, block (`image::`) or inline (`image:`). */
const IMAGE_MACRO = /image::?([^\s:[\]][^\s[\]]*)\[/g;

/** Resolves `.` and `..`, so a shared folder beside the course reads plainly. */
const normalizePath = (path: string) =>
  path.split('/').reduce<string[]>((out, part) => {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
    return out;
  }, []).join('/');

/** Files a slide refers to, as paths from the repository root. */
export function assetRefs(slide: RawSlide, course: string): string[] {
  const refs: string[] = [];
  for (const key of ['img', 'map']) {
    const v = slide[key];
    // Inline SVG markup, area lists and URLs are not files.
    if (typeof v === 'string' && v && !v.trimStart().startsWith('<') && !/^(https?:|data:)/i.test(v))
      refs.push(v.replace(/^\//, ''));
  }
  const texts: unknown[] = [
    slide.txt,
    slide.exp,
    slide.ref,
    ...(Array.isArray(slide.o) ? (slide.o as unknown[]) : []),
    ...(isMap(slide.list) ? Object.values(slide.list) : []),
  ];
  for (const t of texts) {
    if (typeof t !== 'string') continue;
    for (const m of t.matchAll(/\b(svg|html)=([A-Za-z0-9_.]*[A-Za-z0-9_])/g))
      refs.push(`src/courses/${course}/${m[2]}.${m[1]}`);
    // The renderer resolves an image from the course folder.
    for (const m of t.matchAll(IMAGE_MACRO))
      if (!/^(https?:|data:)/i.test(m[1])) refs.push(normalizePath(`src/courses/${course}/${m[1]}`));
  }
  return refs;
}

const assetsExist: Rule = {
  id: 'assets-exist',
  severity: 'error',
  check(_data, ctx, report) {
    eachSlide(ctx, ({ slide, path }) => {
      for (const ref of assetRefs(slide, ctx.course))
        if (!ctx.fileExists(ref)) report(`missing file ${ref}`, { path, slide: slide.txt });
    });
  },
};

const courseType: Rule = {
  id: 'course-type',
  severity: 'error',
  check(data, ctx, report) {
    if (!isMap(data)) return;
    const t = data.course_type;
    if (t != null && !(COURSE_TYPES as readonly unknown[]).includes(t))
      report(`unknown course_type ${JSON.stringify(t)}`);
    try {
      parseCourseOverrides(data.narration, ctx.course);
    } catch (e) {
      report((e as Error).message);
    }
  },
};

const stage: Rule = {
  id: 'stage',
  severity: 'error',
  check(data, ctx, report) {
    if (!isMap(data)) return;
    const stages = isMap(data.stages) ? data.stages : {};
    for (const [id, file] of Object.entries(stages))
      if (!/^stage\.[\w.-]+\.ts$/.test(String(file)) || !ctx.fileExists(`src/courses/${ctx.course}/${String(file)}`))
        report(`stage "${id}": missing module ${String(file)} (expected stage.<name>.ts)`);
    eachSlide(ctx, ({ slide, path }, type) => {
      if (!present(slide.stage)) return;
      const at = { path, slide: slide.txt };
      if (type !== 'info') return report('stage is only allowed on info slides', at);
      const ref = parseStageRef(String(slide.stage));
      if (!ref) return report(`stage "${String(slide.stage)}" must be <stage>/<state>`, at);
      if (!(ref.id in stages)) report(`unknown stage id "${ref.id}"`, at);
    });
  },
};

const typed = (data: unknown, courseType: string) => isMap(data) && data.course_type === courseType;

const onlyTypes = (id: string, courseType: string, allowed: string[]): Rule => ({
  id,
  severity: 'error',
  check(data, ctx, report) {
    if (!typed(data, courseType)) return;
    eachSlide(ctx, ({ slide, path }, type) => {
      if (!allowed.includes(type))
        report(`a ${courseType} course allows only ${allowed.join(', ')}; found ${type}`, { path, slide: slide.txt });
    });
  },
});

const childPictures: Rule = {
  id: 'child-pictures',
  severity: 'error',
  check(data, ctx, report) {
    if (!typed(data, 'CHILD')) return;
    const picture = (v: unknown) => /\bsvg=\w/.test(String(v));
    eachSlide(ctx, ({ slide, path }, type) => {
      const at = { path, slide: slide.txt };
      if (type === 'info' && !picture(slide.txt)) report('a CHILD info slide needs an svg= picture', at);
      if (type === 'mc' && Array.isArray(slide.o) && !(slide.o as unknown[]).every(picture))
        report('every option in a CHILD course must be an svg= picture', at);
    });
  },
};

const SKILLS = ['listening', 'speaking', 'reading', 'writing'];

const skill: Rule = {
  id: 'skill',
  severity: 'error',
  check(data, _ctx, report) {
    if (!typed(data, 'LANGUAGE')) return;
    const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
    const units = list((data as Record<string, unknown>).units);
    units.forEach((u, ui) =>
      list(isMap(u) ? u.lessons : null).forEach((l, li) =>
        list(isMap(l) ? l.modules : null).forEach((m, mi) => {
          if (!isMap(m) || !SKILLS.includes(String(m.skill)))
            report(`a LANGUAGE module needs skill: ${SKILLS.join(', ')}`, { path: [ui, li, mi] });
        }),
      ),
    );
  },
};

/** Add a rule by writing one object above and listing it here, with one test. */
export const RULES: readonly Rule[] = [
  parse,
  structure,
  slideType,
  requiredFields,
  duplicateTxt,
  answerInOptions,
  assetsExist,
  courseType,
  stage,
  onlyTypes('child-types', 'CHILD', ['info', 'mc']),
  childPictures,
  onlyTypes('reading-types', 'READING', ['info', 'mc', 'bool', 'gap']),
  skill,
];
