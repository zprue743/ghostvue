---
'@ghostvue/themes': patch
---

Make the palette stylesheets about 30% smaller once minified, and 7% to 18% smaller once gzipped. A color that differs between light and dark is now declared with both values instead of being repeated in up to eight rules. Every token computes to the same value as before, including in nested light and dark sections, nested themes and print. If you check in `paletteCss` sheets from `defineTheme`, generate them again, because the shared sheet they are stamped for has changed.
