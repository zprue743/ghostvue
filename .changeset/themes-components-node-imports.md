---
'@ghostvue/themes': patch
---

`@ghostvue/themes/components` now loads in plain Node. Relative imports in the published `dist` JavaScript name their `.js` file, so a server that keeps `@ghostvue/themes` external (for example a headless-mode Nuxt app that imports a few themed components by hand) no longer fails with `ERR_MODULE_NOT_FOUND` and needs no `build.transpile` entry for this entry point. The main `@ghostvue/themes` entry still imports `default.css` and still needs a bundler or `build.transpile` during server rendering; the Nuxt guide now says so. Export names are unchanged.
