---
'@ghostvue/vue': patch
---

`GhostPortal` no longer throws `Cannot read properties of null (reading 'insertBefore')` after mount when a selector `to` matches nothing, or matches an element rendered later in the same tree without `defer`. The content now stays inline and development builds log `GHOST123` with the selector. This also applies to every overlay's `portalTo`.
