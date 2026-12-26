---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Give the parts and themed versions of `beta` components the same `beta` label as the component they belong to: 200 manifests, for example `GhostSelectTrigger`, `GhostDialogContent`, `GhostToast` and the themed `GhostButton`. From now on a breaking change to one of them comes with migration notes, as for the component itself. Six parts stay `experimental` until an example shows them: `GhostCalendarCell`, `GhostContextMenuGroup`, `GhostMenubarGroup`, `GhostSegmentedControlIndicator`, `GhostSelectGroup` and `GhostSelectLabel`. Their manifests, like all others, also ship in `manifest.json` and through the MCP server. Descriptions that were still generated placeholders, such as those of the breadcrumb, command palette and scroll spy parts, are now written out.
