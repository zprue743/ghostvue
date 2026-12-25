---
'@ghostvue/themes': patch
---

Keep an inline themed `GhostToastViewport` (`:portal="false"`) inside its container. The stack took its width from the window, so in a narrow padded container, such as a card on a phone, the toasts ran past the edge and their close buttons could be cut off.
