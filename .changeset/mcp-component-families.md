---
'@ghostvue/mcp': patch
---

`get_component` answers with a component and all its parts in one request, or with up to ten components when you pass `names`. Props, events and slots are one line each, a themed component includes the headless props it forwards, and the answer has the import to copy and the stylesheets the component needs. `detail: "styling"` adds the styling hooks. Pass `detail: "full"` for the complete manifest, which is the old answer.
