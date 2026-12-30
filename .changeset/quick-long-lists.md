---
'@ghostvue/themes': patch
---

Pages with many elements get their styles faster again. In 0.10.0 a week of 600 Scheduler events took about 8% longer to appear than in 0.9.0, and long tables and data grids up to 5%. A browser now skips the rules of components that a page doesn't have. Nothing looks different.
