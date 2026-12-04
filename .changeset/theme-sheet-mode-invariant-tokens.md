---
'@ghostvue/themes': patch
---

Shrink the generated token sheets (`tokens.css`, `calm.css`, `vibrant.css`,
`mono.css`, and `defineTheme` output) by about 42% minified. Tokens that are the
same in light and dark (type, spacing, control sizes, radius, motion, opacity)
are now declared once per theme host instead of in every mode rule, and mode
rules carry only the tokens that change between light and dark. Each sheet goes
from about 143 KB to 83 KB minified and from about 7.6 to 5.9 kB gzipped.

This also fixes a nested `data-ghost-mode` element resetting those tokens to
their comfortable defaults. A dark island inside a compact or spacious host,
or under a touch pointer, now keeps the host's density and touch sizing, and
token overrides set on an ancestor wrapper reach it. No token names, selectors,
or attributes change, and selectors keep zero specificity.
