---
'@ghostvue/vue': patch
---

Typing an option name with a space, such as "new york", now works in an open `GhostSelect`. `Space` used to select the focused option in the middle of the name and close the list. It now continues the typed text when an option matches it, and selects otherwise, so pressing a letter and then `Space` is still a quick way to select. Moving focus with the arrow keys, `Home` or `End` starts a new search.
