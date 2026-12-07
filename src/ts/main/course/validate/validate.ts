import { RULES, isMap } from './rules';
import type { Context, Finding, PlacedSlide, Rule } from './types';

/** Every authored slide with its place; cluster children are listed individually. */
export function collectSlides(data: unknown): PlacedSlide[] {
  const out: PlacedSlide[] = [];
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const add = (s: unknown, path: number[]) => {
    if (!isMap(s)) return;
    if (s.type === 'cluster') list(s.set).forEach((c) => add(c, path));
    else out.push({ slide: s, path });
  };
  if (!isMap(data)) return out;
  list(data.units).forEach((u, ui) =>
    list(isMap(u) ? u.lessons : null).forEach((l, li) =>
      list(isMap(l) ? l.modules : null).forEach((m, mi) => {
        if (!isMap(m)) return;
        [...list(m.inst), ...list(m.exercises)].forEach((s) => add(s, [ui, li, mi]));
      }),
    ),
  );
  return out;
}

export interface ValidateInput {
  course: string;
  data: unknown;
  /** Processed slide texts, or null if processing threw. */
  processed: string[] | null;
  fileExists(path: string): boolean;
}

export function validateCourse(input: ValidateInput, rules: readonly Rule[] = RULES): Finding[] {
  const context: Context = {
    course: input.course,
    slides: collectSlides(input.data),
    processed: input.processed,
    fileExists: (p) => input.fileExists(p),
  };
  const findings: Finding[] = [];
  for (const rule of rules) {
    rule.check(input.data, context, (message, at) => {
      const finding: Finding = {
        rule: rule.id,
        severity: rule.severity,
        course: input.course,
        path: at?.path ?? [],
        message,
      };
      if (typeof at?.slide === 'string') finding.slide = at.slide.slice(0, 80);
      findings.push(finding);
    });
  }
  return findings;
}

/** Courses for which a rule only reports; everywhere else it fails the build. */
export type ReportOnly = Readonly<Record<string, readonly string[]>>;

export function failing(findings: Finding[], reportOnly: ReportOnly): Finding[] {
  return findings.filter((f) => f.severity === 'error' && !(reportOnly[f.rule] ?? []).includes(f.course));
}

export function textReport(findings: Finding[]): string {
  if (findings.length === 0) return 'No findings.';
  return findings
    .map((f) => {
      const place = f.path.length ? ` ${f.path.map((n) => n + 1).join('.')}` : '';
      const slide = f.slide ? ` — "${f.slide.replace(/\s+/g, ' ')}"` : '';
      return `${f.course}${place} [${f.rule}] ${f.message}${slide}`;
    })
    .join('\n');
}
