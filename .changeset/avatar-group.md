---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostAvatarGroup`, a short row of overlapping avatars with a count of the rest: `<GhostAvatarGroup aria-label="Project members" :items="members" :max="4" />`. Screen readers get a list with every shown person's full name and "3 more" instead of initials and "+3". Pass `total` when only some of the people are loaded, and use the `item` and `overflow` slots for links or a popover with everyone else. Adding or removing someone keeps the others in place, so their photos don't load again.
