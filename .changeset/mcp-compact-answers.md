---
'@ghostvue/mcp': patch
---

`get_examples` lists a component's examples without source, and accepts
`GhostSelect`, `ghost-select` and `select` for the same component. Fetch one
example by `id` for its exact `.vue` file, or pass `includeSource: true`. The
tool contract is now `2.0.0`: programs written for `1.0.0` can pass
`detail: "full"` to keep the old answer.
