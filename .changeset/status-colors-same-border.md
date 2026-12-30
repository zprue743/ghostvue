---
'@ghostvue/themes': patch
---

`defineTheme` makes a theme from every valid status color. A few, such as `warning: '#f0c16f'`, gave light and dark mode the same border color, and the call threw an error that named no input.
