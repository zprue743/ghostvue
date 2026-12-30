---
'@ghostvue/vue': minor
---

In the `days` view of `GhostScheduler`, an event no longer shows the date that its column names: "9:00 AM to 10:00 AM, 1 hour" instead of "Monday, June 7 at 9:00 AM to Monday, June 7 at 10:00 AM, 1 hour". An end on another day keeps its date, and so do row names and what screen readers get. The Time cell then holds both texts, so a test that compares its whole text needs a change: look for the row by its accessible name.
