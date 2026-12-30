---
'@ghostvue/themes': patch
---

Danger text now has at least 4.5:1 in dark dialogs, drawers and the command palette. An outline or ghost `GhostButton` with `tone="danger"` had about 4.3:1 there. The dark value of `elevation.4.bg`, which these surfaces use, is slightly darker: `#2d333b` instead of `#323840` in the default theme. Themes from `defineTheme` get the same change when you generate them again, unless they set `elevation.4.bg` themselves.
