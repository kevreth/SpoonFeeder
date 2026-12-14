import { SaveData } from './saveData';
import { Json } from './saveFile';
import { currentTarget } from '../../course/position/positionStore';
import { explanation } from '../../slide/explanation';

/** Explains the slide on screen once it is answered, otherwise the last one that was. */
export async function getCurrentSlideExplanation(): Promise<string> {
  const slides = Json.get();
  const saves = await SaveData.get();
  const target = currentTarget();
  const onScreen = target.kind === 'slide' ? slides[target.index] : undefined;
  const answered = (txt: string) => saves.some((s) => s.txt === txt);
  const last = saves[saves.length - 1];
  const slide =
    (onScreen && answered(onScreen.txt) ? onScreen : slides.find((s) => s.txt === last?.txt)) ?? slides[0]!;
  slide.res = SaveData.getResults(slide);
  return explanation(slide);
}
