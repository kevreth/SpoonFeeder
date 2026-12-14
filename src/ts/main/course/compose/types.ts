/** Sources of a course composed from shared material and state facts (PRD-025). */
export type FactType = 'number' | 'range' | 'yesno' | 'choice' | 'set' | 'text';

export interface FactDef {
  /** One checkable thing, in our own words. */
  statement: string;
  type: FactType;
  unit?: string;
  federal?: { value: unknown; source: string };
}

export type Status = 'same' | 'differs' | 'not_applicable' | 'unverified';

export interface StateEntry {
  status: Status;
  value?: unknown;
  source?: string;
  note?: string;
  checked?: unknown;
}

export interface StateFacts {
  /** The manual and edition the sources refer to. */
  manual: string;
  /** Facts only this state has. */
  own?: Record<string, FactDef>;
  facts: Record<string, StateEntry>;
}

export type SharedFacts = Record<string, FactDef>;
