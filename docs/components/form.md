# GhostForm

`GhostForm` and `useGhostForm` provide schema-backed form submission,
progressive field error visibility, async validation race protection, and
native form reset coordination built on
[Standard Schema v1](https://standardschema.dev/) (`~standard`). Import
`GhostForm` and `useGhostForm` from `@ghostvue/vue`.

## Schema validation and transformation

<GhostExample id="form/profile-schema" />

Consumers keep ownership of reactive `values` (`v-model` on `GhostInput`,
`GhostSelect`, `GhostRadioGroup`, and other controls). When validation passes,
`@submit` receives the transformed schema `output` (`StandardSchemaV1.InferOutput<TSchema>`)
without mutating `values`. Named `<GhostField name="...">` descendants derive
`invalid`, `aria-invalid="true"`, `<GhostFieldError />` copy, and
`aria-describedby` links automatically, while an unnamed `<GhostField>` stays
purely prop-driven.

## Async checks and server errors

<GhostExample id="form/async-validation" />

When `validate()` returns a Promise, `isValidating` stays `true` only for the
latest validation epoch; out-of-order resolutions and stale results after
`reset()` are discarded. Inside `<GhostForm @submit>`, call `waitUntil(promise)`
to keep `isSubmitting`, `aria-busy="true"`, and duplicate-submit protection
active until an async save settles, and use `setFieldErrors` / `setFormErrors`
to map server validation responses back into fields or a `GhostInlineAlert`.

## Nested paths and composite controls

<GhostExample id="form/nested-webhooks" />

Canonical dot-paths (`billing.postalCode`, `endpoints.0.url`) map nested object
and array issues directly to `<GhostField :name="...">`. Composite popups such
as `GhostSelect` keep `Enter` inside the open listbox and defer blur validation
until focus leaves both the field and its controlled popup.

## Standard Schema v1 compatibility

`GhostForm` accepts any Standard Schema v1 validator (`Zod`, `Valibot`,
`ArkType`, `Yup`, or an inline `~standard` object) with zero extra runtime
dependencies:

```ts
import { z } from 'zod'
import { GhostForm, type GhostFormSubmitPayload } from '@ghostvue/vue'

const schema = z.object({
  seats: z.coerce.number().int().min(1),
})
```

- Missing, empty (`[]`), or symbol-containing issue paths map to `formErrors`.
- String and numeric path segments join with `.` into `fieldErrors`.
- By default (`validateOn="submit"`, `revalidateOn="change"`), fresh forms avoid
  premature errors until the first submit, then revalidate on edit as the user
  repairs values.

## SSR and `initialIssues`

Neither `GhostForm` nor `useGhostForm` runs `schema['~standard'].validate()`
during `setup()` or SSR. Pass `initialIssues` from a server action or loader to
render seeded field and form errors immediately on the server with deterministic
hydration and zero `aria-describedby` mismatches.

## Accessibility

- Renders a native `<form>` element (`novalidate` by default so Standard Schema
  v1 owns validation messages while input `type` and `required` hints remain).
- On failed submit (`focusInvalidOnSubmit="true"`), moves focus after DOM flush
  to the first enabled focusable `[aria-invalid="true"]` control (or the first
  enabled radio inside an invalid `GhostRadioGroup`), unless focus already sits
  inside an active external modal trap.
- Sets `aria-busy="true"` during active submission while leaving background
  `blur`/`change` checks quiet.
- Leaves form controls enabled during pending submits so keyboard focus is
  never dropped to `<body>`.

## Advanced: headless composable

For custom form hosts without `<GhostForm>`, call `useGhostForm` and spread
`form.formProps.value` onto a native `<form>` element:

<GhostExample id="form/composable" />

## API

See the [generated component reference](/reference/) for the complete machine-readable
contract and [the approved GhostForm specification](/specs/form) for full
state and race invariants.

<!-- @generated docs-api:vue/ghost-form begin -->

<!-- Source: packages/vue/manifests/ghost-form.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                   | Type                                | Default    | Description                                                                           |
| ---------------------- | ----------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| `focusInvalidOnSubmit` | `boolean`                           | `true`     | Moves focus after DOM flush to the first focusable invalid control when submit fails. |
| `initialIssues`        | `readonly StandardSchemaV1.Issue[]` | —          | Optional seed issues partitioned synchronously at setup without calling `validate()`. |
| `novalidate`           | `boolean`                           | `true`     | Sets HTML `novalidate` on `<form>` so Standard Schema v1 owns submit validation.      |
| `revalidateOn`         | `GhostFormValidateTrigger`          | `"change"` | Trigger that re-validates a field once it has visible issues or after submit.         |
| `schema`               | `TSchema`                           | Required   | Standard Schema v1 validator (`schema['~standard'].version === 1`).                   |
| `schemaOptions`        | `StandardSchemaV1.Options`          | —          | Optional vendor options forwarded as the second argument to `validate()`.             |
| `validateOn`           | `GhostFormValidateTrigger`          | `"submit"` | Trigger that first reveals issues on an untouched field before the first submit.      |
| `values`               | `NoInfer<TValues>`                  | Required   | Consumer-owned input state passed to `schema['~standard'].validate`.                  |

| Event     | Payload                                                                  | Description                                                                                                  |
| --------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `invalid` | `GhostFormInvalidPayload<TValues>`                                       | Emitted when a submit attempt fails schema validation on an active epoch.                                    |
| `reset`   | `Event \| null`                                                          | Emitted after imperative reset() or a non-cancelled native form reset completes.                             |
| `submit`  | `GhostFormSubmitPayload<StandardSchemaV1.InferOutput<TSchema>, TValues>` | Emitted with transformed schema output and waitUntil/setFieldErrors helpers when submit validation succeeds. |

| Slot      | Slot props | Description                                                                           |
| --------- | ---------- | ------------------------------------------------------------------------------------- |
| `default` | —          | Form controls, GhostField instances, and action buttons receiving GhostFormSlotProps. |

<!-- @generated docs-api:vue/ghost-form end -->
