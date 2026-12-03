---
'@ghostvue/mcp': patch
---

Links in the bundled docs corpus that `search_docs` searches now resolve. The API reference index and component guides linked to generated per-component reference pages that the bundle does not ship; those links now name the `get_component` call (component `name` and `package`) that returns the same data. Links to other docs pages outside the bundle, such as specs not listed in the sidebar, now point at `https://ghostvue.dev`. The bundler refuses to build when a bundled docs page links, by a relative or site path, to a page the bundle does not contain.
