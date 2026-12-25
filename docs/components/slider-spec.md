---
schemaVersion: 1.0.0
component: GhostSlider
components:
  - GhostSlider
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the form controls family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-slider.manifest.json
  - packages/themes/manifests/ghost-slider.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: false
    reason: 'Component does not accept consumer data collections or typed item accessors.'
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions:
  - question: 'Field label: GhostFieldLabel cannot name GhostSlider, because the field `id` lands on the root `div`, which is not labelable. Name the thumbs from the field label, or keep requiring an explicit `aria-label` / `aria-labelledby`.'
    blocking: false
    reviewer: zprue743
  - question: 'Cross-axis arrow keys: a horizontal slider ignores ArrowUp / ArrowDown and a vertical one ignores ArrowLeft / ArrowRight, while the APG slider pattern maps both pairs in every orientation. Keep the orientation-only mapping (shipped) or accept all four arrows.'
    blocking: false
    reviewer: zprue743
---

# GhostSlider specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the form controls family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-04, implemented for 0.6.0):** a narrower `update:modelValue` type
> keyed on `range` is specified in the
> [Narrowed v-model typing amendment](#narrowed-model-typing-amendment).

> **Amendment (approved 2026-12-24, implemented for 0.7.0):** the
> headless root stops setting display and size inline, so author CSS can size
> and hide it. See the [Author CSS sizing amendment](#author-css-sizing-amendment).

> **Amendment** ([approved
> 2026-12-25](https://github.com/zprue743/ghostvue/pull/1084) by @zprue743, not
> implemented yet): range thumbs that share a value can be [pulled apart in
> either direction](#events-callbacks-slots-and-exposed-methods), and a slider
> in a disabled `<fieldset>` [shows and announces it](#state-model). Until it
> ships, the low thumb takes every tie, and thumbs in a disabled fieldset look
> enabled.

## Purpose and user problems

`GhostSlider` is a range input with WAI-ARIA slider semantics. It lets users
pick one numeric value along a bounded axis, or two values that define an
interval. Assistive technology encounters `role="slider"` with `aria-valuemin`,
`aria-valuemax`, and `aria-valuenow` (and optional `aria-valuetext`).
Sighted users drag thumbs along a track. Immediate consumers include numeric
range filters in data tables and settings where a continuous or stepped value
is clearer than a free-text field.

The control participates in native HTML forms through hidden inputs, and
`form.reset()` restores the mounted defaults via the same policy as
`GhostInput` and `GhostCheckbox`.

## Non-goals

- It is not a progress indicator (`GhostProgress`) or meter. Values are edited,
  not displayed.
- It is not a native `<input type="range">`. Native range inputs are a replaced
  element with uneven styling and no stable `data-part` children for theming.
- It does not own labeling primitives (`GhostField`). Consumers supply
  names through `aria-label` or `aria-labelledby` on the component, which it
  moves onto the thumbs (see [Semantics](#semantics-and-relationships)).
  `GhostFieldLabel` does not name the thumbs
  (see [Use inside GhostField](#use-inside-ghostfield)).
- It does not implement tick marks, value labels along the track, or an
  editable numeric companion field. Those are composition.
- It does not implement time or date picking; `min` / `max` / `step` are plain
  numbers in the same unit the consumer chooses.
- The unstyled component ships minimal layout only (percentage-positioned thumbs
  and an optional range fill). Track cosmetics belong to the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostSlider` / `useGhostSlider`:

| Prop           | Type                         | Default                             | Contract                                                                                                                                                    |
| -------------- | ---------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`   | `number \| [number, number]` | omitted                             | Controlled value. Single-thumb mode uses a number; `range` mode uses a readonly two-tuple `[minThumb, maxThumb]`. Omitted is uncontrolled.                  |
| `defaultValue` | same as `modelValue`         | `min` or `[min, max]` in range mode | Initial value when `modelValue` is omitted. Captured at mount for reset; later prop changes ignored.                                                        |
| `min`          | `number`                     | `0`                                 | Lower bound. Must be finite and `<= max` after coercion.                                                                                                    |
| `max`          | `number`                     | `100`                               | Upper bound. Must be finite and `>= min`.                                                                                                                   |
| `step`         | `number`                     | `1`                                 | Snap increment. Must be finite and `> 0`; invalid values fall back to `1`. Non-finite `min` / `max` fall back to `0` / `100`; swapped bounds are reordered. |
| `range`        | `boolean`                    | `false`                             | When `true`, two thumbs select an interval; `modelValue` / `defaultValue` use tuples.                                                                       |
| `orientation`  | `'horizontal' \| 'vertical'` | `'horizontal'`                      | Maps to `aria-orientation` and keyboard axis.                                                                                                               |
| `disabled`     | `boolean`                    | `false`                             | Thumbs get `aria-disabled="true"` and leave the tab order; pointer and keys change nothing; hidden inputs are disabled and not submitted.                   |
| `name`         | `string`                     | omitted                             | Form field name for the low (or only) value, on a hidden `type="hidden"` input.                                                                             |
| `nameMax`      | `string`                     | omitted                             | In `range` mode, form field name for the high thumb. Ignored when `range` is false.                                                                         |
| `form`         | `string`                     | omitted                             | Associates hidden inputs with an external form id.                                                                                                          |
| `valueText`    | `string`                     | omitted                             | `aria-valuetext` for the thumb in single-thumb mode. Ignored in `range` mode.                                                                               |
| `messages`     | `GhostSliderMessages`        | omitted                             | Range-thumb naming: `minimum` / `maximum` hint text (default `'minimum'` / `'maximum'`) and optional `formatMinimumLabel` / `formatMaximumLabel`.           |

Native attributes and listeners fall through to the **root** track container
(`data-part="root"`), except `aria-label` and `aria-labelledby`, which name the
thumbs instead, and `aria-describedby`, `aria-invalid`, and `aria-required`,
which go to every thumb. The component owns `aria-orientation` on the thumbs when
vertical and the thumb `role` / value attributes. Do not redeclare owned ARIA
as camelCase props except `valueText` for the simple single-thumb case.
Other ARIA attributes stay on the root, which has no role, so assistive
technology does not associate them with the thumbs. `invalid` and `required`,
which `GhostFieldControl` passes, are not props and are not rendered.

Consumer `class` merges with `ghost-slider`. Consumer `style` merges over the
root's inline layout styles, whether it is a string, an object, or an array.

Named ESM exports: `GhostSlider`, `useGhostSlider`, and the types
`GhostSliderProps`, `GhostSliderValue`, `GhostSliderModelValue`,
`GhostSliderMessages`, `GhostSliderOrientation`, `GhostSliderExposed`, and
`GhostSliderRootProps`. The composable's options type and its track, range,
thumb, and input binding types are not exported from the package entry, so
`useGhostSlider` callers rely on inference. Headless behavior lives in the
composable; the SFC renders root, rail, track, `data-part="range"` fill, one
or two `data-part="thumb"` hosts with `role="slider"`, and the hidden form
inputs. The composable does not listen for form `reset`; the SFC does, and a
composable caller who needs reset calls `applyFormReset()` from its own
`reset` listener.

### Use inside GhostField

A themed slider stretches to a `GhostField`'s width.
`<GhostSlider v-bind="field" />` applies `disabled` and puts the field's
`aria-describedby` and `aria-invalid` on every thumb. The control `id` lands on
the root `div`, which is not labelable, so `GhostFieldLabel` does not name the
thumbs. The field's `required` is not exposed either, because ARIA does not
define `aria-required` for the `slider` role and a slider always has a value.

Name the slider from the label explicitly:

```vue
<GhostField>
  <GhostFieldLabel id="volume-label" as="span" associate="wrap">
    Volume
  </GhostFieldLabel>
  <GhostFieldControl v-slot="field">
    <GhostSlider v-bind="field" aria-labelledby="volume-label" />
  </GhostFieldControl>
</GhostField>
```

Whether the field label should name the thumbs on its own is recorded as a
non-blocking question in this spec's frontmatter.

Themed `@ghostvue/themes` `GhostSlider` wraps the unstyled component and adds
visual props:

| Prop   | Type                                | Default    | Contract                                                          |
| ------ | ----------------------------------- | ---------- | ----------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'`              | `'md'`     | Track thickness and thumb size. Default omits `data-size`.        |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `'accent'` | Selected range and thumb color intent. Default omits `data-tone`. |

Themed geometry comes from density-independent painted tokens, never layout
gaps (which collapse to zero at compact density): track and range share
`--ghost-track-thickness-sm` / `md` / `lg` (4 / 6 / 8px) and are centered on the
rail; the thumb uses `--ghost-track-thumb-sm` / `md` / `lg` (12 / 16 / 20px).
Pointer targets are separate from paint: transparent `::before` hit areas grow
the track's cross axis and the thumb to at least `--ghost-track-target` (24px)
without affecting layout, the focus outline, or the track rect used to map
pointer position to a value.

### v-model contracts

`v-model` binds `modelValue` / `update:modelValue`.

- Omitted `modelValue` is uncontrolled. Local state starts at `defaultValue`
  (single: `min`; range: `[min, max]` unless `defaultValue` is provided).
- A defined `modelValue` is controlled. Writes emit `update:modelValue` and do
  not update local state when controlled.
- Assignment is skipped when the snapped value is unchanged (`Object.is` for
  numbers; tuple compared by element with `Object.is`).
- Switching controlled/uncontrolled at runtime logs `GHOST001` in development.
- **Form reset** restores the mount-captured `defaultValue` (snapped with the
  `min`, `max`, `step`, and `range` in effect at setup), using `nextTick`
  before reconciling hidden input DOM when controlled, matching
  `GhostCheckbox` / `GhostInput`. Like them, it runs in a task after the
  `reset` event has fully dispatched, and a canceled reset is a no-op.
- A controlled `modelValue` outside the bounds or off the step grid is shown
  clamped and snapped. Nothing is emitted until the user changes the value.

### Events, callbacks, slots, and exposed methods

No extra events besides `update:modelValue`. Pointer and keyboard interaction
on thumbs update the model. A primary-button press on the track moves the
nearest thumb to that position (the low thumb when both are equally near),
focuses it, and continues as a drag. Updates emit continuously during a drag;
there is no separate commit event.

When both thumbs share a value at the press, direction decides instead: the high
thumb takes a press or drag that reaches a higher value, and the low thumb one
that reaches a lower value. This holds for a press on the track and on either
thumb, so a stacked pair never gets stuck, also at `min` or `max`. Until the
pointer reaches another value, nothing is emitted and focus is on the pressed
thumb, or on the low thumb after a press on the track. The thumb that direction
picks takes the focus and keeps the drag until release. A drag that starts with
different values keeps its thumb and stops at the other one.

The default slot is optional inner content (for example a visible label inside
the control). Prefer sibling `<label>` or `aria-labelledby` when the name should
sit outside the track.

Template ref (`GhostSliderExposed`):

- `element`: root `HTMLElement | null`
- `value`: current number or readonly tuple (mirrors the model)
- `focus(options?)`: focuses the first thumb
- `blur()`: blurs the focused thumb if it is inside the control

### Value snapping and range invariants

Values are clamped to `[min, max]` and snapped to the nearest valid step from
`min`. In `range` mode the low thumb never exceeds the high thumb: a thumb
that is moved past the other one stops at the other thumb's value. The other
thumb does not move, and the thumbs may share a value.

Page Up / Page Down use a large step of `max(step * 10, (max - min) / 10)`,
snapped and clamped like any other change.

## State model

Disabled suppresses pointer and keyboard changes and removes thumbs from the tab
order (`tabindex="-1"`, so script can still focus a disabled thumb). A
`<fieldset disabled>` ancestor has the same effect on the thumbs as the
`disabled` prop, including `aria-disabled="true"` and `tabindex="-1"`, unless
the slider is in that fieldset's first `<legend>`. The state is read on mount,
when an ancestor fieldset's `disabled` attribute changes, and on each
interaction. The hidden inputs follow the browser's own fieldset rules.
Read-only is **out of scope** for v1 (unlike `GhostSwitch`).

`data-state` is not used on the root or the thumbs. Style focus with
`:focus-visible` on `[data-part="thumb"]` and disabled with
`[aria-disabled="true"]` on the thumbs. The root always carries
`data-orientation`.

## Accessibility contract

### Semantics and relationships

Follows
[Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) and
[Multi-Thumb Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)
patterns.

- Root: `div.ghost-slider` with `data-part="root"`. No `role` on the root.
- Each thumb: `div` with `role="slider"`, `tabindex="0"` when enabled
  (`tabindex="-1"` and `aria-disabled="true"` when disabled),
  `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, optional
  `aria-valuetext`, `aria-orientation="vertical"` when vertical.
- Naming: `aria-label` and `aria-labelledby` passed to `GhostSlider` move from
  the root to the thumbs. In range mode each thumb's name gains an end hint.
  With `aria-labelledby`, the thumbs also reference visually hidden
  `minimum` / `maximum` text (`messages.minimum` / `messages.maximum`); with
  `aria-label`, the thumbs get `"<label> minimum"` / `"<label> maximum"`, or
  the result of `messages.formatMinimumLabel` / `formatMaximumLabel`.
- In range mode each thumb gets its own effective min/max (low thumb max is high
  value; high thumb min is low value).
- Track and range fill: `aria-hidden="true"`.
- Hidden inputs: not focusable; participate in forms only. One is rendered
  per thumb whether or not it is named; an unnamed one submits nothing. The
  submitted value is `String(value)`.
- A slider without `aria-label` or `aria-labelledby` has unnamed thumbs. The
  component does not warn; naming is the consumer's responsibility.

### Keyboard interaction

On the focused thumb (APG slider):

| Key                   | Horizontal LTR | Horizontal RTL | Vertical  |
| --------------------- | -------------- | -------------- | --------- |
| Arrow toward max      | ArrowRight     | ArrowLeft      | ArrowUp   |
| Arrow toward min      | ArrowLeft      | ArrowRight     | ArrowDown |
| Large step toward max | PageUp         | PageUp         | PageUp    |
| Large step toward min | PageDown       | PageDown       | PageDown  |
| Minimum               | Home           | Home           | Home      |
| Maximum               | End            | End            | End       |

RTL follows the shared [text direction rule](../architecture/focus.md#text-direction):
the root's computed CSS `direction`, read on each key press. `GhostSlider` has
no `dir` prop; a `dir` attribute falls through to the root. A horizontal slider ignores `ArrowUp` / `ArrowDown`, and a
vertical one ignores `ArrowLeft` / `ArrowRight`. This is narrower than the APG
slider pattern, which maps both arrow pairs in every orientation; the choice
is recorded as a non-blocking question in this spec's frontmatter. Arrow keys
do **not** move focus between thumbs; Tab moves to the next thumb in range
mode. Keys pressed with Alt, Control, or Meta stay with the browser. Disabled
thumbs ignore every key. A consumer `keydown` listener cannot
be attached to a thumb (listeners fall through to the root, where the event
bubbles after the thumb has handled it).

### Focus behavior

Thumbs are in document tab order. Focus outline is the consumer's or theme's
responsibility on `[data-part="thumb"]`.

### Assistive technology expectations

Value changes update `aria-valuenow` immediately. Consumers provide an
accessible name with `aria-label` / `aria-labelledby` on the component; the
thumbs carry it.

## Rendering and customization

Headless `data-part` hooks:

| Part    | Description                                                 |
| ------- | ----------------------------------------------------------- |
| `root`  | Positioning context and attribute fallthrough host          |
| `rail`  | Positioned wrapper around the track, range, and thumbs      |
| `track` | Full span of the axis                                       |
| `range` | Selected interval fill (range mode or single fill from min) |
| `thumb` | Draggable value handle (`data-thumb-index` `0` \| `1`)      |

Thumbs are positioned with inline axis percentage and centered along the inline
axis according to the resolved text direction (`-50%` in LTR, `+50%` in RTL,
re-read when a `dir` attribute changes on the root or an ancestor, and on each
key press and pointer move, so the thumb and the arrow keys agree after a
CSS-only change too). Vertical sliders use block
axis percentage on the thumb and apply the same direction-aware inline
centering to both the rail and thumb.

Root layout: the root's only inline styles are `position: relative`, the
rail's positioning context, and `contain: layout`, which makes it its own
formatting context. Display and size come from stylesheets, so a consumer
`class` or media query sizes or hides the root (see the
[Author CSS sizing amendment](#author-css-sizing-amendment)). Empty
`aria-hidden` boxes inside the root give the default size as content: 12rem
long and 2.5rem thick, capped at the root's size. Default-slot content starts
at the top of the root and shares that box.

Themed width: a horizontal `@ghostvue/themes` `GhostSlider` follows the
[form control width rule](../themes/default.md#form-control-widths). With no
inline size on the root, a `GhostField` stretches the slider, and the recipe
keeps 12rem as the root's content width elsewhere. The recipe sets the root to
`display: inline-block` at zero specificity. A consumer `inline-size`,
`block-size` or `display` from `class` or `style` applies. Vertical sliders
keep the headless 12rem by 2.5rem size.

## Environment behavior

### SSR and hydration

No `window` in setup. Values render deterministically from props/state. Pointer
listeners attach on mount. Text direction is resolved in the browser only:
server markup always uses the LTR thumb centering, and an RTL page corrects
it on the client. In the same way, server markup inside a disabled fieldset has
enabled thumbs until the slider mounts.

### Mobile and touch

Pointer drag on thumbs is supported. Touch follows the same snapping rules.

## Performance

Single- and two-thumb instances only; no virtualization. Each mounted instance
holds one `MutationObserver` on the `dir` attribute of its root, its ancestors,
and the document element, and on the `disabled` attribute of its ancestor
fieldsets, and one bubble-phase `reset` listener on `document`; both are
released on unmount.

## Composition

- `useControllableState` for the model.
- `useNativeFormReset` + `afterNativeFormReset` policy from `form-reset.ts`.
- **Does not** use `useRovingFocus`; slider arrows adjust values, not focus.
- `useGhostId` is unused in v1.

## Test plan

- Unit tests: snapping, step/page step, range invariants, controlled emit,
  uncontrolled local writes, RTL arrow mapping, form hidden values, reset
  baseline.
- Browser: keyboard on playground, form submit/reset, axe on playground section
  and each registry example (light/dark). `ghost-slider.spec.ts` presses every
  documented key on a horizontal LTR slider and both arrow pairs on vertical
  sliders; the manifest maps each key to those tests.
- Cross-browser (`@cross-browser`, Chromium, Firefox, WebKit): thumb and rail
  geometry in LTR and RTL, pointer drags mapped to values in horizontal (single
  and range) and vertical sliders in both directions, vertical sliders ignoring
  ArrowLeft/ArrowRight, and reactive `dir`. Assertions use bounding boxes and
  `aria-valuenow`, not inline styles.
- Known engine difference: Firefox reports integer mouse coordinates, so a
  pointer placed exactly on a fractional track edge can land up to one pixel
  inside the track (value 1 instead of 0 on a 100px track). Endpoint drags in
  the e2e spec overshoot the edge, which clamps in every engine; interior
  targets are asserted within 1.5px.
- Shared values: from `[20, 20]`, a track press at 60 gives `[20, 60]` and one
  at 10 gives `[10, 20]`; a drag from either thumb works both ways, with focus
  on the moved thumb; the same from both thumbs at `min` and at `max`; a press
  without movement emits nothing; from `[20, 60]`, dragging the low thumb to 80
  ends at `[60, 60]` with focus on the low thumb.
- Disabled fieldset: thumbs are not Tab stops and have `aria-disabled` on
  mount and after the fieldset is disabled, and lose both when it is enabled;
  a nested fieldset; a slider in the first legend stays enabled; hydration
  without mismatches.
- Type tests: `GhostSliderProps` fallthrough and v-model types.
- Themed integration: `element` ref targets the unstyled root inside the scope.

## Documentation plan

- API reference at `docs/components/slider.md`
- Examples: `slider/basic` (single), `slider/range`, `slider/vertical`
- Playground section `GhostSlider` with unique status strings

## Compatibility and release impact

New minor features on `@ghostvue/vue` and `@ghostvue/themes`. Changeset
required.

## Open architectural questions

None blocking v1. Range thumbs share the component's name plus an end hint
(see [Semantics](#semantics-and-relationships)); fully separate per-thumb names
are not supported. Two non-blocking questions are recorded in this spec's
frontmatter: [naming from the field label](#use-inside-ghostfield) and the
[cross-axis arrow keys](#keyboard-interaction).

## Narrowed v-model typing amendment {#narrowed-model-typing-amendment}

> [!IMPORTANT]
> **Approved 2026-12-04, implemented for 0.6.0.** The maintainer approved
> the recommended option for each of
> [Q1–Q4](#narrowed-model-typing-decisions) in
> [PR #775](https://github.com/zprue743/ghostvue/pull/775). This amendment narrows the type of the
> `update:modelValue` payload so that `v-model` on a `number` ref compiles
> under `vueCompilerOptions.strictTemplates`. Only public types change, not
> runtime behavior. See [Implementation notes](#narrowed-model-typing-implementation-notes)
> for where the shipped types differ from the text below. The [Select amendment](/specs/select#narrowed-model-typing-amendment)
> is approved alongside it, and the two share the strict-templates fixture
> described in the
> [TypeScript standard](../standards/typescript.md#stricttemplates).

### Problem

Both the headless and the themed `GhostSlider` emit `GhostSliderValue`
(`number | readonly [number, number]`) whatever `range` is. A single-thumb
slider bound to `ref<number>` is the ordinary case, and under strict
templates it fails. The `ModelUnions.vue` fixture in
`packages/themes/type-tests-strict/` reports, on the current `master`:

```text
ModelUnions.vue(18,33): error TS2322: Type 'GhostSliderValue' is not assignable to type 'number'.
  Type 'readonly [number, number]' is not assignable to type 'number'.
ModelUnions.vue(19,25): error TS2322: Type 'GhostSliderValue' is not assignable to type 'number'.
```

Line 18 is the headless slider and line 19 the themed one. Today a strict
consumer has to widen the ref to `GhostSliderValue`, or replace `v-model` with
a handler that narrows with `typeof`.

### Why narrowing is sound

The runtime already ties the emitted shape to `range`. Every value the
slider emits goes through `normalizeModel` in `use-ghost-slider.ts`. With
`range` false it returns one snapped number, and with `range` true an ordered
two-number tuple. This holds whatever shape `modelValue` or `defaultValue`
had, so a tuple passed to a single slider is emitted back as a number.
Changing `range` after mount emits nothing: the slider reads the model through
the new mode at once, but the bound ref keeps its old shape until the next
user change, which then emits the new shape. This amendment narrows only the
payload type, so it needs no runtime change for that case. The payload type
therefore depends on `range` alone. An omitted `range`
or the bare `range` attribute fixes it at compile time. A `boolean`
expression does not, so it keeps the union.

### Options considered

| Option                                                                                   | Strict `v-model` on `ref<number>` | Cost and risk                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Generic SFC keyed on `range`** (recommended)                                        | Compiles                          | Same pattern as `GhostSelect`'s `multiple`. A generic SFC is typed as a function, so `InstanceType<typeof GhostSlider>` stops working for the headless export. The manifest shows the prop type as `Range`, as Select's shows `Multiple`. The themed wrapper needs a cast. |
| B. Keep a plain SFC and cast the headless export to an overloaded construct signature    | Compiles                          | Keeps `InstanceType`, but adds a hand-written cast to `@ghostvue/vue`, which has none today. vue-component-meta reads the SFC, not the cast, so manifests and docs tables would describe a different type from the one consumers get.                                      |
| C. Separate `GhostRangeSlider` component                                                 | Compiles                          | Two components with one behavior, a duplicate capability. Every `range` consumer has to migrate.                                                                                                                                                                           |
| D. Infer the payload from the `modelValue` type (`generic="T extends GhostSliderValue"`) | Compiles                          | Unsound. The payload follows `range`, not the bound value, so `<GhostSlider v-model="volume" range>` would type-check and then write a tuple into a `ref<number>`.                                                                                                         |
| E. Keep the union and document a wide ref                                                | Fails                             | No change, but the strict-templates gap stays.                                                                                                                                                                                                                             |

### Proposed contract

- **Headless SFC.** `GhostSlider.vue` becomes
  `<script setup lang="ts" generic="Range extends boolean = false">`. The prop
  is declared `range?: Range & boolean`: as with Select's `multiple`, the SFC
  compiler needs the explicit `boolean` to cast a bare attribute to `true`.
  The `withDefaults` entry for `range` is dropped because `false` is not
  assignable to `Range`. Vue still casts an absent Boolean prop to `false`, so
  the runtime default and the documented default stay `false`.
- **New exported helper**, next to `GhostSliderValue` in `ghost-slider.ts`:

  ```ts
  /** Value emitted by `update:modelValue` for a {@link GhostSlider}. */
  export type GhostSliderModelValue<Range extends boolean = false> =
    Range extends true ? readonly [number, number] : number
  ```

  The conditional distributes, so `GhostSliderModelValue<boolean>` is
  `GhostSliderValue`.

- **Emit.** `'update:modelValue': [value: GhostSliderModelValue<Range>]`. The
  one cast this needs, from the composable's `GhostSliderValue` to the
  narrowed payload, sits at the emit call with a comment that names the
  `normalizeModel` invariant.
- **Inputs stay wide.** `modelValue` and `defaultValue` keep accepting
  `GhostSliderValue` in both modes (see [Q2](#narrowed-model-typing-decisions)).
- **Unchanged.** `GhostSliderValue`, `GhostSliderProps`,
  `UseGhostSliderOptions` (its `onChange` stays wide), `useGhostSlider`, and
  `GhostSliderExposed`.
- **Themed wrapper.** The themed `GhostSlider` takes the same `Range`
  parameter. It keeps admitting everything the headless root accepts, as
  `GhostThemedComponent` does today, but the payload type must come from a
  generic setup signature and the hand-written construct signature that
  themed `GhostSelect` already uses. A draft prototype that only replaced
  the export's construct signature accepted
  `<GhostSlider v-model="volume" range>` without an error, because the
  template checker still read the payload from the wrapper's non-generic
  `emits` option.

| Template                                                     | `Range`   | `update:modelValue` payload    |
| ------------------------------------------------------------ | --------- | ------------------------------ |
| `<GhostSlider v-model="volume">`                             | `false`   | `number`                       |
| `<GhostSlider v-model="bounds" range>`                       | `true`    | `readonly [number, number]`    |
| `<GhostSlider v-model="value" :range="isRange">` (`boolean`) | `boolean` | `GhostSliderValue` (unchanged) |

Rejected at compile time under strict templates, with `volume: Ref<number>`:

- `<GhostSlider v-model="volume" range>`: a tuple is not a `number`.
- `<GhostSlider v-model="volume" :range="isRange">`: the union is not a
  `number`.

A headless prototype of this contract was checked with the repo's `vue-tsc`
(3.3.14) while drafting. The headless slider line of `ModelUnions.vue` passed
unchanged, and every row above behaved as listed. The prototype was not kept.

### Backwards compatibility

- A `ref<GhostSliderValue>` bound with `v-model` still compiles in every
  mode: each narrowed payload is assignable to the union, and the input types
  do not change.
- A `ref<readonly [number, number]>` with `range` still compiles.
- An `@update:model-value` handler typed `(value: GhostSliderValue) => void`
  still compiles: a handler that accepts the wider type fits the narrower
  payload.
- **Type break.** `InstanceType<typeof GhostSlider>` no longer resolves for
  the headless export, since a generic SFC is a function. A consumer who types
  a template ref that way switches to `GhostSliderExposed`, the documented
  ref type. In the repo only `packages/vue/type-tests/GhostSliderConsumer.ts`
  does this. The themed export keeps a construct signature, so
  `InstanceType` keeps working there.
- A mutable `ref<[number, number]>`, as the `slider/price-filter` and
  `slider/audio-mixer` examples use, fails under strict templates before and
  after this change, because the payload is `readonly`. [Q3](#narrowed-model-typing-decisions)
  covers it.
- Runtime behavior, DOM, and form submission do not change.

### Accessibility

None. Roles, names, values, keyboard behavior, and focus are unchanged.

### Implementation acceptance cases {#narrowed-model-typing-acceptance-cases}

These cases gate the implementation, not this amendment.

1. The two slider lines of `ModelUnions.vue` (headless and themed) pass
   without edits, `KNOWN_GAPS` in `scripts/strict-templates-baseline.mjs`
   drops by two, and `docs/standards/typescript.md#stricttemplates` records
   the new counts.
2. Under strict templates, for both the headless and the themed export: the
   three rows in the table compile with matching ref types, a
   `ref<GhostSliderValue>` compiles with `range` omitted, bare, and bound, and
   both rejected forms fail with `TS2322` (negative type tests).
3. `h(GhostSlider, { 'onUpdate:modelValue': (value: number) => {} })` compiles;
   with `range: true` the handler must accept the tuple.
4. `AllComponents.ts` still passes for both exports, so native attributes and
   listeners stay admitted, and `InstanceType` of the themed export still
   resolves.
5. Vue tests lock the invariant the type relies on: a single slider given a
   tuple `modelValue` emits a number, switching `range` emits nothing, and
   the next user change after the switch emits the new shape.
6. `pnpm manifests:write` and `pnpm docs:api:write` run. The manifest and the
   docs table describe `range` and the payload, including the `false`
   default.
7. Existing slider unit, browser, and type tests pass unchanged, apart from
   the `InstanceType` use in `GhostSliderConsumer.ts`.
8. A Changeset for `@ghostvue/vue` and `@ghostvue/themes` names the
   `InstanceType` break and the replacement.

### Implementation notes {#narrowed-model-typing-implementation-notes}

- **`h()` needs a type argument.** TypeScript erases a generic function's type
  parameter to its constraint when it infers `h()`'s props, so
  `h(GhostSlider, …)` types the handler with the `GhostSliderValue` union
  whatever `range` is. Acceptance case 3 holds with an instantiation
  expression, as `h(GhostSelect<false>, …)` already does for Select:
  `h(GhostSlider<false>, { 'onUpdate:modelValue': (value: number) => {} })`
  compiles, and `h(GhostSlider<true>, { range: true, … })` rejects a
  `number` handler. Templates infer `Range` without a type argument.
- **Themed host attributes.** The themed wrapper admits the headless root's
  attributes by intersecting `GhostHostAttributes<'div'>` into its generic
  setup props, the pattern the TypeScript standard gives for hand-cast generic
  wrappers, instead of `GhostThemedComponent`.

### Documentation plan

- `docs/components/slider.md` explains the `v-model` type per mode in a
  sentence and keeps names in the generated tables.
- Examples keep `ref<number>` for single sliders. Range examples use the ref
  type Q3 settles on.

### Decisions for the maintainer {#narrowed-model-typing-decisions}

**Resolved 2026-12-04.** The maintainer approved the recommended option for
each question. The alternatives stay listed as the record of what was
considered.

1. **Q1 — Approach.** Recommended: A, a generic SFC keyed on `range`, as
   `GhostSelect` does for `multiple`. Alternatives: B (cast on a plain SFC) or
   E (keep the union).
2. **Q2 — Input types.** Recommended: keep `modelValue` and `defaultValue` as
   `GhostSliderValue` in both modes, so wide refs keep compiling.
   Alternative: narrow them too, which would also reject
   `:model-value="[10, 20]"` without `range` but breaks `v-model` on a
   `ref<GhostSliderValue>`.
3. **Q3 — Tuple payload.** Recommended: keep `readonly [number, number]`, with
   no runtime change. Alternative: emit a mutable `[number, number]` and copy
   the tuple on each emit so it never aliases internal state, as Select's
   multiple mode does for `string[]`. Mutable `ref<[number, number]>` bindings
   would then compile too.
4. **Q4 — Release.** Recommended: one implementation change with the Select
   amendment, with minor Changesets for both packages, in a release the
   maintainer picks. Alternative: ship Slider first, because it needs no
   template change from consumers.

## Author CSS sizing amendment {#author-css-sizing-amendment}

> [!IMPORTANT]
> **Proposed 2026-12-18 and shipped in 0.7.0** with a minor Changeset and
> migration notes, because it changes published layout behavior of the
> headless slider. Approved on 2026-12-24 for @zprue743, under the pull
> request decisions they delegated for the rest of 0.8.0.

### Problem

The headless root set `position: relative`, `display: inline-block`,
`inline-size: 12rem` and `block-size: 2.5rem` (swapped when vertical) as
inline styles. An inline declaration outranks every stylesheet rule, so a
consumer `class` or media query could not resize or hide a headless slider
without `!important`, and the documented "set `inline-size` through `class`"
advice held only for the themed wrapper, which removed the inline width.

### Options considered

| Option                                                                                   | Plain author `class` / media query wins | Cost and risk                                                                                                                                                                                                                                       |
| ---------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. No inline display or size; default size from an in-flow content box** (chosen)      | Yes                                     | No stylesheet, so SSR, CSP and cascade layers are unaffected. The root becomes a `block` box by default, so in block flow a horizontal slider fills the line and a vertical one centers its rail in the line instead of being 12rem or 2.5rem wide. |
| B. Read custom properties inline (`inline-size: var(--ghost-slider-inline-size, 12rem)`) | No                                      | Still inline, so `.my-slider { inline-size: 20rem; display: none }` loses; only the custom property works.                                                                                                                                          |
| C. Inject a zero-specificity `:where()` stylesheet at runtime                            | Partly                                  | `@ghostvue/vue` ships no CSS today. An injected sheet is client-only (layout shift after SSR), needs a nonce under a strict CSP, and an unlayered or late-declared layer rule beats layered author CSS such as Tailwind utilities.                  |
| D. Ship a CSS file for the headless package                                              | Yes                                     | A new import every headless consumer must add; without it sliders lose their size.                                                                                                                                                                  |

### Contract

- The headless root's inline style is `position: relative` and
  `contain: layout`, merged with the consumer `style`. It sets no `display`,
  `inline-size` or `block-size`. Layout containment makes the root its own
  formatting context whatever `display` it gets, so the sizing float and clear
  below stay inside the slider: an outside float neither stretches the root
  nor moves its contents, and a `block` root sits beside such a float, as the
  inline-block root did. It changes no size and clips nothing; it also makes
  the root a stacking context and the containing block for `position: fixed`
  slot content.
- Empty, `aria-hidden` boxes inside the root give the default size as
  content: horizontal 12rem by 2.5rem, vertical 2.5rem by 12rem, each capped
  at 100% of the root. A zero-width float before the default slot holds the
  block-axis default, and a zero-height block after the slot holds the
  inline-axis default and clears the float. Default-slot content, such as a
  visible label, therefore starts at the top of the root and shares its box
  instead of following the default size in block flow. The boxes are not
  parts and have no `data-part`; their markup is not a public contract.
- Consequences: an unstyled root is 2.5rem thick (12rem tall when vertical).
  It is 12rem long in shrink-to-fit layouts (a flex row, `display:
inline-block`) and fills a block container otherwise. Any author
  `inline-size`, `block-size` or `display` on the root applies, and the rail
  and thumbs follow the root in both orientations and text directions.
- The themed recipe sets `display: inline-block` on the root inside
  `@layer ghostvue-theme` with zero specificity, so themed sliders render as
  before and consumer CSS still overrides them. The themed width rule is
  unchanged.

### GhostStepper audit

`GhostStepper` keeps no inline layout on its root; its inline `display: flex`
is on the `list` part and only lays out the steps by orientation. A consumer
class or media query already sizes or hides the stepper root, so it does not
share this problem and is unchanged.

### Backwards compatibility

- Headless sliders with no consumer CSS change size in block flow: a
  horizontal slider is as wide as its container instead of 12rem, and a
  vertical one spans the container's width with its rail centered. To keep the
  old box, add `display: inline-block` to the root, or set `inline-size`.
- Consumer CSS that set `inline-size`, `block-size` or `display` on the
  headless root without `!important` now applies where it used to be ignored.
- Themed sliders render as before. Their `display` can now be overridden by a
  consumer class.
- Accessibility is unchanged: the sizing boxes are `aria-hidden` and empty, and
  roles, names, values, keyboard and focus behavior do not change.

### Test plan

- Unit: the root has no inline `display`, `inline-size` or `block-size` in
  either orientation, and has inline `contain: layout`.
- Browser (`tests/e2e/slider-author-css.spec.ts`, fixture
  `apps/playground/slider-author-css.html`): at 390px a class sets the root's
  `inline-size` and a media query hides another root with `display: none`; an
  unstyled root is 12rem by 2.5rem in a flex row; rail and thumb positions
  follow an author-sized root horizontally and vertically, in LTR and RTL; a
  visible default-slot label starts at the top of an unstyled, a vertical and a
  class-sized root without changing its size or rail geometry; an unstyled
  slider after a tall outside float stays 2.5rem tall.
