---
'@ghostvue/eslint-plugin': patch
---

`ghostvue/no-unknown-props` now checks native attributes against the element that a component renders, so `checked` or `color` on `GhostButton` is reported. A component with a bound `as`, or whose element depends on its props, is still checked loosely. A prop that only the themed component has gets a message that names `@ghostvue/themes`.
