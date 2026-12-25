---
'@ghostvue/vue': patch
---

`GhostSelectTrigger`, `GhostPopoverTrigger`, `GhostDialogTrigger`, `GhostDrawerTrigger` and `GhostCollapsibleTrigger` keep a `tabindex` you pass. They dropped it on their default `<button>` and on a component host, so a grid or toolbar that moves focus itself could not take them out of the Tab order. Tab out of an open popover or select list now also continues from the trigger's place when the trigger is not a Tab stop.
