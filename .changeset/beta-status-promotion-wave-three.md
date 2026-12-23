---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

5 more components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

Promoted (`@ghostvue/vue`): `GhostFileUpload`, `GhostGantt`, `GhostLineChart`, `GhostQueryBuilder` and `GhostScrollSpy`. The themed `GhostScrollSpy` in `@ghostvue/themes` is promoted with its root.

Their compound parts (such as `GhostScrollSpyLink`) and the other themed wrappers keep `experimental` in their own manifests until they meet the bar themselves. `GhostBoard` and `GhostScheduler` stay `experimental` for now.
