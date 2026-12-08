import { explanationForm, spokenForm, type SpeakableSlide } from './spoken';
import { splitOption } from './clipBackend';
import { PROMPT_TEXT, VERDICT_TEXT } from './narrator';

/** Every clip a course's voice pack needs, once each (PRD-023). */
export function collectUtterances(slides: SpeakableSlide[]): string[] {
  const out = new Set<string>([VERDICT_TEXT.right, VERDICT_TEXT.wrong, PROMPT_TEXT]);
  for (const slide of slides)
    for (const seg of [...spokenForm(slide), ...explanationForm(slide)])
      splitOption(seg).forEach((t) => out.add(t));
  return [...out];
}
