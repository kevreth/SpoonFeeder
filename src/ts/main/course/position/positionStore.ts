/** Reads and writes the stored position (ADR-036). The answers are not touched. */
import { z } from 'zod';
import { COURSE_NAME } from '../../dataaccess/webstorage/webStorage';
import { appRegistry, localSync } from '../../infrastructure/storage/storageInit';
import { registerPositionSchema, PositionSchema } from '../../infrastructure/storage/schemas/spoonfeederSchemas';
import { Json } from '../../dataaccess/saveData/saveFile';
import { SaveData } from '../../dataaccess/saveData/saveData';
import { makePosition, resolvePosition, type StoredPosition, type Target } from './position';

export const positionKey = (courseName: string) => `position_${courseName}`;

function register(courseName: string): string {
  const key = positionKey(courseName);
  if (appRegistry.getSchema(key) === undefined) registerPositionSchema(appRegistry, courseName);
  return key;
}

/** Undefined when there is none or it is unreadable; a bad value only loses the place. */
export function readPosition(): StoredPosition | undefined {
  const courseName = COURSE_NAME.get();
  if (!courseName) return undefined;
  const parsed: z.ZodSafeParseResult<StoredPosition> = PositionSchema.safeParse(
    localSync.get<unknown>(register(courseName)),
  );
  return parsed.success ? parsed.data : undefined;
}

/** Records the slide at `index` as where the learner is, or has just continued past. */
export function writePosition(index: number, passed = false): void {
  const courseName = COURSE_NAME.get();
  const slides = Json.get();
  if (!courseName || !slides[index]) return;
  localSync.set(register(courseName), makePosition(slides, index, SaveData.getSaved(), passed));
}

/** What should be on screen now. */
export function currentTarget(): Target {
  return resolvePosition(Json.get(), SaveData.getSaved(), readPosition());
}
