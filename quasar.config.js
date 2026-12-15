/* eslint-env node */

/*
 * This file runs in a Node context (it's NOT transpiled by Babel), so use only
 * the ES6 features that are supported by your Node version. https://node.green/
 */

// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-js

import { defineConfig } from '#q-app';
import fs from 'node:fs';
import path from 'node:path';

const coursesDir = path.resolve(import.meta.dirname, 'src/courses');
const libDir = path.resolve(import.meta.dirname, 'lib');
// Generated narration clips (PRD-023): not committed, hosted next to the web app.
const voiceDir = path.resolve(import.meta.dirname, 'voice-packs');
let bundleVoice = false;

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDirSync(s, d);
    else fs.copyFileSync(s, d);
  }
}

let outDir = '';

const coursesPlugin = {
  name: 'courses-static',
  configResolved(config) {
    outDir = config.build.outDir;
  },
  configureServer(server) {
    server.middlewares.use('/voice-packs', (req, res) => {
      const filePath = path.join(voiceDir, path.normalize(decodeURIComponent((req.url || '/').split('?')[0])));
      if (!filePath.startsWith(voiceDir) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.setHeader('Content-Type', filePath.endsWith('.mp3') ? 'audio/mpeg' : 'application/json');
      fs.createReadStream(filePath).pipe(res);
    });
    server.middlewares.use('/courses', (req, res, next) => {
      const filePath = path.join(
        coursesDir,
        decodeURIComponent(req.url || '/'),
      );
      try {
        if (fs.statSync(filePath).isFile()) {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
      } catch (_) {}
      next();
    });
  },
  closeBundle() {
    if (outDir && bundleVoice && fs.existsSync(voiceDir))
      copyDirSync(voiceDir, path.join(outDir, 'voice-packs'));
    if (outDir) {
      copyDirSync(coursesDir, path.join(outDir, 'courses'));
      copyDirSync(coursesDir, path.join(outDir, 'src', 'courses'));
      copyDirSync(libDir, path.join(outDir, 'lib'));
    }
  },
};

export default defineConfig(function (ctx) {
  // Installed apps of ADULT courses carry no audio (ADR-032).
  bundleVoice = ctx.modeName === 'spa' || ctx.modeName === 'pwa';
  return {
    supportTS: true,
    eslint: {
      // fix: true,
      // include = [],
      // exclude = [],
      // rawOptions = {},
      warnings: true,
      errors: true,
    },

    // https://v2.quasar.dev/quasar-cli-vite/prefetch-feature
    // preFetch: true,

    // app boot file (/src/boot)
    // --> boot files are part of "main.js"
    // https://v2.quasar.dev/quasar-cli-vite/boot-files
    boot: ['i18n', 'axios', 'sfLoad'],

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#css
    css: ['app.scss', 'style1.css', 'quasar.css'],

    // https://github.com/quasarframework/quasar/tree/dev/extras
    extras: [
      // 'ionicons-v4',
      // 'mdi-v5',
      // 'fontawesome-v6',
      // 'eva-icons',
      // 'themify',
      // 'line-awesome',
      // 'roboto-font-latin-ext', // this or either 'roboto-font', NEVER both!

      'roboto-font', // optional, you are not bound to it
      'material-icons', // optional, you are not bound to it
    ],

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#build
    build: {
      // app-vite 3 no longer provides the `src` alias that app-vite 2 did;
      // components import assets as 'src/img/...'.
      alias: {
        src: path.resolve(import.meta.dirname, 'src'),
      },
      // Becomes import.meta.env.DEFAULT_COURSE, already JSON-stringified.
      defineEnv: {
        DEFAULT_COURSE: process.env.COURSE || 'test',
      },
      target: {
        browser: ['es2019', 'edge88', 'firefox78', 'chrome87', 'safari13.1'],
        node: 'node16',
      },

      vueRouterMode: 'hash', // available values: 'hash', 'history'
      // vueRouterBase,
      // vueDevtools,
      // vueOptionsAPI: false,

      // rebuildCache: true, // rebuilds Vite/linter/etc cache on startup

      // publicPath: '/',
      // analyze: true,
      // env: {},
      // rawDefine: {}
      // ignorePublicFolder: true,
      // minify: false,
      // polyfillModulePreload: true,
      // distDir

      extendViteConf(viteConf) {
        viteConf.plugins = (viteConf.plugins || []).concat(coursesPlugin);
        viteConf.server = viteConf.server || {};
        viteConf.server.watch = { usePolling: true };
      },
      // viteVuePluginOptions: {},
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#devServer
    devServer: {
      // https: true
      open: !process.env.CHOKIDAR_USEPOLLING, // suppressed during test:e2e
    },

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#framework
    framework: {
      config: {
        loading: {},
      },

      // iconSet: 'material-icons', // Quasar icon set
      // lang: 'en-US', // Quasar language pack

      // For special cases outside of where the auto-import strategy can have an impact
      // (like functional components as one of the examples),
      // you can manually specify Quasar components/directives to be available everywhere:
      //
      // components: [],
      // directives: [],

      // Quasar plugins
      plugins: ['Loading'],
    },

    // animations: 'all', // --- includes all animations
    // https://v2.quasar.dev/options/animations
    animations: [
      'zoomOutDown',
      'fadeInLeft',
      'fadeOutRight',
      'slideInDown',
      'slideOutUp',
      'zoomInUp',
    ],

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#sourcefiles
    sourceFiles: {
      rootComponent: './src/vue/App.vue',
      router: './src/vue/router/index',
      store: './src/vue/stores/index',
      //   registerServiceWorker: 'src-pwa/register-service-worker',
      //   serviceWorker: 'src-pwa/custom-service-worker',
      //   pwaManifestFile: 'src-pwa/manifest.json',
      //   electronMain: 'src-electron/electron-main',
      //   electronPreload: 'src-electron/electron-preload'
    },

    // https://v2.quasar.dev/quasar-cli-vite/developing-ssr/configuring-ssr
    ssr: {
      // ssrPwaHtmlFilename: 'offline.html', // do NOT use index.html as name!
      // will mess up SSR

      // extendSSRWebserverConf (esbuildConf) {},
      // extendPackageJson (json) {},

      pwa: false,

      // manualStoreHydration: true,
      // manualPostHydrationTrigger: true,

      prodPort: 3000, // The default port that the production server should use
      // (gets superseded if process.env.PORT is specified at runtime)

      middlewares: [
        'render', // keep this as last one
      ],
    },

    // https://v2.quasar.dev/quasar-cli-vite/developing-pwa/configuring-pwa
    pwa: {
      workboxMode: 'generateSW', // or 'injectManifest'
      injectPwaMetaTags: true,
      swFilename: 'sw.js',
      manifestFilename: 'manifest.json',
      useCredentialsForManifestTag: false,
      // extendGenerateSWOptions (cfg) {}
      // extendInjectManifestOptions (cfg) {},
      // extendManifestJson (json) {}
      // extendPWACustomSWConf (esbuildConf) {}
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-cordova-apps/configuring-cordova
    cordova: {
      // noIosLegacyBuildFlag: true, // uncomment only if you know what you are doing
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-capacitor-apps/configuring-capacitor
    capacitor: {
      hideSplashscreen: true,
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-electron-apps/configuring-electron
    electron: {
      // extendElectronMainConf (esbuildConf)
      // extendElectronPreloadConf (esbuildConf)

      inspectPort: 5858,

      bundler: 'packager', // 'packager' or 'builder'

      packager: {
        // https://github.com/electron-userland/electron-packager/blob/master/docs/api.md#options
        // OS X / Mac App Store
        // appBundleId: '',
        // appCategoryType: '',
        // osxSign: '',
        // protocol: 'myapp://path',
        // Windows only
        // win32metadata: { ... }
      },

      builder: {
        // https://www.electron.build/configuration/configuration

        appId: 'quasar-project',
      },
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-browser-extensions/configuring-bex
    bex: {
      contentScripts: ['my-content-script'],

      // extendBexScriptsConf (esbuildConf) {}
      // extendBexManifestJson (json) {}
    },
  };
});
