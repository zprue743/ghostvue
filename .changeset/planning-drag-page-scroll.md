---
'@ghostvue/vue': patch
---

A drag in `GhostScheduler` and `GhostGantt` follows scrolling of the page and of scrolling containers around the component. Scrolling the page with a wheel or trackpad during a drag used to leave the event or bar behind the pointer by the scrolled distance, and the drop used the position it had fallen back to. The event or bar now stays under the pointer, the drop requests the time or dates there, and scrolling at the edges starts where the edges are after the page has moved.
