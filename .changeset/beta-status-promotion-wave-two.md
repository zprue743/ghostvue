---
'@ghostvue/vue': minor
---

18 more components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collection and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

Promoted (`@ghostvue/vue`): `GhostBreadcrumb`, `GhostCalendar`, `GhostCodeBlock`, `GhostCombobox`, `GhostCommandPalette`, `GhostDataTableViewport`, `GhostDatePicker`, `GhostForm`, `GhostHoverCard`, `GhostListbox`, `GhostPopover`, `GhostPortal`, `GhostRadioCard`, `GhostStepper`, `GhostSubmenu`, `GhostToastProvider`, `GhostTooltipProvider` and `GhostTree`.

Their compound parts (such as `GhostPopoverContent`) and themed wrappers keep `experimental` in their own manifests until they meet the bar themselves. `GhostBoard`, `GhostFileUpload`, `GhostGantt`, `GhostLineChart`, `GhostQueryBuilder`, `GhostScheduler` and `GhostScrollSpy` stay `experimental` for now.
