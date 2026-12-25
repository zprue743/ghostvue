---
'@ghostvue/vue': patch
---

A tap on a link no longer opens its `GhostHoverCard`. The tap also focuses the link, so the card used to open over the next view when a client-side route kept the link on screen or the next page was slow to load. This covers `as="a"` with an `href` and components that render a link, such as `RouterLink`. Keyboard focus, a mouse and a tap on a button trigger open the card as before.
