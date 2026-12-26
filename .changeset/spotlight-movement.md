---
'@ghostvue/vue': patch
'@ghostvue/themes': patch
---

The pointer glow of `GhostInteractiveSurface`, `GhostCard` and `GhostButton` costs less and leaves smoothly.

- When the pointer leaves, the glow fades out where it was. It used to jump to the center, and its opacity could bounce back.
- `--ghost-pointer-x` and `--ghost-pointer-y` keep their last values after the pointer leaves. `--ghost-pointer-nx` and `--ghost-pointer-ny` still return to 0.
- Moving the pointer moves a painted layer instead of painting the gradient again. The gradient is now on `[data-part='glow']::before`; if you replaced the `background` of `[data-part='glow']`, set it there.
- A surface listens to scrolling, resizing and tab changes only while the pointer is over it. The glow also follows when the page scrolls under a still pointer.
