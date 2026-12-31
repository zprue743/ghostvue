---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

**Breaking:** 28 exports that only GhostVue itself needed, and that no guide named, are gone from `@ghostvue/vue`: context keys such as `ghostFormContextKey`, the functions that find the element behind a ref, and the steps inside the scroll spy, link, table, tooltip and hover card. `ghostToastProviderContextKey` is gone from `@ghostvue/themes` too. The upgrade page names each one and what to use instead. The guides now show the 19 others that had no guide: `useGhostAccordion`, `useGhostBreadcrumb`, `useGhostCollapsible`, `useGhostContextMenu`, `useGhostDatePicker`, `useGhostDropdownMenu`, `useGhostHoverCard`, `useGhostMenubar`, `useGhostNumberInput`, `useGhostPopover`, `useGhostRadioGroup`, `useGhostSegmentedControl`, `useGhostTableCaption`, `useGhostTableFoot`, `useGhostTabs` and `useGhostTooltip`, and the menu helpers `focusFirstMenuItem`, `focusLastMenuItem` and `getMenuItems`.
