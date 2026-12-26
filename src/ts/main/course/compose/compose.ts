import { allFacts, renderValue, stateValue } from './facts';
import type { SharedFacts, StateFacts } from './types';

export interface ComposeInput {
  common: unknown;
  overlay: unknown;
  shared: SharedFacts;
  state: StateFacts;
}

type Node = Record<string, unknown>;

interface Change {
  op: string;
  key?: string;
  /** Division names from the unit down. */
  at?: string[];
  list?: 'inst' | 'exercises';
  first?: boolean;
  item?: Node;
}

const CHILDREN = ['units', 'lessons', 'modules'] as const;
const LISTS = ['inst', 'exercises'] as const;
const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_.-]+)(?:\s+wrong=([^\s}]+))?\s*\}\}/g;

const list = (v: unknown): Node[] => (Array.isArray(v) ? (v as Node[]) : []);

/** Every slide list in the course, however deep. */
function slideLists(node: Node, depth = 0): { owner: Node; name: string }[] {
  if (depth === CHILDREN.length) return LISTS.filter((l) => node[l]).map((name) => ({ owner: node, name }));
  return list(node[CHILDREN[depth]]).flatMap((child) => slideLists(child, depth + 1));
}

function findSlide(course: Node, key: string) {
  for (const { owner, name } of slideLists(course)) {
    const slides = list(owner[name]);
    const index = slides.findIndex((s) => s.key === key);
    if (index >= 0) return { slides, index };
  }
  return undefined;
}

/** Follows a name path; returns the list holding the last division, and its place. */
function findDivision(course: Node, names: string[]) {
  let node = course;
  let found: { siblings: Node[]; index: number } | undefined;
  for (const [depth, name] of names.entries()) {
    const siblings = list(node[CHILDREN[depth]]);
    const matches = siblings.filter((c) => c.name === name);
    const path = names.slice(0, depth + 1).join(' / ');
    if (matches.length === 0) throw new Error(`no division "${path}"`);
    if (matches.length > 1) throw new Error(`"${path}" matches ${matches.length} divisions`);
    node = matches[0];
    found = { siblings, index: siblings.indexOf(node) };
  }
  return { node, found };
}

function addTo(node: Node, name: string, item: Node, first?: boolean) {
  const items = list(node[name]);
  node[name] = first ? [item, ...items] : [...items, item];
}

function apply(course: Node, change: Change) {
  const { op, key, at, item } = change;
  if (!['add', 'replace', 'remove'].includes(op)) throw new Error(`unknown operation "${op}"`);
  if (op !== 'remove' && !item) throw new Error(`"${op}" needs an item`);
  const copy = item && structuredClone(item);
  if (op === 'add') {
    const path = at ?? [];
    const { node } = findDivision(course, path);
    if (path.length < CHILDREN.length) return addTo(node, CHILDREN[path.length], copy as Node, change.first);
    if (!change.list) throw new Error(`adding to "${path.join(' / ')}": say which list, inst or exercises`);
    return addTo(node, change.list, copy as Node, change.first);
  }
  let target: { list: Node[]; index: number };
  if (key !== undefined) {
    const slide = findSlide(course, key);
    if (!slide) throw new Error(`no slide has the key "${key}"`);
    target = { list: slide.slides, index: slide.index };
  } else {
    const { found } = findDivision(course, at ?? []);
    if (!found) throw new Error(`"${op}" needs a key or a path`);
    target = { list: found.siblings, index: found.index };
  }
  target.list.splice(target.index, 1, ...(op === 'replace' ? [copy as Node] : []));
}

function duplicateKeys(course: Node): string[] {
  const seen = new Set<string>();
  const twice = new Set<string>();
  for (const { owner, name } of slideLists(course))
    for (const { key } of list(owner[name])) {
      if (typeof key !== 'string') continue;
      (seen.has(key) ? twice : seen).add(key);
    }
  return [...twice].map((k) => `the key "${k}" is used twice`);
}

const strings = (v: unknown): string[] => {
  if (typeof v === 'string') return [v];
  if (typeof v !== 'object' || v === null) return [];
  return Object.values(v).flatMap(strings);
};

const mapStrings = (v: unknown, fn: (s: string) => string): unknown => {
  if (typeof v === 'string') return fn(v);
  if (Array.isArray(v)) return v.map((i) => mapStrings(i, fn));
  if (typeof v !== 'object' || v === null) return v;
  return Object.fromEntries(Object.entries(v).map(([k, i]) => [k, mapStrings(i, fn)]));
};

/** `wrong=9` or `wrong=10..30`, rendered like the fact's own value. */
const parseWrong = (text: string) => {
  if (text.includes('..')) return text.split('..').map(Number);
  return Number.isNaN(Number(text)) ? text : Number(text);
};

