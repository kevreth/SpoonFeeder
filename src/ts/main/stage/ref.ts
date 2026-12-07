/** Split `<stage>/<state>` on the first slash. */
export function parseStageRef(ref: string): { id: string; state: string } | null {
  const i = ref.indexOf('/');
  if (i <= 0 || i === ref.length - 1) return null;
  return { id: ref.slice(0, i), state: ref.slice(i + 1) };
}
