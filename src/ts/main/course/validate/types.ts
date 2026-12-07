/** Course validation (PRD-022). Pure: rules never touch the disk or the app. */
export type Severity = 'error' | 'warning';

export interface Finding {
  rule: string;
  severity: Severity;
  course: string;
  /** Unit, lesson and module indexes, as in SummaryLine.path; [] is the course. */
  path: number[];
  slide?: string;
  message: string;
}

export type RawSlide = Record<string, unknown>;

export interface PlacedSlide {
  slide: RawSlide;
  path: number[];
}

export interface Context {
  /** Course folder name. */
  course: string;
  /** Every authored slide, with cluster children expanded. */
  slides: PlacedSlide[];
  /** The `txt` of every processed slide, or null when processing failed. */
  processed: string[] | null;
  /** Does a path, relative to the repository root, exist? */
  fileExists(path: string): boolean;
}

export type Report = (message: string, at?: { path?: number[]; slide?: unknown }) => void;

export interface Rule {
  id: string;
  severity: Severity;
  check(data: unknown, context: Context, report: Report): void;
}
