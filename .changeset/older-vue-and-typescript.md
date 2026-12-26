---
'@ghostvue/mcp': patch
'@ghostvue/vue': patch
---

The type declarations no longer name a Vue type that only Vue 3.5.30 and newer export, so projects on an older 3.5 release can check them without `skipLibCheck`. `GhostFieldset` also no longer reports a type error there with `exactOptionalPropertyTypes`.

Two query builder examples, for a person picker and an issue report, now also compile with TypeScript 5.

The guides name the lowest Vue and TypeScript versions that work well, the setting that server rendering with Vite needs, and a Content Security Policy for server-rendered pages.
