---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostDiff`, a before and after diff view. Pass two texts and it renders a table of lines with added and removed lines marked, a few unchanged lines around each change, and a marker where lines are skipped. It compares the texts without a runtime dependency, reports lines that differ only in their line ending, and takes highlighted markup through the `line` slot. File names and counts keep their reading order on right-to-left pages. `wrap` suits prose, and `contextLines` sets how much of the file stays visible. The themed version ships its recipe in `default.css` and as `recipes/diff.css`.
