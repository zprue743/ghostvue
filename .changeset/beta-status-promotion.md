---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

44 components move from `experimental` to `beta`: their manifests (and the published `manifest.json` collections and docs badges) now declare `status: "beta"`. Beta means the API and spec are approved, documented and checked in CI, and a breaking change now needs a Changeset with migration notes, preferably after a deprecation (see the [component stability policy](https://github.com/zprue743/ghostvue/blob/master/docs/standards/component-stability.md)). No runtime behavior or type changes.

Promoted (`@ghostvue/vue`): `GhostAccordion`, `GhostAvatar`, `GhostBadge`, `GhostButton`, `GhostCard`, `GhostChatMessage`, `GhostCheckbox`, `GhostCheckboxGroup`, `GhostCollapsible`, `GhostContextMenu`, `GhostDataGrid`, `GhostDataTable`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostEmptyState`, `GhostField`, `GhostInlineAlert`, `GhostInput`, `GhostInteractiveSurface`, `GhostKbd`, `GhostLink`, `GhostMenubar`, `GhostNumberInput`, `GhostPagination`, `GhostPresence`, `GhostProgress`, `GhostRadioGroup`, `GhostScrollArea`, `GhostSegmentedControl`, `GhostSelect`, `GhostSeparator`, `GhostSkeleton`, `GhostSlider`, `GhostSpinner`, `GhostSwitch`, `GhostTable`, `GhostTabs`, `GhostTagsInput`, `GhostTextarea`, `GhostToggleGroup`, `GhostToolbar`, `GhostTooltip` and `GhostVisuallyHidden`; also the themed `GhostTagsInput` in `@ghostvue/themes`.

Compound parts (such as `GhostDialogContent`) and the other themed wrappers keep `experimental` in their own manifests until they record their own evidence. Everything else stays `experimental`.
