---
'@ghostvue/vue': patch
---

Fix keyboard focus in `GhostAccordion` around a disabled item whose trigger renders a non-button element (`as="div"`). That trigger has `aria-disabled="true"` and no `tabindex`, so it cannot take focus, but it stayed in the arrow-key sequence: `ArrowDown` / `ArrowUp` / `Home` / `End` stopped in front of it, and the root `focus()` did nothing when it came first. Such triggers are now skipped. The locked open trigger in non-collapsible `type="single"` mode stays in the sequence. The root `blur()` now also removes focus from the trigger or panel content that holds it; it used to blur only the root `div`, which never has focus.
