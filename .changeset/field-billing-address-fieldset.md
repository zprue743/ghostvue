---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
'@ghostvue/vue': patch
---

Add the native fieldset recipe for related form fields to the Field guide. `field/billing-address` groups two themed `GhostField` inputs under a fieldset and legend with a group hint, separate group and field errors, a disabled section, and the submitted `FormData` entries. `field/billing-cadence` shows a single radio question named by the legend inside `GhostRadioGroup`'s own fieldset, and `field/billing-address-headless` adapts the recipe to the headless parts. No components or exports are added.
