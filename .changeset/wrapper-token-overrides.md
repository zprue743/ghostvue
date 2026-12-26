---
'@ghostvue/themes': minor
---

A radius or duration token set on a wrapper now reaches the components inside it. Before, `.toolbar { --ghost-action-radius: 999px }` had no effect below the wrapper, because the theme sets these tokens again on every element.

- The value holds until something nearer sets one: the same token, a different `--ghost-roundness` or `--ghost-motion-intensity`, a `data-ghost-density`, or a nested theme host.
- Under `prefers-reduced-motion: reduce`, components keep the theme's short durations.
- It needs container style queries (Chrome and Edge 111, Safari 18, Firefox 151). Older browsers keep the previous behavior.
- If your CSS already sets one of these tokens on a theme host or a wrapper, it takes effect now. Remove it if you don't want it.
- A palette sheet generated with `defineTheme().paletteCss` has to be generated again, as `checkPaletteSheet` reports.
