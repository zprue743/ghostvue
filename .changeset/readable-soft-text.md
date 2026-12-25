---
'@ghostvue/themes': patch
---

Keep soft Button and Badge text readable. The text was the same color as the tint behind it, and hover and press darkened that tint. Pressed danger buttons fell just below the 4.5:1 WCAG AA minimum in the shipped light themes, and a brand color such as `#0f766e` fell to 3.9:1. Soft text is now a little closer to the surface text color, so it is slightly darker in light mode and lighter in dark mode. Success and warning badges don't change.
