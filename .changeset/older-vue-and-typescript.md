---
'@ghostvue/mcp': patch
'@ghostvue/vue': patch
---

`GhostFieldset` no longer reports a type error with `exactOptionalPropertyTypes` on some Vue versions, and the type declarations no longer name a Vue type that older releases do not export.

Two query builder examples, for a person picker and an issue report, now also compile with TypeScript 5.

The guides name the lowest TypeScript version that works well, the setting that server rendering with Vite needs, and a Content Security Policy for server-rendered pages.
