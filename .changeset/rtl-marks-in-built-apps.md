---
'@ghostvue/themes': patch
---

Right-to-left pages now look right in a production build. The arrows of `GhostCalendar`, `GhostCarousel`, `GhostReasoning` and `GhostTransfer`, the fill of `GhostRating` and the motion of `GhostNavigationMenu` now follow the nearest `dir` attribute. Before, Vite's CSS minifier turned their `:dir(rtl)` selectors into a list of languages, so a page with `dir="rtl"` and an English `lang` showed them the wrong way around, and an Arabic page with `dir="ltr"` did too. With `dir="auto"` they keep the direction of the `dir` attribute around it.
