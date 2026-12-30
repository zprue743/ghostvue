---
'@ghostvue/themes': minor
---

`defineTheme` takes exact values for 66 more tokens through `overrides`: type sizes, weights and line heights, easings and springs, hover and press strength, slider tracks, glass, the four chart series colors and more. They are checked like the colors before them. `DefineThemeError` has a new `failures` list with every wrong value, or with every pair of colors that is too close and its contrast ratios, so a theme editor can mark each control. Themes that use neither generate the same CSS as before.
