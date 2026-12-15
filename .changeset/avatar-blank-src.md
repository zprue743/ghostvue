---
'@ghostvue/vue': patch
---

Fix `GhostAvatar` with a whitespace-only `src`. It is now treated like an omitted `src`: the fallback shows with no `data-state`. It used to render `data-state="loading"` on the server and client and stay there, because no image probe ever ran.
