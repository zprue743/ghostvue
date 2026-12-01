---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostRadioCard` and `GhostCheckboxCard` (experimental), card-shaped members of `GhostRadioGroup` and `GhostCheckboxGroup`. Each renders a native `<label>` around the group's existing radio or checkbox, so a click anywhere on the card selects it with no script, and the group keeps its model, form submission, reset, and keyboard behavior. The card root mirrors `data-state="checked"` and `data-disabled` for styling. The default slot names the option through `aria-labelledby`, and an optional `description` slot becomes its accessible description. The themed cards reuse the card surface tokens, draw a doubled primary border and selected tint, show one focus ring on the card, and keep a thicker `Highlight` border in forced colors.

Fix: `GhostRadioGroupItem` now calls a consumer `@change` listener after its own handler instead of dropping it.
