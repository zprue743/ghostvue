---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

`GhostCollapsible`, `GhostCombobox`, `GhostCommandPalette`, `GhostContextMenu`, `GhostDatePicker`, `GhostDialog`, `GhostDrawer`, `GhostDropdownMenu`, `GhostHoverCard`, `GhostPopover`, `GhostSelect`, `GhostToastProvider` and `GhostTooltip` render no element, so a `class`, `style` or other attribute passed to them is dropped. In development each now logs one [GHOST124](https://github.com/zprue743/ghostvue/blob/master/docs/warnings.md#ghost124) warning per instance that names the dropped attributes and the parts to put them on, or says to wrap the root in an element, like `GhostTabs` does with GHOST122. Before, most of these roots logged Vue's generic extraneous-attributes warning, and `GhostSelect` and `GhostCombobox` dropped the attributes silently. The same applies to the themed roots, which forward attributes to the headless ones. Production behavior is unchanged.
