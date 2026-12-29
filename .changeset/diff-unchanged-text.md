---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDiff` and `GhostDiffSideBySide` show the text when nothing changed and all
lines are asked for: two equal texts with `contextLines` set to `Infinity`, or
`hunks` that hold only unchanged lines. No line is marked, and the header still
says "No changed lines". Before, only the header was left. To keep only the
header, pass a finite `contextLines` with two texts, or an empty `hunks` array.
