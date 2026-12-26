---
'@ghostvue/vue': minor
---

New entry point `@ghostvue/vue/devtools`: `connectGhostDevtools(app)` adds a "GhostVue" group to the state of a component in Vue DevTools, with its parts, theme tokens and warnings. It needs `@vue/devtools-api` 8 in the application, and a production build contains none of it. It is experimental in this release.
