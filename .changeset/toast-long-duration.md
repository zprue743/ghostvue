---
'@ghostvue/vue': patch
---

A toast with a `duration` longer than about 24.8 days now stays for that long. Browser timers cannot wait longer than that in one go, so the toast used to close at once.
