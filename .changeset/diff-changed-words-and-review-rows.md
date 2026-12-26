---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostDiff` can mark changed words and show your content below a line.

**Changed words.** Render the new `GhostDiffWords` in the `line` slot to mark the words that changed inside a line. The themed diff gives them a stronger tint and an underline.

**Content below a line.** The new `belowLine` slot adds a row below a line, for example with Accept and Reject for one change, or with comments. Its `hunk` describes the change that ends with that line.

`GhostDiffLine` gains `counterpart`, the text a changed line is compared with. If you build such objects yourself, for example in a test, add it. A diff that uses none of this renders as before.
