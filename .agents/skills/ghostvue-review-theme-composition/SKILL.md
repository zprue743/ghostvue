---
name: ghostvue-review-theme-composition
description: Trace a GhostVue theme recipe regression across a preset, manually composed parts, or the docs host. Use for theme composition reviews and host-dependent styling.
---

# Review GhostVue theme composition

Use the [architecture overview](../../../docs/architecture/overview.md), [executable example standards](../../../docs/contributing/examples.md), and [catalogue review evidence](../../../docs/contributing/catalogue-review-0.1.0.md) to identify the supported composition and its owning layer.

## Reproduce the difference

Read the component guide and choose the smallest existing fixture that shows the symptom. Record the public imports, theme entry point and scope, relevant props and slot bindings, and the CSS property the consumer expects. Render the affected preset and manual composition with the same state and theme when comparing them. Check the rendered wrapper and the classes, part attributes, and state hooks where the behavior should apply.

For a docs-only symptom, run the same example in the docs and a clean consumer host at the same viewport and state. Read the upstream reset when the cascade points to it. Keep a docs override local to the example or host rule that needs it.

## Trace the property

- Inspect the computed value on the actual element or pseudo-element. Follow the winning declaration or missing match through the selector, recipe, token, and host styles as applicable. Check whether a wrapper or optional scroll region changes the selector's path.
- Fix the narrowest owning layer. Keep recipe selectors scoped to their own parts and use child paths for each supported wrapper shape. When editing a wrapper or slot, preserve the consumer's merged class and style.
- Protect the affected composition with a browser assertion on the computed property or visible behavior. Exercise a relevant nested instance to catch styles leaking across component boundaries. For review, report public reproduction steps, expected and observed values, and the proposed assertion. For a fix, run the focused fixture and record the result. Use the repository's Docker workflow for any visual baseline changes.
