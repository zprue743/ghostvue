---
'@ghostvue/vue': minor
---

New function `onGhostDiagnostic` hands development warnings to your code, so a test can fail on them. Each one has its `code`, `level`, `message` and `url`. The console still shows every warning, and in production the function does nothing.

The link in a console warning now opens the entry on the documentation site, such as `https://ghostvue.dev/warnings#ghost001`, not on GitHub. If a tool of yours looks for the GitHub address in the console text, change it. Match on the code, because the wording of a message can change.
