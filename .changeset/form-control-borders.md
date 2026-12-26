---
'@ghostvue/themes': minor
---

Text fields and select triggers have a clearer edge in light mode. Their resting border now reads the new token `control.border` (`--ghost-control-border`), which is at least 3:1 on the page in every palette and mode. It was about 1.7:1. Dark mode looks the same.

This covers input, textarea, select, combobox, number input, date and time picker, input group, password input, PIN input, tags input and prompt composer. Hover, focus, invalid and disabled borders are unchanged.

If your theme sets `--ghost-border-default` or the `border.default` override to color these borders, set `--ghost-control-border` or the new `control.border` override of `defineTheme` too. To keep the old look, set `--ghost-control-border: var(--ghost-border-default)`.