/** Fills one slide, or returns undefined when the state has no such rule. */
function fill(slide: Node, input: ComposeInput, problems: Set<string>): Node | undefined {
  const { needs, ...body } = slide;
  delete body.key; // source only
  const src = body.src;
  delete body.src; // source only
  const defs = allFacts(input.shared, input.state);
  const texts = strings(body);
  const ids = new Set([...list(needs).map(String), ...texts.flatMap((t) => [...t.matchAll(PLACEHOLDER)].map((m) => m[1]))]);
  if (ids.size === 0 && (typeof src !== 'string' || src.trim() === ''))
    problems.add(`no fact and no src: "${String(body.txt ?? texts[0] ?? '').trim().slice(0, 60)}"`);
  let omit = false;
  for (const id of ids) {
    const entry = input.state.facts[id];
    if (!defs[id]) problems.add(`${id}: no such fact`);
    else if (!entry) problems.add(`${id} has no entry for this state`);
    else if (entry.status === 'unverified') problems.add(`${id} is unverified`);
    else if (entry.status === 'not_applicable') omit = true;
  }
  if (omit) return undefined;
  const filled = mapStrings(body, (text) => {
    const out = text.replace(PLACEHOLDER, (whole, id: string, wrong?: string) => {
      const def = defs[id];
      const value = def && stateValue(def, input.state.facts[id]);
      if (value === undefined) return whole;
      const right = renderValue(def, value);
      if (wrong === undefined) return right;
      const shown = renderValue(def, parseWrong(wrong));
      if (shown === right) problems.add(`${id}: wrong value ${shown} is the correct value`);
      return shown;
    });
    if (text.replace(PLACEHOLDER, '').includes('{{')) problems.add(`malformed placeholder in "${text.slice(0, 60)}"`);
    return out;
  }) as Node;
  if (Array.isArray(filled.o)) {
    const twice = filled.o.find((o, i) => (filled.o as unknown[]).indexOf(o) !== i);
    if (twice !== undefined) problems.add(`two options read "${String(twice)}"`);
  }
  return filled;
}

/** Fills every slide below a division and drops what omissions have emptied. */
function fillDivision(node: Node, depth: number, input: ComposeInput, problems: Set<string>): Node | undefined {
  const out = { ...node };
  let had = 0;
  let kept = 0;
  if (depth === CHILDREN.length) {
    for (const name of LISTS) {
      if (!node[name]) continue;
      const slides = list(node[name]).map((s) => fill(s, input, problems)).filter((s): s is Node => s !== undefined);
      had += list(node[name]).length;
      kept += slides.length;
      out[name] = slides;
    }
  } else {
    const name = CHILDREN[depth];
    if (!node[name]) return out;
    const children = list(node[name])
      .map((c) => fillDivision(c, depth + 1, input, problems))
      .filter((c): c is Node => c !== undefined);
    had = list(node[name]).length;
    kept = children.length;
    out[name] = children;
  }
  return depth > 0 && had > 0 && kept === 0 ? undefined : out;
}

/** Text as a learner sees it, so that markup and spacing cannot hide a repeat. */
const normal = (text: string) => text.replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Slide text is the key of a saved answer, and division names the key of saved progress. */
function repeats(course: Node): string[] {
  const out: string[] = [];
  const names = new Set<string>();
  const walk = (node: Node, depth: number) => {
    if (depth === CHILDREN.length) return;
    for (const child of list(node[CHILDREN[depth]])) {
      const name = String(child.name);
      if (names.has(normal(name))) out.push(`division name repeated: "${name}"`);
      names.add(normal(name));
      walk(child, depth + 1);
    }
  };
  walk(course, 0);
  const texts = new Set<string>();
  for (const { owner, name } of slideLists(course))
    for (const slide of list(owner[name])) {
      if (typeof slide.txt !== 'string') continue;
      if (texts.has(normal(slide.txt))) out.push(`slide text repeated: "${slide.txt.trim().slice(0, 60)}"`);
      texts.add(normal(slide.txt));
    }
  return out;
}

/** Shared material kept as one file per unit, put together in the order given. */
export function joinUnits(name: string, units: unknown[]): Record<string, unknown> {
  const seen = new Set<string>();
  for (const unit of units as Node[]) {
    if (typeof unit?.name !== 'string') throw new Error('a unit file has no name');
    if (seen.has(unit.name)) throw new Error(`unit "${unit.name}" is defined twice`);
    seen.add(unit.name);
  }
  return { name, units };
}

/** The course one state sees: shared material, its changes, its facts. */
export function composeCourse(input: ComposeInput): Record<string, unknown> {
  const course = structuredClone(input.common) as Node;
  const overlay = (input.overlay ?? {}) as Node;
  if (overlay.name !== undefined) course.name = overlay.name;
  for (const change of list(overlay.changes)) apply(course, change as unknown as Change);
  const problems = new Set(duplicateKeys(course));
  const out = fillDivision(course, 0, input, problems) as Node;
  for (const repeat of repeats(out)) problems.add(repeat);
  if (problems.size) throw new Error(`cannot compose:\n  ${[...problems].join('\n  ')}`);
  return out;
}
