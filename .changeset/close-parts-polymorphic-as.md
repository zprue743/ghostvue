---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

Type a component `as` target on the dialog, drawer and popover close parts, as the triggers already do. `GhostDialogClose`, `GhostDrawerClose` and `GhostPopoverClose`, headless and themed, now check the target's props under `strictTemplates`, so `<GhostDialogClose :as="GhostButton" variant="ghost" size="sm">` type-checks and a value outside `GhostButton`'s unions is an error. The close part's own `disabled` prop still wins over the target's. No runtime behavior changes.

Compatibility: an element target now admits only that element's attributes, so an attribute that belongs to a button but not to the chosen element (`<GhostDialogClose as="div" type="button">`) becomes a type error, and `href` is now accepted with `as="a"`.
