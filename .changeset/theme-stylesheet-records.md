---
'@ghostvue/themes': patch
---

`@ghostvue/themes/manifest.json` now lists the palettes and every component stylesheet in the order to load them, with the stylesheets each one needs first. An app that does not load `default.css` can read there that the date picker also needs the calendar and dialog recipes. The theme guide has the same list.
