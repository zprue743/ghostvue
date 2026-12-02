---
'@ghostvue/vue': minor
'@ghostvue/themes': minor
---

Add `GhostStepper`, a progress indicator for multi-step flows. It renders a labelled `nav` with an ordered list of native button triggers, marks the current step with `aria-current="step"`, and reads each step's position, label and status ("Completed" or "Has errors") as its accessible name. `navigation` sets which steps can be reached: `linear` (the default: earlier steps, completed steps, and the first step that is not complete), `free`, or `none` for a non-interactive status display. `v-model` is typed from the `value` of the `steps` you pass, and steps can carry `description`, `completed`, `invalid` and `disabled`. When the trigger with focus becomes disabled or is removed, focus moves to the current step. Slots replace the indicator, label, description and separator. `useGhostStepper` exposes the same reachability model for fully custom markup.

The themed `GhostStepper` in `@ghostvue/themes` adds `size` (`sm`, `md`, `lg`), uses the `control.size` tokens for its targets, supports vertical layouts, and hides labels other than the current step's when the stepper is too narrow for them. New development warnings: GHOST025 (no steps), GHOST026 (duplicate step value) and GHOST027 (`modelValue` matches no step).
