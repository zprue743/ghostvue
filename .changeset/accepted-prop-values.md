---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
'@ghostvue/core': minor
'@ghostvue/mcp': minor
'@ghostvue/eslint-plugin': minor
---

Show which values a prop accepts when its type has a name. Component manifests (schema 1.4.0) list them in a new `values` field, for example `end`, `start`, `top` and `bottom` for `GhostDrawerSide`. MCP `get_component` answers show them in place of the type name, and the full answer has both. The ESLint rule `no-invalid-literals` now also checks props such as the `placement` of an overlay, so it can report a wrong value that it skipped before.
