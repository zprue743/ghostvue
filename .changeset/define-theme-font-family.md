---
'@ghostvue/themes': minor
---

`defineTheme()` accepts a `fontFamily` input (and the `define-theme` CLI a `--font-family` flag) so a generated theme can carry its own typeface. It sets both `--ghost-type-family-sans` and `--ghost-action-label-family` under `[data-ghost-theme='name']`, so action labels such as buttons, badges and checkboxes follow the theme font too. Values that could break out of the CSS declaration (`;`, braces, `<`, `>`, backslashes, parentheses, newlines, unbalanced quotes) throw. Omitting `fontFamily` generates the same CSS as before. The input does not load fonts.
