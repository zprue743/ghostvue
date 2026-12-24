---
'@ghostvue/vue': patch
---

`GhostButton` now logs the development warning `GHOST161` when it renders without an accessible name, for example an icon-only button with only an `aria-hidden` SVG. The message shows the button's markup and says to add text, `aria-label`, or `GhostVisuallyHidden` text. The themed `GhostButton` gets the same warning. Rendering is unchanged, and production builds strip the check.
