---
'@ghostvue/eslint-plugin': minor
---

Four new rules in `configs.recommended`. `ghostvue/no-unknown-events` reports a listener for an event that the component does not emit, such as `@open-change` on `GhostDialog`. `ghostvue/no-invalid-literals` reports a value that the prop does not accept, such as `variant="primary"` or `disabled="false"`. `ghostvue/require-accessible-name` reports an icon-only button without a name and components such as `GhostMeter` without a label. `ghostvue/no-deprecated` warns about deprecated components and props; there are none in this release. Existing apps can get new reports after the update.
