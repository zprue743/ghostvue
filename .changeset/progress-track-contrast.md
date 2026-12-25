---
'@ghostvue/themes': patch
---

Themed `GhostProgress` draws its track from `--ghost-border-muted` instead of `--ghost-border-default`, so the fill keeps at least 3:1 against the track in every tone in the bundled themes. In dark mode, `accent` and `danger` fills were at about 2.1 to 2.4:1. The track is a little fainter against the page.
