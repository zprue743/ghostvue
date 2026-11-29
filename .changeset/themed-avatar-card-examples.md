---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
---

`avatar/team-roster` now shows each avatar fallback case: a photo that loads, a photo that fails and keeps its initials, a member with no photo, and a release bot with an icon in the `fallback` slot. `card/project-summary` gives its action card a real **View logs** link and a **Deploy** button that reports the queued deploy in a mounted status line, beside the whole-card runbook link. The headless Avatar, Badge, Card and Separator examples keep their IDs and source.
