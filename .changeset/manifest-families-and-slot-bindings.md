---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
'@ghostvue/mcp': patch
---

The component data in `@ghostvue/vue/manifest.json`, `@ghostvue/themes/manifest.json` and the MCP server now says which components belong together, which headless component a themed one wraps, and what every slot receives. Slots with generic bindings, such as the Board card, the Stepper step and the DataTable default slot, used to look empty, and column slots were not listed at all. The new fields are optional, so older component data stays valid.
