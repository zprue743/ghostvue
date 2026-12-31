---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

In the agenda of `GhostScheduler`, shaded times are now listed under the heading of their day, above its events. They were one long list above the first day, which pushed it off a phone's screen. Each leaves out the date of its heading ("Closed, 6:00 PM to Tuesday, February 9 at 8:00 AM"), and one over several days is under each of them. The part `shaded-list` can therefore be there more than once in the agenda, inside `day`. A `messages.shadedInterval` of your own is called for each day and gets the shorter text from `format.interval`. The timeline and the day columns do not change.
