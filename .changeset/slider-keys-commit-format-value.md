---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

`GhostSlider` and `useGhostSlider` gain keys, value text and an event for finished changes.

- **Keys (behavior change):** all four arrow keys work in both orientations. `ArrowUp` and `ArrowDown` now move a focused horizontal slider, where they used to scroll the page, and `ArrowLeft` and `ArrowRight` move a vertical one, swapped in right-to-left. The channel sliders of `GhostColorPicker` get all four too.
- **`formatValue`:** a function from a value to its text. Each thumb reads out the result for its own value, so a price range says "$80" and "$240". The model and the submitted values stay numbers.
- **`commit`:** sent once when the person finishes a change, on release of the pointer or the key, with the value the slider shows then. `useGhostSlider` takes `onCommit`, and its thumb bindings now also contain `onKeyup` and `onBlur`.
