---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostCodeBlock` gets line numbers, wrapping and keyboard access to a limited height.

- **Fixed:** a code block whose height is limited with CSS is now a named tab stop when its lines do not fit, so a keyboard user can reach the last one. `data-overflow` and `viewportOverflow` can therefore also be `vertical` or `both`. CSS for `[data-overflow='horizontal']` does not match when both directions overflow.
- **New:** `GhostCodeLines` in the default slot shows line numbers from any `startLine`, and marks `highlightedLines` with a tint, a bar and the hidden word "Highlighted". Numbers are never copied. Its `line` slot takes highlighted tokens.
- **New:** `wrap` breaks long lines instead of scrolling sideways. The root then has `data-wrap`.
- `GhostCodeBlockMessages` has a new required member, `highlighted`. The `messages` prop takes any part of it, so templates do not change. Code that builds the whole object has to add it.
