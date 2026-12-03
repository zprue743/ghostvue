---
'@ghostvue/themes': patch
---

Fix nested theme hosts in the generated token sheets (`tokens.css`, `calm.css`,
`vibrant.css`, `mono.css`, and `defineTheme` output). A nested
`data-ghost-theme` host that also sets `data-ghost-mode` keeps its own palette
whatever theme an ancestor uses and whatever order the sheets load in, and its
own `data-ghost-density` applies under an ancestor that pins
`data-ghost-mode`. Rules that reach below a host now sit in `@scope` and stop
at the next nested host, so each element follows its nearest theme host.
Selectors keep zero specificity. Each sheet grows by about 1.9 kB gzipped.
