---
'@ghostvue/themes': patch
---

Fix neutral soft surfaces turning pink-brown in dark mode. The themed Badge, InlineAlert, soft Button and Avatar fills and borders now keep the palette's blue-grey instead of painting a red-shifted tint on the default and vibrant palettes. Every `color-mix()` in the theme sheets now mixes in OKLab rather than OKLCH: Chromium treats a near-grey tone and surface as having no hue in OKLCH and puts their chroma at hue 0. Toned dark-mode soft fills (danger, success, warning) and toast tints now blend with the surface's own cast, and the hover fill of a checked danger checkbox in light mode no longer passes through magenta. Light-mode soft fills are unchanged.
