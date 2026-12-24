---
'@ghostvue/vue': patch
---

`GhostHoverCardTrigger` and `GhostTooltipTrigger` rendered as `as="a"` with an `href` keep their native link semantics: they no longer get `role="button"` or an added `tabindex`, so assistive technology announces a link and `getByRole('link')` finds it. `disabled` on such a trigger stops the card or tooltip only. The link still navigates, so it no longer gets `aria-disabled`. An `a` without an `href` and other non-button tags still get `role="button"`.
