import type { ReportOnly } from './validate';

/**
 * Rules that only report for the named courses, because those courses still have
 * findings (PRD-022). A rule fails the build everywhere else. Remove a course
 * from a list once it is clean; the all-courses test fails if a listed course
 * has no findings for that rule, so the lists cannot go stale.
 */
const STUBS = ['express', 'kafka', 'kotlin', 'kubernetes', 'node', 'quasar', 'react', 'template', 'typescript'];

export const REPORT_ONLY: ReportOnly = {
  parse: [...STUBS, 'word.problems'],
  'required-fields': [...STUBS, 'algebra1', 'bash', 'spring'],
  'duplicate-txt': ['algebra1', 'aws', 'aws-review', 'bash', 'word.problems'],
};
