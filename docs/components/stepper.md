# GhostStepper

`GhostStepper` shows the steps of a multi-step task, such as a booking wizard,
onboarding or checkout. It says which step is current, which are complete,
which are still to do and which hold errors, and it lets the user move between
the steps they are allowed to reach. To show progress without letting anyone
click a step, set `navigation="none"`: see [Status only](#status-only).

Import it from `@ghostvue/themes` for the default styling; the behavior and
semantics come from the headless component in `@ghostvue/vue`. The stepper owns
the step list, the states, the reachability rule and the accessible text. Your
app owns the step content, validation and what "complete" means. To style it
yourself, see [Advanced: headless composition](#advanced-headless-composition).

A screen reader user tabbing through a five-step booking hears "Step 3 of 5,
Guests, button, current step" instead of a tab.

## Book a stay {#themed-use}

<GhostExample id="stepper/booking-wizard" />

The wizard keeps one form for all five steps (from `useGhostForm`) and renders
only the current step's fields. The stepper is **controlled**: the app keeps
the `current` value and a set of completed steps, and maps them into `steps`
in a `computed`.

```ts
const steps = computed(() =>
  wizard.map((step) => ({
    ...step,
    completed: completed.value.has(step.value),
    invalid: step.fields.some((path) => form.isFieldInvalid(path)),
  })),
)
```

The stepper's `update:modelValue`, **Next** and **Back** all call one `goTo`
function. Moving forward checks the step being left in one pass with
[`validateFields`](/components/form#validate-fields); going back never
validates.

```ts
let request = 0

async function goTo(target: StepValue) {
  const id = ++request
  const from = wizard[indexOf(current.value)]
  if (indexOf(target) > indexOf(current.value)) {
    const { status } = await form.validateFields(from.fields)
    if (id !== request) return // a newer move superseded this one
    if (status !== 'valid') return
    completed.value = new Set(completed.value).add(from.value)
  }
  current.value = target
  await nextTick()
  heading.value?.focus() // tabindex="-1" heading of the new step
}
```

- **One check per step.** The schema runs once for all the step's fields.
- **Trust the status.** If the user edits a field while an async schema runs,
  `validateFields` waits for the check the edit started and answers for the
  new value. `superseded` means a newer check, a reset or an unmount took
  over, so only `valid` moves. Focus stays on the control the user pressed;
  pass `{ focusInvalid: true }` to move it to the first invalid field
  instead.
- **Latest wins.** The `request` counter drops a slow move that a newer one
  overtook, such as **Next** followed by a quick click on step 1.
- **Server errors.** When the server rejects the email on submit, the app calls
  `setFieldErrors('email', …)`. Step 4 turns invalid ("Has errors") while
  staying complete and reachable, and the app sets `current` to `contact`
  directly (a programmatic move, so no validation runs) and focuses the email
  field. Try `taken@example.com` in the example.

Do not bind the stepper's `disabled` prop to a pending move: disabling every
trigger would drop keyboard focus to the page. While the move is pending, the
stepper keeps showing the old step, and focus stays on the trigger the user
pressed.

## Next and Back {#controlled}

<GhostExample id="stepper/basic" />

Pass `:model-value` and handle `@update:model-value` to keep the current step
in your app. Activating a reachable trigger emits the target step's `value`
and changes nothing until the parent applies it, so a parent that refuses the
move (because validation failed) leaves the stepper where it was. Activating
the current step does nothing.

Programmatic moves are never restricted: the app may set the value to any
step, including a disabled one. With steps declared `as const`, `v-model`
carries the literal union of their values (`'account' | 'workspace' | …`) with
no cast.

**Next** and **Back** skip a disabled step. The nearest enabled one comes from
a helper over the same `steps` that the stepper gets, where every step states
`disabled`:

```ts
/** The nearest step in a direction that is not disabled, or `undefined`. */
function neighbour(direction: 1 | -1): StepValue | undefined {
  const list = steps.value
  let index = list.findIndex((step) => step.value === current.value)
  if (index < 0) return undefined
  do index += direction
  while (list[index]?.disabled)
  return list[index]?.value
}
```

Label the button from the result, such as "Finish" where there is no next step.
Pressing it still goes through your `goTo`, so a step that fails its check is not
left.

Without `modelValue`, the stepper is **uncontrolled**: it starts at
`defaultValue` (or the first step) and moves when the user activates a
trigger. Uncontrolled mode has no programmatic move, so use it only when the
stepper's own triggers are the only navigation:

```vue
<GhostStepper :steps="sections" navigation="free" aria-label="Sections" />
```

## Which steps can be reached {#reachability}

A step's trigger is reachable when neither the step nor the stepper is
disabled and the `navigation` rule allows it. Unreachable triggers are native
`disabled`: they leave the Tab order but screen readers still list them
("unavailable", "dimmed").

| `navigation`         | Reachable steps                                                                                                                               |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `linear` _(default)_ | Any step at or before the current one, any `completed` step, and the first step that is neither completed nor disabled (the next step to do). |
| `free`               | Every enabled step.                                                                                                                           |
| `none`               | None. A status display: see [Status only](#status-only).                                                                                      |

On a fresh five-step wizard only step 1 is reachable. After step 1 is complete
and the user is on step 2, steps 1 and 2 are reachable, and step 2 stays
reachable if the user goes back to step 1. A disabled step (an optional step
that does not apply) does not block the steps after it. `invalid` never
affects reachability, so the user can always reach the step that holds an
error.

## Vertical with descriptions {#vertical}

<GhostExample id="stepper/vertical" />

`orientation="vertical"` stacks the steps; it changes layout only, not the
keys. A step's `description` renders after its trigger and is linked with
`aria-describedby`, so it is read after the name instead of lengthening it.

## Status only {#status-only}

<GhostExample id="stepper/status-only" />

With `navigation="none"`, nothing is focusable. The root is a plain `div`, the
list carries the `ariaLabel`, and each step is a `span` with the same
position, label and status text, so browse mode reads "Step 3 of 4, Payment,
current step". Use it for a progress header that is not a navigation.

### Running job {#running-job}

<GhostExample id="stepper/running-job" />

A job that has not started or is done has no current step. With
`navigation="none"`, `:model-value="null"` says so: no step has `aria-current`,
and each one says whether it is completed, the last one too. Leaving
`modelValue` out is different, because then the first step is current. With
`linear` or `free`, `null` makes the first step current.

The stepper has no loading state of its own. To show that the current step is
running, put a `GhostSpinner` in the `indicator` slot. The indicator is
`aria-hidden`, so also say it in text: here the running step has the
description "Running now", and a `role="status"` line above the list announces
each change. Press **Finish step** to move the job on.

## Accessibility

| Topic             | Behavior                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Structure         | A `nav` landmark named by `ariaLabel` (default "Steps") around an `ol`, one `li` and native `button` per step.                                                                                                                                                |
| Trigger name      | Position text ("Step 1 of 5"), the label, then status text: "Has errors" for an invalid step, "Completed" for a complete step that is not current, otherwise none.                                                                                            |
| Current step      | `aria-current="step"` on its trigger only.                                                                                                                                                                                                                    |
| Decoration        | The indicator and the separator are `aria-hidden`; their look never carries meaning on its own.                                                                                                                                                               |
| Several steppers  | Give each a distinct `aria-label` ("Booking steps") so the landmarks can be told apart.                                                                                                                                                                       |
| Localization      | `messages` translates the name of the stepper (`label`), the position text (`position(position, count)`, without trailing punctuation) and the status words (`complete`, `invalid`).                                                                          |
| Announcing a move | The stepper has no live region. Move focus to the new step's heading (a `tabindex="-1"` heading) after every move, as the booking example does, so the user hears where they are. If you keep focus on the trigger instead, add your own polite announcement. |

### Keyboard and focus {#keyboard}

The stepper is a list of buttons, not a composite widget: there is no roving
tabindex and no arrow-key handling, so arrow keys stay with the screen reader
and the page.

| Key                 | Behavior                                                               |
| ------------------- | ---------------------------------------------------------------------- |
| `Tab` / `Shift+Tab` | Moves through the enabled triggers in order, then on through the page. |
| `Enter` / `Space`   | Activates the focused trigger. On the current step, nothing happens.   |

Activating a trigger does not move focus; your app decides where it goes. If
the trigger that has focus becomes disabled or is removed (for example, the
app marks a step incomplete), the stepper moves focus to the current step's
trigger, or the first enabled one. Focus outside the stepper is never moved.

## From Tabs {#from-tabs}

Apps that built a wizard from `GhostTabs` (manual activation, disabled future
tabs, an error badge in a tab) can switch to the stepper:

- Map each tab to a step object and keep your panel content, rendered with
  `v-if` on the current value. The stepper renders no panels.
- Replace `disabled` tabs with `completed` flags and the linear rule.
- Replace the error badge with `invalid`; the stepper adds "Has errors" to the
  name and the theme paints the indicator.
- Drop the separate `GhostProgress`: "Step 3 of 5" is in every trigger's name.

## Styling hooks {#styling}

The themed recipe takes trigger height, label size and indicator size from the
`control.size` tokens through `size` (`sm`, `md`, `lg`), so coarse pointers get
44px targets. A horizontal stepper measures its own width: when the labels no
longer fit, non-current labels and descriptions are visually clipped, leaving
the indicators and the current label, and every trigger keeps its full
accessible name. Long labels can switch to `orientation="vertical"`, where a line
runs from circle to circle, beside a description of any length.

A finished step is a filled circle with a check that the theme draws. Content in
the `indicator` slot replaces it. The headless component renders the character
`✓`.

| Hook                                                                | Where                                                                                                     |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `data-part`                                                         | `root`, `list`, `item`, `trigger`, `indicator`, `position`, `label`, `status`, `description`, `separator` |
| `data-orientation`, `data-navigation`, `data-disabled`              | Root.                                                                                                     |
| `data-state` (`complete`, `current`, `incomplete`)                  | Each item and trigger.                                                                                    |
| `data-completed`, `data-invalid`, `data-disabled`, `data-navigable` | Each item and trigger, when true. `data-completed` marks a finished step the user went back to.           |

<!-- @generated docs-api:styling/ghost-stepper begin -->

<!-- Source: styling in packages/vue/manifests/ghost-stepper.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component      | Hook                                         | Description                                                                                                                              |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostStepper` | `data-part="root"`                           | nav landmark named by ariaLabel; a div when navigation is none. Consumer class, style and attributes land here.                          |
| `GhostStepper` | `data-part="list"`                           | Ordered list of steps (ol). Named by ariaLabel when navigation is none. Flex row or column with no markers.                              |
| `GhostStepper` | `data-part="item"`                           | List item for one step. Carries the step's state attributes.                                                                             |
| `GhostStepper` | `data-part="trigger"`                        | Native button (a span when navigation is none) whose accessible name is the position, label and status text.                             |
| `GhostStepper` | `data-part="indicator"`                      | aria-hidden decoration inside the trigger: the position, a check for a complete step, ! for an invalid one, or the indicator slot.       |
| `GhostStepper` | `data-part="position"`                       | Visually hidden "Step N of M, " text that starts the trigger's accessible name.                                                          |
| `GhostStepper` | `data-part="label"`                          | Visible step label inside the trigger, or the label slot.                                                                                |
| `GhostStepper` | `data-part="status"`                         | Visually hidden ", Completed" or ", Has errors" text after the label. Absent for a current valid step and for incomplete steps.          |
| `GhostStepper` | `data-part="description"`                    | Supporting text after the trigger, referenced by aria-describedby. Not rendered when the step has none and no description slot is given. |
| `GhostStepper` | `data-part="separator"`                      | aria-hidden part after every item except the last; themes draw the connector line here.                                                  |
| `GhostStepper` | `data-state="complete"`                      | data-state on an item and trigger whose step is completed and not current.                                                               |
| `GhostStepper` | `data-state="current"`                       | data-state on the current step's item and trigger.                                                                                       |
| `GhostStepper` | `data-state="incomplete"`                    | data-state on every other step: upcoming steps and earlier steps not marked complete.                                                    |
| `GhostStepper` | `data-orientation`: `horizontal`, `vertical` | On the root. Layout only.                                                                                                                |
| `GhostStepper` | `data-navigation`: `linear`, `free`, `none`  | On the root.                                                                                                                             |
| `GhostStepper` | `data-disabled` (presence)                   | On the root when disabled; on an item and its trigger when the step or the root is disabled.                                             |
| `GhostStepper` | `data-completed` (presence)                  | On an item and trigger whose step is completed, including a current step the user finished before going back.                            |
| `GhostStepper` | `data-invalid` (presence)                    | On an item and trigger whose step holds errors.                                                                                          |
| `GhostStepper` | `data-navigable` (presence)                  | On an item and trigger the user can move to right now.                                                                                   |

The components on this page also set `[aria-current]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-stepper end -->

## API

<!-- @generated docs-api:themes/ghost-stepper begin -->

<!-- Source: packages/themes/manifests/ghost-stepper.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostStepper` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                                          |
| ------ | ---------------------- | ------- | ---------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Trigger min height, label size and indicator size from control.size tokens. Default omits data-size. |

<!-- @generated docs-api:themes/ghost-stepper end -->

<!-- @generated docs-api:vue/ghost-stepper begin -->

<!-- Source: packages/vue/manifests/ghost-stepper.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop               | Type                                                    | Default        | Description                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ariaLabel`        | `string`                                                | —              | Accessible name of the `nav` root, or of the list when `navigation` is `none`. Wins over `messages.label`. Falls back to 'Steps'.                                                                                       |
| `completeLabel`    | `string`                                                | —              | Visually hidden status text for a complete, valid step that is not current. Wins over `messages.complete`. Falls back to 'Completed'.                                                                                   |
| `defaultValue`     | `GhostStepperValue<TStep>`                              | —              | Initial current step when `modelValue` is omitted. Read once at setup. Omitted, the first step of the current `steps` is current until the user moves.                                                                  |
| `disabled`         | `boolean`                                               | `false`        | No trigger is navigable; states and the current step stay announced. For a stepper unavailable for the whole task, not for a pending move.                                                                              |
| `getPositionLabel` | `((position: number, count: number) => string)`         | —              | Visually hidden text that starts each trigger's accessible name. Return text without trailing punctuation; the stepper adds the separator. Wins over `messages.position`. Falls back to `Step ${position} of ${count}`. |
| `invalidLabel`     | `string`                                                | —              | Visually hidden status text for any invalid step, including the current one. Takes precedence over the complete text. Wins over `messages.invalid`. Falls back to 'Has errors'.                                         |
| `messages`         | `Partial<GhostStepperMessages>`                         | —              | Built-in names and hidden text. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults.                                                                                            |
| `modelValue`       | `GhostStepperValue<TStep> \| null`                      | —              | Controlled current step `value`. Omit for uncontrolled mode.                                                                                                                                                            |
| `navigation`       | `GhostStepperNavigation` `'free' \| 'linear' \| 'none'` | `"linear"`     | `linear`: back to any earlier step, to completed steps, and to the first step that is neither completed nor disabled. `free`: every enabled step. `none`: status only; nothing is interactive.                          |
| `orientation`      | `GhostStepperOrientation` `'horizontal' \| 'vertical'`  | `"horizontal"` | Layout only. Sets `data-orientation`.                                                                                                                                                                                   |
| `steps`            | `readonly TStep[]`                                      | Required       | Ordered steps. `value` must be unique and non-empty. Read, never mutated.                                                                                                                                               |

| Slot          | Slot props                                                                                                                                                                                                   | Description                                                                                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `description` | `completed: boolean`, `count: number`, `current: boolean`, `disabled: boolean`, `index: number`, `invalid: boolean`, `navigable: boolean`, `position: number`, `state: GhostStepperStepState`, `step: TStep` | Supporting text outside the trigger, referenced by `aria-describedby`. Defaults to `step.description`. When provided, it renders for every step. Receives the step context.                                                 |
| `indicator`   | `completed: boolean`, `count: number`, `current: boolean`, `disabled: boolean`, `index: number`, `invalid: boolean`, `navigable: boolean`, `position: number`, `state: GhostStepperStepState`, `step: TStep` | Decoration inside the trigger's `aria-hidden` indicator part. Defaults to the position, `✓` for a complete valid step, and `!` for an invalid one. Receives the step context (`step`, `position`, `state`, `navigable`, …). |
| `label`       | `completed: boolean`, `count: number`, `current: boolean`, `disabled: boolean`, `index: number`, `invalid: boolean`, `navigable: boolean`, `position: number`, `state: GhostStepperStepState`, `step: TStep` | Visible label inside the trigger. Must render text: it is part of the trigger's accessible name. Receives the step context.                                                                                                 |
| `separator`   | `completed: boolean`, `count: number`, `current: boolean`, `disabled: boolean`, `index: number`, `invalid: boolean`, `navigable: boolean`, `position: number`, `state: GhostStepperStepState`, `step: TStep` | Decoration after every item except the last, `aria-hidden`. The theme draws the connector line on this part. Receives the step context.                                                                                     |

<!-- @generated docs-api:vue/ghost-stepper end -->

### Step objects {#step}

`steps` is read, never mutated. The stepper reads only these fields; any other
field on your step type reaches the slots unchanged, with its type.

| Field         | Type      | Description                                                    |
| ------------- | --------- | -------------------------------------------------------------- |
| `value`       | `string`  | Stable, unique, non-empty id. Used for `v-model` and identity. |
| `label`       | `string`  | Visible name, part of the trigger's accessible name.           |
| `description` | `string`  | Optional supporting text, linked with `aria-describedby`.      |
| `completed`   | `boolean` | The app considers the step done.                               |
| `invalid`     | `boolean` | The step holds errors. Independent of `completed`.             |
| `disabled`    | `boolean` | The stepper never lets the user move to this step.             |

### Slot context {#slot-context}

Every slot receives the step's context:

| Property                          | Description                                               |
| --------------------------------- | --------------------------------------------------------- |
| `step`                            | Your step object, with its own type.                      |
| `index`, `position`, `count`      | 0-based index, 1-based position, and the number of steps. |
| `state`                           | `complete`, `current` or `incomplete`.                    |
| `current`, `completed`, `invalid` | Booleans for the step.                                    |
| `disabled`                        | `step.disabled` or the stepper's `disabled`.              |
| `navigable`                       | The step's trigger can move the user there right now.     |

### Template ref {#template-ref}

| Member           | Description                                                                           |
| ---------------- | ------------------------------------------------------------------------------------- |
| `element`        | The root element, or `null` before mount.                                             |
| `focus(options)` | Focuses the current step's trigger when enabled, otherwise the first enabled trigger. |
| `blur()`         | Blurs the focused trigger.                                                            |

Native attributes, `class` and `style` fall through to the root. Development
warnings: [GHOST025](../warnings.md#ghost025) (no steps),
[GHOST026](../warnings.md#ghost026) (duplicate `value`) and
[GHOST027](../warnings.md#ghost027) (the value matches no step).

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system: the headless `GhostStepper` from
`@ghostvue/vue` renders the same markup with only a flex list and the visually
hidden parts, and the slots replace the indicator, label, description and
separator.

<GhostExample id="stepper/custom-indicator" />

The label slot must render text, because it is part of the trigger's
accessible name. Keep extra text (here, the hint) separated with a visually
hidden ", " so the name does not run together.

### Custom markup {#use-ghost-stepper}

`useGhostStepper(options)` returns the resolved model `GhostStepper` renders
from. With your own elements, the accessibility contract above is yours: a
named `nav` around an `ol`, native `button` triggers with the position, label
and status text in their names, `aria-current="step"` on the current trigger,
`disabled` on triggers that are not `navigable`, and `aria-describedby` for
descriptions.

| Option or member     | Description                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------- |
| `steps`              | Ref or getter of the ordered steps.                                                                      |
| `modelValue`         | Ref or getter of the controlled value; `undefined` for uncontrolled.                                     |
| `defaultValue`       | Initial uncontrolled value, read once.                                                                   |
| `navigation`         | Ref or getter: `linear`, `free` or `none`.                                                               |
| `disabled`           | Ref or getter: no step is navigable.                                                                     |
| `onUpdateModelValue` | Called when `select` moves to a step.                                                                    |
| `currentValue`       | Computed current value, or `undefined` when it matches no step.                                          |
| `currentIndex`       | Computed index of the current step, or `-1`.                                                             |
| `items`              | Computed slot context for every step, in order.                                                          |
| `select(value)`      | Moves to a navigable step that is not current and returns whether it did. Not a way around reachability. |

## Known limitations {#known-limitations}

- The status-only mode relies on `aria-current` on a `span`. Its screen reader
  output is part of the manual checks still to be recorded before the
  component can become `stable`.

## See also

- [`GhostForm`](./form.md): the form the booking wizard validates with.
- [`GhostTabs`](./tabs.md): for peer views the user switches between freely.
- [`GhostProgress`](./progress.md): a progress bar, if you also want one.
- [Specification](/specs/stepper)
