import type { FactDef, SharedFacts, StateEntry, StateFacts, Status } from './types';

const STATUSES: readonly Status[] = ['same', 'differs', 'not_applicable', 'unverified'];

const isNumber = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const isText = (v: unknown) => typeof v === 'string' && v !== '';

const FITS: Record<FactDef['type'], (v: unknown) => boolean> = {
  number: isNumber,
  range: (v) => Array.isArray(v) && v.length === 2 && v.every(isNumber) && v[0] < v[1],
  yesno: (v) => typeof v === 'boolean',
  choice: isText,
  set: (v) => Array.isArray(v) && v.length > 0 && v.every(isText),
  text: isText,
};

/** How a value reads in a question. */
export function renderValue(def: FactDef, value: unknown): string {
  const unit = def.unit ? ` ${def.unit}` : '';
  if (def.type === 'yesno') return value ? 'yes' : 'no';
  if (def.type === 'range') return `${(value as number[]).join(' to ')}${unit}`;
  if (def.type === 'set') {
    const items = value as string[];
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
  }
  // Amounts such as weights read with separators; years and codes have no unit.
  const shown = def.type === 'number' && def.unit && typeof value === 'number' && Math.abs(value) >= 1000 ? value.toLocaleString('en-US') : String(value);
  return `${shown}${unit}`;
}

export function allFacts(shared: SharedFacts, state: StateFacts): SharedFacts {
  return { ...shared, ...state.own };
}

/** The state's value, or undefined where the status gives none. */
export function stateValue(def: FactDef, entry: StateEntry | undefined): unknown {
  if (entry?.status === 'same') return def.federal?.value;
  if (entry?.status === 'differs') return entry.value;
  return undefined;
}

/** Everything wrong with a state file, as one message each. */
export function checkFacts(shared: SharedFacts, state: StateFacts): string[] {
  const problems: string[] = [];
  const defs = allFacts(shared, state);
  for (const id of Object.keys(state.own ?? {}))
    if (id in shared) problems.push(`${id}: already a shared fact`);
  for (const [id, def] of Object.entries(defs)) {
    if (!(def.type in FITS)) problems.push(`${id}: unknown type "${def.type}"`);
    else if (def.federal && !FITS[def.type](def.federal.value))
      problems.push(`${id}: the value does not match the type ${def.type}`);
    if (def.federal && !def.federal.source) problems.push(`${id}: no federal source`);
  }
  for (const [id, entry] of Object.entries(state.facts)) {
    const def = defs[id];
    if (!def) {
      problems.push(`${id}: no such fact`);
      continue;
    }
    if (!STATUSES.includes(entry.status)) {
      problems.push(`${id}: unknown status "${entry.status}"`);
      continue;
    }
    if (entry.status === 'unverified') continue;
    if (!entry.source) problems.push(`${id}: no source`);
    if (entry.status === 'same' && !def.federal) problems.push(`${id}: "same" needs a federal value`);
    if (entry.status === 'differs') {
      if (entry.value === undefined) problems.push(`${id}: "differs" needs a value`);
      else if (!FITS[def.type]?.(entry.value)) problems.push(`${id}: the value does not match the type ${def.type}`);
    }
  }
  return problems;
}

export interface FactRow {
  id: string;
  federal: string;
  states: Record<string, string>;
  /** True when the known values are not all alike. */
  differs: boolean;
}

/** One row per fact: the federal value beside each state's. */
export function factTable(shared: SharedFacts, states: Record<string, StateFacts>): FactRow[] {
  const defs: SharedFacts = Object.assign({}, shared, ...Object.values(states).map((s) => s.own));
  return Object.entries(defs).map(([id, def]) => {
    const federal = def.federal ? renderValue(def, def.federal.value) : '-';
    const known = new Set(def.federal ? [federal] : []);
    const row: Record<string, string> = {};
    for (const [name, state] of Object.entries(states)) {
      const entry = state.facts[id];
      const value = stateValue(def, entry);
      if (value === undefined) row[name] = entry?.status ?? '-';
      else known.add((row[name] = renderValue(def, value)));
    }
    return { id, federal, states: row, differs: known.size > 1 };
  });
}

/** Shared facts kept as one file per unit. */
export function joinSharedFacts(files: SharedFacts[]): SharedFacts {
  const out: SharedFacts = {};
  for (const file of files)
    for (const [id, def] of Object.entries(file)) {
      if (id in out) throw new Error(`${id} is defined twice`);
      out[id] = def;
    }
  return out;
}

/** One state's answers kept as one file per unit; one of them names the manual. */
export function joinStateFacts(files: Partial<StateFacts>[]): StateFacts {
  let manual: string | undefined;
  const own: Record<string, FactDef> = {};
  const facts: StateFacts['facts'] = {};
  for (const file of files) {
    if (file.manual !== undefined) {
      if (manual !== undefined) throw new Error('the manual is named twice');
      manual = file.manual;
    }
    for (const [id, def] of Object.entries(file.own ?? {})) {
      if (id in own) throw new Error(`${id} is defined twice`);
      own[id] = def;
    }
    for (const [id, entry] of Object.entries(file.facts ?? {})) {
      if (id in facts) throw new Error(`${id} is answered twice`);
      facts[id] = entry;
    }
  }
  if (manual === undefined) throw new Error('no file names the manual');
  return { manual, ...(Object.keys(own).length ? { own } : {}), facts };
}
