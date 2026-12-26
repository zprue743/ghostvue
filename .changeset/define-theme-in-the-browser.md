---
'@ghostvue/themes': minor
---

`defineTheme` now runs in the browser too, for theme editors and live color previews. Import it from `@ghostvue/themes/define/browser`. The same input gives the same theme, and the same errors, as `@ghostvue/themes/define` in Node. Apps that do not import it ship nothing extra.
