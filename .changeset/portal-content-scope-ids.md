---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Scoped styles now reach portaled content roots. The `*Content` parts of dialog, drawer, popover, hover card, tooltip, dropdown, context and menubar menus, submenus, select, combobox, command palette and date picker, the dialog, drawer and command palette overlays, and the toast viewport put the consumer's `<style scoped>` attribute on the element that receives `class`. This holds whether the part teleports or renders with `:portal="false"`, for both the headless parts in `@ghostvue/vue` and the themed parts in `@ghostvue/themes`. When the part is the single root of your component, it also gets the scope attributes Vue passes down from that component's parents, as an element root would.

A scoped `.booking-dialog { inline-size: 40rem }` on `GhostDialogContent` used to match nothing and now applies. Review scoped rules on these parts before upgrading: rules that silently did nothing will start to apply. Unscoped and `:global()` rules keep working, and `:slotted()` rules and parts rendered from render functions (no scope id) are unchanged.
