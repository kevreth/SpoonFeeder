// Settings for npm-check-updates, which `yarn upgrade` runs.
//
// These packages are offered patch releases only. Remove one once its blocker is
// gone.
//
// typescript: vue-tsc and typescript-eslint fail on TypeScript 7. See CTX-004
//   in the workspace docs.
// vite: @quasar/app-vite 3.10.4 accepts only 8.3.x. A newer vite installs a
//   second copy, and vitest.config.ts can no longer find @vitejs/plugin-vue.
const patchOnly = ['typescript', 'vite'];

export default {
  target: (name) => (patchOnly.includes(name) ? 'patch' : 'latest'),
};
