---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

- A small `GhostKbd` keeps room around longer keys such as Shift and Enter in
  compact density.
- `GhostButton` logs `GHOST295` in development when it gets `as`, `href` or
  `to`, and names `GhostLink` with `appearance="button"` instead.
- `GhostInteractiveSurface` accepts a readonly array in `effects`, so a list
  declared `as const` can be bound.
