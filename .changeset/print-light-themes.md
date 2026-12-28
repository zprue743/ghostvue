---
'@ghostvue/themes': minor
---

`defineTheme` takes `print: 'light'` (`--print light` in the script). A theme made with it prints the light palette whatever `data-ghost-mode` is set, so an app with a mode switch no longer prints light text on white paper. Without it the generated CSS is unchanged.
