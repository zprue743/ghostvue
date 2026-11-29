---
'@ghostvue/mcp': patch
'@ghostvue/themes': patch
---

Add themed `number-input/workshop-booking`, `slider/price-filter` and `progress/report-export` examples that show reaching a numeric bound, filtering by a range in a unit, and switching a progress bar between indeterminate and determinate with row-count value text. `number-input/themed` now shows a retry delay in seconds, `slider/vertical` announces its gain as a percent, and `slider/audio-mixer` no longer passes `value-text` to its range slider, where it was ignored; the passband label carries the unit instead, and its sliders span the card. The `number-input/order-limits` and `number-input/workshop-booking` fields shrink to a phone-width card instead of pushing the increment button past it. Headless example IDs and their source are unchanged.
