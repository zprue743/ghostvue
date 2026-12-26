---
'@ghostvue/vue': minor
---

`GhostSparkline` draws a trend at the size of a word, for a tile, a table cell or a sentence.

- It takes a plain list of numbers. `null` is a missing value: a gap in the line, never a 0.
- Its accessible name is a text summary of the first, last, lowest and highest value, and of how many are missing. Change the words with `messages.summary`.
- It is not a Tab stop and has no hover. CSS sets its size, and it takes the text color around it.
- Pass the same `valueDomain` to several sparklines to compare them.
