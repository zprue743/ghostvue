---
'@ghostvue/themes': minor
---

Scoped styles now reach themed components that wrap their root. `GhostAvatar`, `GhostBadge`, `GhostButton`, `GhostCheckbox`, `GhostCheckboxGroup`, `GhostField`, `GhostInput`, `GhostInteractiveSurface`, `GhostKbd`, `GhostLink`, `GhostMenubar`, `GhostPagination`, `GhostProgress`, `GhostRadioGroup`, `GhostSeparator`, `GhostSlider`, `GhostSpinner`, `GhostStepper`, `GhostSwitch`, `GhostTextarea`, `GhostToolbar`, `GhostTable`, `GhostDataTablePreset` and `GhostDataTableTable` copy the consumer's `<style scoped>` attribute from their `.ghost-themed-scope` wrapper to the element that receives `class`.

A scoped `.plans { gap: 0 }` on `GhostRadioGroup` used to match nothing and now applies to its `<fieldset>`. Review scoped rules on these components before upgrading: rules that silently did nothing will start to apply. Rules written with `:deep()` from your own element keep working. Portaled content roots are unchanged.
