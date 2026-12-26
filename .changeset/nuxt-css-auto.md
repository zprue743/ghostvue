---
'@ghostvue/nuxt': minor
---

`css: 'auto'` loads the palette, the shared base and only the recipes of the
themed components your templates use, instead of every recipe. The new `theme`
option writes the palette, color mode and density on `<html>` in the server
response, so the page does not flash in other colors.
