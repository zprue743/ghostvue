---
'@ghostvue/vue': minor
---

An app that loads its routes on demand downloads only the GhostVue components that each route uses. The package used to be one file, so every route got the components of all routes. Now it has one file per module behind the same imports, and there is still one copy of each module, so a combobox from one route works inside a dialog from another. In a test app with 30 pages, a page loads 59 to 180 KiB of JavaScript instead of 290 to 316 KiB, in more files. Importing the package without a bundler, such as when a server starts, takes about 0.15 s longer, once.
