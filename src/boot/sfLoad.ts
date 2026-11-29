import { boot } from 'quasar/wrappers';
import { sfLoad } from '../ts/main/dom/sfLoad';

declare global {
  interface Window {
    sfLoad: typeof sfLoad;
  }
}

// Course-content inline scripts call `sfLoad('#id', 'file.html')` (PRD-002).
export default boot(() => {
  window.sfLoad = sfLoad;
});
