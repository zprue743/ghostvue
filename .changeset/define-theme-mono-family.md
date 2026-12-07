---
'@ghostvue/themes': minor
---

`defineTheme()` accepts a `monoFamily` input (and the `define-theme` CLI a `--mono-family` flag) so a generated theme can set its own code face. It sets only `--ghost-type-family-mono`, which prose inline code, bare `pre`, `kbd`, and `GhostCodeBlock` read, under `[data-ghost-theme='name']`. It is validated like `fontFamily` and does not load fonts. `fontFamily` still does not change the code face, and omitting `monoFamily` generates the same CSS as before. The input is unrelated to the `mono` flagship palette.
