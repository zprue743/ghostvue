---
'@ghostvue/themes': patch
---

Themed `GhostSeparator` no longer wraps its root in a `span.ghost-themed-scope`, so `as="li"` renders valid list markup. The recipe attaches through `data-themed` on the separator root, which is now the component's `$el`.
