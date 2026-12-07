export * from './types';
export * from './settings';
export { htmlToSpoken, toSegments } from './segments';
export { spokenForm, explanationForm, OPTION_TYPES, type SpeakableSlide } from './spoken';
export { Narrator, type NarratorState } from './narrator';
export { createWebSpeechBackend, listVoices } from './webSpeechBackend';
export { audioNeeded } from './audioNeeded';
export { parseCourseType } from './courseType';
export { findSentenceRange, markSentence, HIGHLIGHT_NAME } from './highlight';
