# GhostForm

`GhostForm` and its composable, `useGhostForm`, add schema-backed submission
to a native form. Field errors stay hidden until the first submit by default,
out-of-order async results are discarded, and native form reset is
coordinated. Validation runs
through any [Standard Schema v1](https://standardschema.dev/) validator. Import
both from `@ghostvue/vue`.

For a few native rules, such as a required name and a `type="email"` address,
the browser's constraint validation is enough: see the
[native validation contact form](./field.md#native-validation-without-a-schema)
built from `GhostField` parts. Reach for `GhostForm` when rules need a schema,
cross-field or async checks, transformed output, or server errors mapped to
fields. For server errors alone, it also works [without a schema](#no-schema).

## Schema validation and transformation

<GhostExample id="form/profile-schema" />

You keep ownership of the reactive form values, bound to inputs, selects,
radio groups, and other controls with `v-model`. When validation passes, the
submit event receives the schema's transformed output without mutating your
values. A [`GhostField`](./field.md) with a `name` reads its errors from the
form: it marks its control invalid, shows the message in its error part, and
links the message to the control. A field without a name stays driven by its
own props.

## Async checks and server errors

<GhostExample id="form/async-validation" />

Validation can be async. The form reports that it is validating only while
the latest check runs: results that resolve out of order, or after a reset,
are discarded. In a submit handler, pass an async save to `waitUntil(promise)`.
The form then stays submitting, busy, and protected from duplicate submits
until the save settles. Call `waitUntil` once per request when a submit makes
several: the form waits for all of them, even after one fails, and `submit()`
then rejects with the first failure.

Map server validation errors back to fields with `setFieldErrors`, or to a
[`GhostInlineAlert`](./inline-alert.md) with `setFormErrors`. Both helpers come
with the submit event and are also on the [template ref](#template-ref). The
submit event's `setFieldErrors` does nothing once the user has changed that
field, or removed its list row, since submitting, so a slow response never marks
the new value as wrong. If the row only moved, the error goes to its new place.

An error you set on a field stays until a check runs after that field has changed,
so correcting the name does not hide "This email is taken". An error on the form stays
until the next submit or `validate()`. Both also go with `clearErrors` and a reset, and
neither blocks a submit, because submitting asks the server again.

### Delay a slow check while typing {#debounce-in-schema}

The form has no delay of its own: it would also hold back simple rules, so a
corrected field would stay red. Put the delay in the schema. Return the simple
issues at once, then wait and send the request only if no newer call started.
The form already ignores a result that a newer check overtook. For a shorter
setup, `revalidate-on="blur"` checks once the user leaves the field.

```ts
let latestCall = 0

const handleSchema: StandardSchemaV1<HandleInput, HandleOutput> = {
  '~standard': {
    version: 1,
    vendor: 'app',
    async validate(raw) {
      const { slug } = raw as HandleInput
      if (slug.length < 3) {
        return {
          issues: [{ message: 'Use at least 3 characters.', path: ['slug'] }],
        }
      }
      const call = ++latestCall
      await new Promise((resolve) => setTimeout(resolve, 300))
      // A newer keystroke started another call: the form discards this one.
      if (call !== latestCall) return { issues: [] }
      const taken = await isHandleTaken(slug)
      return taken
        ? { issues: [{ message: 'This handle is taken.', path: ['slug'] }] }
        : { value: { slug } }
    },
  },
}
```

## Check a step {#validate-fields}

A wizard checks the fields of one step before it moves on. Call
`validateFields(paths, options?)` once for the whole step: the schema runs
once, whatever the number of paths, and a path covers the paths below it, so
`guests` includes `guests.0.name`. Only the issues of these paths are shown and
returned. Errors on the form stay hidden until a submit, and errors a control
reports, such as a date picker's rejected draft, count.

```ts
async function next(): Promise<void> {
  const { status } = await form.validateFields(step.fields, {
    focusInvalid: true,
  })
  if (status === 'valid') goToNextStep()
}
```

The result is `valid`, `invalid` with the step's `issues`, or `superseded`:

- If the user edits a field, leaves one, or `validateField()` runs while the
  check is still running, the call waits for that newer check and answers for
  the values it saw. An edit therefore never lets an invalid step through.
- `superseded` means nobody needs the answer any more, because a later
  `submit()`, `validate()` or `validateFields()`, a reset or an unmount came
  first. It never means valid, so pressing **Next** twice moves one step.
- With `focusInvalid: true` the first invalid control of the step takes the
  focus after the DOM update, in document order, as after a failed submit. An
  older error elsewhere in the page does not take it. Without the option the
  focus stays where it is.
- An empty list resolves to `valid` without running the schema. The check does
  not count as a submit: `hasSubmitted` and `submitCount` stay the same.

The [booking wizard](/components/stepper#themed-use) uses it.

## Forms without a schema {#no-schema}

Leave out `schema` when the browser's rules and the server's answer are enough:

```vue
<GhostForm :values="values" @submit="invite">
  <GhostField name="email" required>
    <GhostFieldLabel>Email</GhostFieldLabel>
    <GhostFieldControl v-slot="field">
      <GhostInput v-bind="field" v-model="values.email" type="email" />
    </GhostFieldControl>
    <GhostFieldError />
  </GhostField>
  <GhostButton type="submit">Invite</GhostButton>
</GhostForm>
```

- The submit event's `output` is the `values` object itself, with its type.
- `required`, `type="email"` and other native rules apply. The browser shows its
  own message and the form emits nothing. For messages in the page, use a schema.
- Calling `submit()` skips the browser's rules. Call
  `element.requestSubmit()` to apply them.
- Server errors, dirty and touched state, reset and the lock during a save work as
  with a schema.
- Do not pass a schema that starts as `undefined`: until it arrives, the form
  submits unchecked values.

## List every error

On a form that is longer than one screen, put a
[`GhostFormErrorSummary`](./form-error-summary.md) first. After a failed submit it
takes focus in place of the first invalid control, and lists every error with a link
to its field. For one or two fields, the focus on the first invalid control is
enough.

## Nested paths and composite controls

<GhostExample id="form/nested-webhooks" />

Dot paths such as `billing.postalCode` and `endpoints.0.url` map nested object
and array issues straight to the field with that name. Composite popups such
as `GhostSelect` keep `Enter` inside the open listbox and defer blur validation
until focus leaves both the field and its controlled popup.

A [date picker](/components/date-picker#use-with-ghostform) in a named field
adds its own errors to that field, such as a rejected range or an uncommitted
draft. They block submit and appear in `fieldErrors` and `issues`, but the
picker owns them, so `clearErrors` and `setFieldErrors` leave them in place.

### Lists

Change a list with ordinary array methods, such as `push`, `splice` or a sort. Errors,
touched state and focus belong to the row object, not to its position, so they
follow a row that moves and go with a row that is removed.

- Give each row a stable `:key`, such as an ID in the row. With the index as the key,
  Vue keeps the elements in place and changes their content, so focus stays at the
  position.
- Keep the same row objects. If you replace the rows with copies, or the list holds
  plain strings or numbers, the form cannot recognize a row, and its state stays at
  the position.

## What choice controls submit {#native-form-entries}

With a `name`, these controls also take part in a native submit. The table shows
the values that `new FormData(form).getAll(name)` returns. "Several values" is
the result of choosing `b`, then `a`.

| Control                  | Nothing chosen | `a`      | Several values | Empty and `required` | `form` prop |
| ------------------------ | -------------- | -------- | -------------- | -------------------- | ----------- |
| `GhostSelect`            | `['']`         | `['a']`  | —              | Blocks submit        | Yes         |
| `GhostSelect multiple`   | `[]`           | `['a']`  | `['b', 'a']`   | Blocks submit        | Yes         |
| `GhostCombobox`          | `['']`         | `['a']`  | —              | Blocks submit        | Yes         |
| `GhostCombobox multiple` | `['']`         | `['a']`  | `['b', 'a']`   | Blocks submit        | Yes         |
| `GhostCheckboxGroup`     | `[]`           | `['a']`  | `['a', 'b']`   | Not supported        | No          |
| `GhostRadioGroup`        | `[]`           | `['a']`  | —              | Blocks submit        | No          |
| `GhostSwitch`            | `[]`           | `['on']` | —              | Not supported        | Yes         |

- **Empty multiple controls differ.** An empty multiple combobox submits one
  empty string; an empty multiple select submits nothing. To read either one the
  same way, drop empty strings: `data.getAll('labels').filter(Boolean)`.
- **Order.** Multiple select and combobox submit in the order the values were
  chosen. A checkbox group submits in page order.
- **Disabled** controls submit nothing and never block a submit.
- **Search text** in a combobox is never submitted. Only a chosen option is.
- **Reset** restores each control's `default-value`, also under `v-model`.
  Without one, the control returns to the "Nothing chosen" column. In a `GhostForm` you
  can also write the starting values in `@reset`: it runs after the controls, so your
  values stay.
- `GhostListbox`, `GhostSegmentedControl` and `GhostToggleGroup` have no `name`
  and submit nothing.

A `GhostForm` with a schema sets `novalidate`, so there the schema decides what is
required, not the `required` prop.

## Use VeeValidate or FormKit {#form-libraries}

If your app already has a form library, keep it. It then owns the values, the rules and
the submit, and you do not need `GhostForm`: a [`GhostField`](./field.md) takes any
message through its `error` prop and links it to the control. Neither library is a
dependency of GhostVue. Both examples cover focus after a failed submit, an error from
the server, and reset.

### VeeValidate {#vee-validate}

<GhostExample id="form/vee-validate" />

`defineField` gives a `v-model` for each control. Any VeeValidate schema works: pass a
Zod schema as `toTypedSchema(schema)` from `@vee-validate/zod`, for example.

- Leave out the attributes that `defineField` returns as its second value. They check
  the field again on blur, although the `v-model` already checks each edit.
- Keep a server error in its own ref. After a submit, VeeValidate checks the whole
  schema when any field changes, which removes an error set with `setFieldError` while
  the rejected value is still there.

Tested with VeeValidate 4.15.

### FormKit {#formkit}

<GhostExample id="form/formkit" />

A small function turns a GhostVue control into a FormKit input, so labels, help texts,
rules and messages stay ordinary FormKit props. It fits every control with a `v-model`
that takes the attributes itself, such as `GhostInput`, `GhostTextarea` and
`GhostNumberInput`. A control made of parts, such as `GhostSelect`, needs a component of
its own with the same `context` prop.

- Set `novalidate` on the form. Otherwise the browser's own check of `required` runs
  first, and FormKit never shows its message.
- Do not return a promise from the submit handler. FormKit disables all controls until
  it settles, and the user loses their place.
- With server rendering, set `id` and `name` on the form. FormKit numbers its own, and they
  can differ between the server and the browser. The fields use the IDs of `GhostField`.
- Give every field an initial value, so that reset has something to return to.

Tested with FormKit 2.10.

## Standard Schema v1 compatibility

`GhostForm` accepts any Standard Schema v1 validator, such as Zod, Valibot,
ArkType, Yup, or an inline `~standard` object, with no extra runtime
dependencies:

```ts
import { z } from 'zod'
import { GhostForm, type GhostFormSubmitPayload } from '@ghostvue/themes'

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

Neither the component nor the composable validates during setup or SSR. Pass
`initialIssues` from a server action or loader to render seeded field and form
errors on the server, with deterministic hydration and matching
`aria-describedby` links.

## Accessibility

- Renders a native `<form>` element. With a schema it has `novalidate` by
  default, so the schema owns the messages while input `type` and `required`
  hints remain.
- On failed submit (`focusInvalidOnSubmit="true"`), moves focus after DOM flush
  to the first enabled focusable `[aria-invalid="true"]` control (or the first
  enabled radio inside an invalid `GhostRadioGroup`), unless focus already sits
  inside an active external modal trap. A
  [`GhostFormErrorSummary`](./form-error-summary.md) takes focus instead.
- Sets `aria-busy="true"` during active submission while leaving background
  `blur`/`change` checks quiet.
- Leaves form controls enabled during pending submits so keyboard focus is
  never dropped to `<body>`.

## Advanced: headless composable

For custom form hosts without `<GhostForm>`, call `useGhostForm` and spread
`form.formProps.value` onto a native `<form>` element:

<GhostExample id="form/composable" />

## Styling hooks

<!-- @generated docs-api:styling/ghost-form begin -->

<!-- Source: styling in packages/vue/manifests/ghost-form.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component   | Hook                      | Description                                                                                |
| ----------- | ------------------------- | ------------------------------------------------------------------------------------------ |
| `GhostForm` | `data-part="root"`        | Native &lt;form&gt; element carrying class ghost-form and novalidate.                      |
| `GhostForm` | `data-state="submitting"` | Active during submit validation and any awaited onSubmit or waitUntil promises.            |
| `GhostForm` | `data-state="validating"` | Active while an asynchronous background or validate() check is pending and not submitting. |
| `GhostForm` | `data-state="invalid"`    | Active when visible field or form errors exist and neither pending flag is active.         |

The components on this page also set `[aria-busy]`, `[aria-invalid]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-form end -->

## API

See the [generated component reference](/reference/) for the complete machine-readable
contract and [the approved GhostForm specification](/specs/form) for full
state and race invariants.

<!-- @generated docs-api:vue/ghost-form begin -->

<!-- Source: packages/vue/manifests/ghost-form.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop                   | Type                                                        | Default    | Description                                                                                                                            |
| ---------------------- | ----------------------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `focusInvalidOnSubmit` | `boolean`                                                   | `true`     | Moves focus after DOM flush to the first focusable invalid control when submit fails.                                                  |
| `initialIssues`        | `readonly StandardSchemaV1.Issue[]`                         | —          | Optional seed issues partitioned synchronously at setup without calling `validate()`.                                                  |
| `novalidate`           | `boolean`                                                   | —          | Sets HTML `novalidate` on `<form>` so Standard Schema v1 owns submit validation. `true` by default with a schema, `false` without one. |
| `revalidateOn`         | `GhostFormValidateTrigger` `'blur' \| 'change' \| 'submit'` | `"change"` | Trigger that re-validates a field once it has visible issues or after submit.                                                          |
| `schema`               | `StandardSchemaV1<unknown, unknown>`                        | —          | Standard Schema v1 validator (`schema['~standard'].version === 1`). Without it, the browser's own rules decide.                        |
| `schemaOptions`        | `StandardSchemaV1.Options`                                  | —          | Optional vendor options forwarded as the second argument to `validate()`.                                                              |
| `validateOn`           | `GhostFormValidateTrigger` `'blur' \| 'change' \| 'submit'` | `"submit"` | Trigger that first reveals issues on an untouched field before the first submit.                                                       |
| `values`               | `NoInfer<TValues> & TOwn`                                   | Required   | Consumer-owned input state passed to `schema['~standard'].validate`.                                                                   |

| Event     | Payload                                                                  | Description                                                                                                  |
| --------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `invalid` | `GhostFormInvalidPayload<TValues>`                                       | Emitted when a submit attempt fails schema validation on an active epoch.                                    |
| `reset`   | `Event \| null`                                                          | Emitted after imperative reset() or a non-cancelled native form reset completes.                             |
| `submit`  | `GhostFormSubmitPayload<StandardSchemaV1.InferOutput<TSchema>, TValues>` | Emitted with transformed schema output and waitUntil/setFieldErrors helpers when submit validation succeeds. |

| Slot      | Slot props                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Description                                                                           |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `default` | `blurField: (path: GhostFormFieldPath<TValues>) => void`, `clearErrors: (path?: GhostFormFieldPath<TValues>) => void`, `fieldErrors: Readonly<Record<string, readonly string[]>>`, `fieldProps: (path: GhostFormFieldPath<TValues>) => GhostFormFieldBindings`, `formErrors: readonly string[]`, `getFieldError: (path: GhostFormFieldPath<TValues>) => string \| undefined`, `getFieldErrors: (path: GhostFormFieldPath<TValues>) => readonly string[]`, `getFieldIssues: (path: GhostFormFieldPath<TValues>) => readonly StandardSchemaV1.Issue[]`, `hasSubmitted: boolean`, `isDirty: boolean`, `isFieldDirty: (path: GhostFormFieldPath<TValues>) => boolean`, `isFieldInvalid: (path: GhostFormFieldPath<TValues>) => boolean`, `isFieldTouched: (path: GhostFormFieldPath<TValues>) => boolean`, `isInvalid: boolean`, `isPending: boolean`, `isSubmitting: boolean`, `issues: readonly StandardSchemaV1.Issue[]`, `isValid: boolean`, `isValidating: boolean`, `reset: () => void`, `setFieldErrors: (path: (string & {}) \| GhostFormFieldPath<TValues>, messages: readonly string[]) => void`, `setFormErrors: (messages: readonly string[]) => void`, `submit: (event?: SubmitEvent \| null) => Promise<GhostFormSubmitResult<StandardSchemaV1.InferOutput<TSchema>>>`, `submitCount: number`, `touchField: (path: GhostFormFieldPath<TValues>) => void`, `validate: () => Promise<GhostFormValidateResult<StandardSchemaV1.InferOutput<TSchema>>>`, `validateField: (path: GhostFormFieldPath<TValues>) => Promise<readonly StandardSchemaV1.Issue[]>`, `validateFields: (paths: readonly GhostFormFieldPath<TValues>[], options?: GhostFormValidateFieldsOptions) => Promise<GhostFormValidateFieldsResult>` | Form controls, GhostField instances, and action buttons receiving GhostFormSlotProps. |

<!-- @generated docs-api:vue/ghost-form end -->

### Slot props and template ref {#template-ref}

The default slot and the `useGhostForm` return carry the form state and
actions. The template ref exposes the actions and the native form element.

| Member                                                      | In the slot | On the ref | Description                                                                 |
| ----------------------------------------------------------- | ----------- | ---------- | --------------------------------------------------------------------------- |
| `fieldErrors`, `formErrors`, `issues`                       | Yes         | No         | Current errors by field path, form-level errors, and the raw schema issues. |
| `isValidating`                                              | Yes         | No         | `true` while the latest validation runs.                                    |
| `isSubmitting`                                              | Yes         | No         | `true` from submit until every `waitUntil` promise settles.                 |
| `isPending`                                                 | Yes         | No         | `true` while validating or submitting.                                      |
| `fieldProps(path)`                                          | Yes         | No         | The `name` and `invalid` bindings for a field path.                         |
| `validate()`, `validateField(path)`                         | Yes         | Yes        | Run the schema for the whole form or one field.                             |
| `validateFields(paths, options?)`                           | Yes         | Yes        | [Check a step](#validate-fields) in one pass.                               |
| `submit(event?)`                                            | Yes         | Yes        | Validate and emit `submit` or `invalid`, as a native submit does.           |
| `setFieldErrors(path, messages)`, `setFormErrors(messages)` | Yes         | Yes        | Show server errors on a field or on the form.                               |
| `clearErrors(path?)`, `reset()`                             | Yes         | Yes        | Clear errors, or reset errors, tracking state, and pending validation.      |
| `element`                                                   | No          | Yes        | The native `<form>`, or `null` before mount.                                |
