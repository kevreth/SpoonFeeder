/** Finds text of ours that also appears in a source we may not copy (PRD-025). */
export interface CopiedRun {
  run: string;
  source: string;
}

const words = (text: string) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** Every run of at least `length` words of ours found in a source. */
export function copiedRuns(texts: string[], sources: { name: string; text: string }[], length = 8): CopiedRun[] {
  const ours = texts.map(words);
  const gram = (list: string[], at: number) => list.slice(at, at + length).join(' ');
  const wanted = new Set<string>();
  for (const list of ours) for (let i = 0; i + length <= list.length; i++) wanted.add(gram(list, i));

  const found = new Map<string, string>();
  for (const source of sources) {
    const list = words(source.text);
    for (let i = 0; i + length <= list.length; i++) {
      const g = gram(list, i);
      if (wanted.has(g) && !found.has(g)) found.set(g, source.name);
    }
  }

  const runs: CopiedRun[] = [];
  for (const list of ours) {
    let i = 0;
    while (i + length <= list.length) {
      const source = found.get(gram(list, i));
      if (source === undefined) {
        i++;
        continue;
      }
      let end = i + 1;
      while (end + length <= list.length && found.has(gram(list, end))) end++;
      runs.push({ run: list.slice(i, end + length - 1).join(' '), source });
      i = end + length - 1;
    }
  }
  return runs;
}
