/**
 * The order in which ordering and fill-in slides offer their choices. Both are
 * written in answer order, so with the RANDOM setting on they are shuffled.
 */
import { shuffle } from 'lodash';
import { RANDOM } from '../../../ts/main/dataaccess/webstorage/webStorage';

export function displayOrder<T extends { text: string }>(items: T[]): T[] {
  if (!RANDOM.is()) return items;
  const out = shuffle(items);
  // A shuffle can return the answer order; move everything along one then.
  const unchanged = out.every((item, i) => item.text === items[i]!.text);
  return unchanged ? [...out.slice(1), ...out.slice(0, 1)] : out;
}
