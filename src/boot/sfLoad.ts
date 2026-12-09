import { defineBoot } from '#q-app';
import { sfLoad } from '../ts/main/dom/sfLoad';

declare global {
  interface Window {
    sfLoad: typeof sfLoad;
  }
}

// Course-content inline scripts call `sfLoad('#id', 'file.html')` (PRD-002).
export default defineBoot(() => {
  window.sfLoad = sfLoad;
});
