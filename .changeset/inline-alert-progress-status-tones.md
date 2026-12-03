---
'@ghostvue/themes': minor
---

Add `success` and `warning` tones to themed `GhostInlineAlert` and `GhostProgress`, with the same status-token mapping as `GhostBadge`. An inline alert reads `--ghost-status-<tone>-fg`, `-bg`, and `-border` in every variant; `solid` swaps the foreground and background and has no gradient, and outline and ghost buttons in `#actions` take the alert's text color, as in a danger alert. A progress bar fills with `--ghost-status-<tone>-fg`, and its reduced-motion pulse dips only to 80% opacity so the fill keeps at least 3:1 against the track. Existing tones and defaults are unchanged, and there is no `info` tone. With a status tone on `GhostProgress`, say the status in text through `label`, `valueText`, or visible copy linked with `aria-describedby`.
