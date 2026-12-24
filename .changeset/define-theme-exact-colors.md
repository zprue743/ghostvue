---
'@ghostvue/themes': minor
---

`defineTheme` can use a brand's exact colors. `overrides` sets named surface, raised surface, text and border tokens to `{ light, dark }` colors before the contrast check, so an unreadable pair throws a `DefineThemeError` that names it. The fixed `chart.series` colors are not checked on a surface you override. `ink: 'tinted'` moves body text, focus and inverse-surface colors onto `neutralTint` instead of the fixed slate. The CLI accepts both as `--ink` and `--overrides <file.json>`. Without them, generated CSS is byte-identical.
