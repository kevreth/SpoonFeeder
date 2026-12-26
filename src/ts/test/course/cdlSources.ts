import { existsSync, readFileSync, readdirSync } from 'fs';
import { load } from 'js-yaml';
import { joinUnits } from '../../main/course/compose/compose';
import { joinSharedFacts, joinStateFacts } from '../../main/course/compose/facts';
import type { SharedFacts, StateFacts } from '../../main/course/compose/types';

// Where the CDL courses keep their sources (PRD-025, PRD-027): shared material
// and facts as one file per unit, read in file-name order.
export const COURSES = 'src/courses';
export const COMMON = `${COURSES}/cdl.common`;
const COURSE_NAME = 'CDL';

export const read = <T>(path: string) => load(readFileSync(path, 'utf8')) as T;
const yml = (dir: string) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => f.endsWith('.yml'))
        .sort()
        .map((f) => `${dir}/${f}`)
    : [];

export const loadCommon = () => joinUnits(COURSE_NAME, yml(`${COMMON}/units`).map((f) => read(f)));
export const loadShared = (): SharedFacts => joinSharedFacts(yml(`${COMMON}/facts`).map((f) => read<SharedFacts>(f)));
export const loadState = (dir: string): StateFacts => joinStateFacts(yml(`${COURSES}/${dir}/facts`).map((f) => read<Partial<StateFacts>>(f)));
export const loadOverlay = (dir: string) => read(`${COURSES}/${dir}/overlay.yml`);

/** The states that have facts, each with its folder name. */
export const stateDirs = () =>
  readdirSync(COURSES).filter((d) => d.startsWith('cdl.') && d !== 'cdl.common' && existsSync(`${COURSES}/${d}/facts`));

/** Every source file of ours, for the checks that compare our text with the manuals. */
export const sourceFiles = () =>
  readdirSync(COURSES)
    .filter((d) => d.startsWith('cdl.'))
    .flatMap((d) => [`${COURSES}/${d}/course.yml`, `${COURSES}/${d}/overlay.yml`, ...yml(`${COURSES}/${d}/units`), ...yml(`${COURSES}/${d}/facts`)])
    .filter((f) => existsSync(f));
