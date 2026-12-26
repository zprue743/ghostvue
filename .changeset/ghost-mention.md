---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

New component: `GhostMention` offers suggestions while someone writes in a text field, such as people after `@`, topics after `#` or commands after `/`. Choosing one replaces only the trigger text at the caret, and one undo restores it. `Enter` does not send a chat message while a suggestion is highlighted, and results that arrive late cannot be chosen by key. The field is a `GhostTextarea`, a `GhostInput` or your own component.
