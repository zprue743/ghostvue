---
schemaVersion: 1.0.0
component: GhostTextarea
components:
  - GhostTextarea
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the GhostTextarea specification as amended with submit-on-Enter (SE1–SE7) on 2026-12-01, directing that every change recommended by the independent first review be applied and then approved; those changes are in PR #706: https://github.com/zprue743/ghostvue/pull/706. Design approval only; not merge approval of any implementation or release inclusion. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1211: https://github.com/zprue743/ghostvue/pull/1211. Design approval only. On 2026-12-31 zprue743 approved the one look for all fields amendment, as written in PR #1472: https://github.com/zprue743/ghostvue/pull/1472. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-textarea.manifest.json
  - packages/themes/manifests/ghost-textarea.manifest.json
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
    applicable: true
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
unresolvedQuestions: []
---

# GhostTextarea specification

**Status:** Approved (see the frontmatter evidence). Originally proposed for
GHO-87, where spec and implementation shipped together.

**Submit-on-Enter amendment (0.4.0).** Approved on 2026-12-01 by @zprue743, together with the rest of this specification. Adds the opt-in `submitOnEnter` prop for
chat composers and comment boxes: `Enter` submits the textarea's form and
`Shift+Enter` inserts a newline. The rules are decisions
[SE1–SE7](#submit-on-enter). The rest of this contract is unchanged. The chat
recipe that uses it is in the
[GhostChatMessage specification](/specs/chat-message).

> **Amendment (approved 2026-12-26, implemented):** typing with an input method is no longer
> garbled when the app changes the text. See [Typing with an input method](#textarea-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** the same fill as the other fields. See
> [One look for all fields](#field-fill-amendment).

## Purpose and user problems

`GhostTextarea` is the multi-line text control. Authors, comments, and long
form fields need a native `<textarea>` that participates in HTML forms, keeps
controlled Vue `v-model` honest, and exposes disabled, readonly, invalid, and
required states without inventing a second form engine.

Sighted users type into a resizable (or auto-growing) field. Assistive
technology encounters an ordinary named textbox. A future `GhostField`
(GHO-71) will own label, description, and error text; this component stays a
single native control that Field can wire through `id` and `aria-*`
fallthrough.

## Non-goals

- It is not `GhostInput` (GHO-70), `GhostNumberInput` (GHO-89), or a
  contenteditable editor. Single-line text, numeric steppers, and rich text
  are other primitives.
- It is not `GhostField`. Labels, descriptions, error copy, and
  `aria-describedby` / `aria-errormessage` ownership belong to Field (or the
  consumer today). This component does not render a label or error and does
  not generate ids.
- It does not share a form-control abstraction with Input. GHO-70 is landing
  in parallel; duplicating a few prop names is cheaper than a premature
  shared base. A later Field issue can align both without a new package.
- It does not implement character counters, markdown, autocomplete
  suggestions, or mention/tag chips.
- It does not own a send action. `submitOnEnter` asks the textarea's own form
  to submit; what submitting does belongs to the form (or `GhostForm`). There
  is no `submit` event on the textarea and no submit button part.
- The unstyled component ships no visual styles. Size, tone, and chrome
  belong to the consumer or the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostTextarea` / `useGhostTextarea`:

| Prop            | Type      | Default | Contract                                                                                                                                                                   |
| --------------- | --------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `modelValue`    | `string`  | omitted | Controlled value. `undefined` is uncontrolled; `''` is a defined empty string.                                                                                             |
| `defaultValue`  | `string`  | `''`    | Initial uncontrolled value. Later changes are ignored, matching `useControllableState`.                                                                                    |
| `disabled`      | `boolean` | `false` | Native `disabled`. Not focusable, not editable, omitted from form submit.                                                                                                  |
| `readonly`      | `boolean` | `false` | Native `readonly`. Focusable and submitted; user edits are rejected by the UA.                                                                                             |
| `invalid`       | `boolean` | `false` | Sets `aria-invalid="true"` and participates in `data-state`. Does not invent error text.                                                                                   |
| `required`      | `boolean` | `false` | Native `required`. Constraint validation stays with the form.                                                                                                              |
| `rows`          | `number`  | `2`     | Native `rows`. Matches the HTML default so SSR and the UA agree. Auto-resize uses this as the minimum height.                                                              |
| `maxRows`       | `number`  | omitted | Auto-resize ceiling, in rows. Ignored when `autoResize` is false. When set below `rows`, `rows` wins as both min and max. Consumer CSS `max-height` still applies.         |
| `autoResize`    | `boolean` | `false` | Grow the field with its content after mount. Off by default so native `resize` and a fixed `rows` height remain the ordinary path.                                         |
| `submitOnEnter` | `boolean` | `false` | `Enter` submits the textarea's form owner with `requestSubmit()` instead of inserting a newline; `Shift+Enter` still inserts one. See [Submit on Enter](#submit-on-enter). |

```ts
type GhostTextareaSize = 'sm' | 'md' | 'lg' // themed wrapper only
```

Named ESM exports: `GhostTextarea`, `useGhostTextarea`, and the types above.
Headless behavior lives in the composable; the SFC is a thin unstyled
`<textarea>` that spreads `rootProps`.

Native textarea attributes and event listeners fall through to the single
root. That fallthrough, not dedicated props, is how consumers attach `id`,
`name`, `placeholder`, `maxlength`, `autocomplete`, `wrap`, `cols`, `form`,
and Field-ready ARIA (`aria-label`, `aria-labelledby`, `aria-describedby`,
`aria-errormessage`). The component owns `aria-invalid` from `invalid`; do
not redeclare `aria-*` as camelCase props. `useGhostId` is unused: Field (or
the consumer) supplies the id.

Themed `@ghostvue/themes` `GhostTextarea` wraps the unstyled component and
adds one visual prop. Same behavioral props; this exists only on the themed
wrapper:

| Prop   | Type                   | Default | Contract                                                        |
| ------ | ---------------------- | ------- | --------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'`  | Control size (padding and font). The default omits `data-size`. |

Importing it loads the default stylesheet and wraps the instance in
`.ghost-themed-scope` so recipe CSS applies without forcing every
`.ghost-textarea` on the page. The wrapper sets `data-size` from `size`.
There is no `variant` / `tone`; invalid uses `--ghost-border-danger` from
the `invalid` prop, and disabled uses `--ghost-action-disabled-*`.

### v-model contracts

`v-model` is a `string` (`modelValue` / `update:modelValue`).
`useControllableState` owns the write path:

- Controlled iff `modelValue` is not `undefined`. `''` is controlled empty.
- Uncontrolled starts at `defaultValue` (default `''`). Later
  `defaultValue` changes are ignored.
- Assignment is synchronous: skip when `Object.is(current, next)`, write
  local state when uncontrolled, then emit `update:modelValue` before the
  setter returns.
- Updates happen on native `input` (every change, including IME
  composition updates the value as the UA does). There is no second
  `update:modelValue` on `change`; native `change` still falls through.

The displayed string is the model. The component never trims, parses, or
mutates the consumer's string beyond writing the next textarea value.

**Reset baseline (GhostVue policy).** `defaultValue` establishes GhostVue's
reset baseline, captured once at mount; later `defaultValue` changes are
ignored. `modelValue` controls the current value. This is not native reset
semantics: [native `form.reset()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/reset)
restores from the control's current default content/attributes. Pin the
baseline at mount for predictable uncontrolled instances. Reusing the same
control for another record without remounting keeps the original baseline — use
controlled state or `:key` when the baseline must follow the record.

**Form reset reconciliation** matches [GhostInput](/specs/input#v-model-contracts):
emit the captured baseline (skip redundant emit via `Object.is`), parent-owned
controlled values, `nextTick` DOM restore when ignored, microtask after full
`reset` dispatch (late `document` / `window` cancel is a no-op). The root
`defaultValue` attribute mirrors the captured baseline for native participation.

### Events, callbacks, slots, and exposed methods

No content slot: a native `<textarea>`'s value is the model, not children.
No component-specific events besides `update:modelValue`. `submitOnEnter`
adds no event: it calls `requestSubmit()` on the form owner, so the form's own
`submit` event (and `GhostForm`'s `submit` emit) is the single place a send
happens, whether it came from `Enter` or a submit button. Native listeners
such as `@input`, `@change`, `@focus`, and `@blur` attach to the textarea
and receive the native event. Vue merges consumer `@input` with the
composable's model writer.

A component template ref exposes:

- `element: HTMLTextAreaElement | null`
- `focus(options?: FocusOptions): void`
- `blur(): void`

The methods are no-ops before mount or after unmount. Consumers should not
depend on any markup beyond the root textarea (the themed wrapper's extra
span is not a public layout surface). There is no `select()` sugar;
`element` is enough for caret APIs.

`useGhostTextarea` also returns `resize(element?)` so a headless composable
user can measure without the SFC. When the composable receives an `element`
getter, it attaches the auto-resize lifecycle itself.

## State model

The value is either controlled or uncontrolled, never both. Disabled,
readonly, invalid, and required are independent configuration flags and may
overlap.

### Loading, empty, disabled, read-only, and error states

There is no loading state. An empty string is a valid value.

Disabled sets the native `disabled` attribute: the control leaves sequential
focus order, ignores input, and is omitted from form submit. Readonly sets
native `readonly`: the control stays focusable and is submitted, but the UA
rejects edits. When both are true, both attributes are present; native
disabled wins for focus and submit.

Invalid is consumer-owned. It sets `aria-invalid="true"` whenever the prop
is true and does not set `aria-invalid="false"` when it is not (omission
matches an ordinary valid field). Required sets native `required` and does
not duplicate `aria-required`. Constraint validation, error copy, and live
announcements belong to the form / future Field.

`data-state` is a single hook with precedence **disabled > readonly >
invalid**. Native `disabled` / `readonly` / `aria-invalid` remain the
semantic source of truth, so themed CSS can still style an invalid readonly
field from `aria-invalid`.

### Submit on Enter

These decisions define `submitOnEnter`. They apply only while the prop is
true; without it, `Enter` is native and the component adds no key listener.

The handler checks, in this order, and stops at the first match: a consumer
handler already prevented the default (SE5); an IME composition owns the key
(SE3); the key is not `Enter` or carries a modifier (SE2); the textarea is
read-only (SE6); the keydown is a repeat (SE4); there is no form owner (SE7).
Only a keydown that passes every check submits (SE1).

- **SE1. Plain Enter submits.** A `keydown` of `Enter` with no `Shift`, `Alt`,
  `Control`, or `Meta` modifier calls `preventDefault()` (no newline) and then
  `requestSubmit()` on `element.form`. `requestSubmit()` runs constraint
  validation and fires the form's `submit` event, exactly as a submit button
  would. The textarea keeps focus. Whether an empty or whitespace-only value
  should send is the form's decision; the component submits either way.
- **SE2. Modified Enter is native.** `Shift+Enter` inserts a newline, including
  when held. `Alt+Enter`, `Control+Enter`, and `Meta+Enter` keep the
  browser's default and do not submit.
- **SE3. IME composition is never a submit.** When `isImeComposing(event)` is
  true (the shared helper GhostVue's other keyboard handlers use), the key
  belongs to the input method: `Enter` confirms the candidate and nothing is
  submitted. This covers the WebKit case where the confirming `keydown`
  reports `isComposing === false` with `keyCode === 229`.
- **SE4. Held Enter does not repeat sends.** A plain `Enter` keydown (one that
  passed SE2's modifier check) with `event.repeat` true calls
  `preventDefault()` and does not submit, so holding `Enter` sends once and
  inserts no newlines. Repeats of `Shift+Enter` and other keys are untouched.
- **SE5. Consumers can cancel.** The component calls a consumer `@keydown`
  first and then runs its own handler, which does nothing if the consumer
  called `preventDefault()`. Vue merges fallthrough listeners after the
  component's own, so this order is not automatic: the component sets
  `inheritAttrs: false`, takes `onKeydown` out of the fallthrough attributes,
  and invokes it before its handler (the existing `invoke-attr-handler`
  helper). The order must hold through the themed wrapper too. This is how an
  app keeps `Enter` for its own mention or slash-command popup, for example
  with `@keydown.enter.prevent` while the popup is open.
- **SE6. Disabled and read-only.** A disabled textarea receives no keys. A
  read-only textarea with `submitOnEnter` does not submit and does not insert
  a newline. Apps commonly set `readonly` while a send is in flight, and a
  second `Enter` must not resend.
- **SE7. No form owner.** When `element.form` is `null`, `Enter` keeps its
  native newline behavior and a development warning is logged once per
  instance, naming `submitOnEnter` and the missing form. The composer recipe
  always wraps the textarea in a `<form>` or `GhostForm`.

### Async behavior

The component performs no asynchronous work. Auto-resize measurement runs
synchronously after mount, on `input`, on value changes, and on element
resize.

## Consumer data

The model is a `string`. The component does not accept objects, adapters, or
nested paths, and it does not mutate a consumer-owned string instance beyond
replacing the model with the next string from `input`.

## Accessibility contract

### Semantics and relationships

The root is always a native `<textarea>`. There is no `role` override.
Accessible name comes from a native `<label for>`, `aria-label`, or
`aria-labelledby` supplied by the consumer (or later by Field). Description
and error relationships are fallthrough `aria-describedby` /
`aria-errormessage`. This component never generates those ids.

`invalid` exposes `aria-invalid="true"`. `required` and `disabled` /
`readonly` use native attributes. The control is not a composite widget;
there is no APG pattern beyond
[ARIA textbox](https://www.w3.org/WAI/ARIA/apg/patterns/textbox/) on a
native host.

### Keyboard interaction

Native platform behavior:

| Key                        | Behavior                                                                                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Printable characters       | Insert text when enabled and not readonly.                                                                                                            |
| `Enter`                    | Insert a newline. Does not submit the form. With `submitOnEnter`, submits the form owner instead (SE1); not while composing (SE3) or read-only (SE6). |
| `Shift+Enter`              | Insert a newline, with or without `submitOnEnter`.                                                                                                    |
| `Tab` / `Shift+Tab`        | Leave the field. Native tab order.                                                                                                                    |
| `Escape`                   | No component handling.                                                                                                                                |
| Arrow keys, Home/End, etc. | Native caret movement.                                                                                                                                |

Disabled fields are not in sequential tab order. Readonly fields are.

The component adds no key listeners unless `submitOnEnter` is set; that
listener handles only `Enter` (SE1–SE7). Auto-resize must not `preventDefault`
on `input` or keys.

### Focus behavior

Enabled and readonly textareas participate in native tab order and use
consumer-supplied (or themed) focus styling. Disabled textareas do not
receive sequential focus. The exposed methods delegate to the native
element and do not restore or trap focus. Auto-resize must not steal focus
or move the caret.

### Assistive technology expectations

Assistive technology encounters an ordinary named multiline textbox. Invalid
is conveyed through `aria-invalid` and, when Field exists, through associated
error text. Required is conveyed through native `required`. The component
does not use a live region; announcement of validation belongs to the form.

Unlabeled playground or docs samples are invalid. Every shipped example
includes a visible `<label>` or `aria-label`.

`submitOnEnter` changes what `Enter` does in a multiline textbox, which a
screen-reader user cannot see. Every example that sets it also connects a
short visible hint ("Enter to send, Shift+Enter for a new line") through
`aria-describedby`. The component does not generate that hint, because its
wording and language belong to the app.

## Rendering and customization

The unstyled component renders exactly one `<textarea>`. Attribute
fallthrough and the model are the customization API. There is no default
slot and no inner wrapper.

Stable styling hooks follow ADR 0004 and the existing `data-*` configuration
used by `GhostButton` (`data-size`, `data-state`). They are not a new
styling-hooks contract (GHO-38 remains undecided):

- class `ghost-textarea`
- `data-part="root"`
- `data-state="disabled"` \| `"readonly"` \| `"invalid"` with the precedence
  above; omitted when none apply
- `data-auto-resize=""` when `autoResize` is true (configuration, like
  `data-block` on Button)
- themed `data-size="sm"` \| `"lg"`; default `md` omits the attribute

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostTextarea` on the same page stays unstyled when the stylesheet
is loaded. Token values inherit from the nearest `.ghost-theme` /
`[data-ghost-theme]`. There is no `pt` passthrough object.

Themed visual values use existing semantic tokens only:

- `--ghost-surface-bg` for the field fill, and `--ghost-surface-muted-bg` when
  read-only
- `--ghost-text-default` for text
- `--ghost-text-default` mixed with `--ghost-surface-bg` for placeholder: softer
  than a value, and at least 4.5:1 on the field
- `--ghost-control-border`, at least 3:1 on the page, and
  `--ghost-border-hairline-width` for the rest stroke
- `--ghost-border-danger` when `aria-invalid="true"`
- `--ghost-action-disabled-*` when disabled
- `--ghost-action-radius` for corner radius
- `--ghost-control-size-*-padding-block/inline` and
  `--ghost-control-size-*-font` for size
- `--ghost-type-family-sans`, `--ghost-type-line-normal`,
  `--ghost-type-weight-regular`
- `--ghost-focus-ring-*` for `:focus-visible`

Themed default: `inline-size: 100%`, `resize: vertical` when auto-resize is
off, `resize: none` when it is on. Used `block-size` is
`rows * 1lh + padding + border` (via `--_ghost-textarea-rows`) so Chromium
does not size from font metrics, which rounded 1px differently across
fontconfigs. Forced colors map fill to `Field` and text to `FieldText`.
There are no per-component tokens.

## Environment behavior

### SSR and hydration

Setup reads no browser globals. Server markup is a native `<textarea>` with
`rows`, native state attributes, and the current value. Auto-resize **must
not** write inline `height` during render: measuring `scrollHeight` on the
server is impossible, and writing a post-measure height before mount would
hydrate-mismatch. Measurement runs in `onMounted`, on `input`, on model
changes, and on `ResizeObserver` of the element. The first client paint may
be the `rows` height, then it grows; that flash is accepted over a
hydration mismatch.

`ResizeObserver` is attached only after mount, only while `autoResize` is
true, and is disconnected on unmount or when `autoResize` becomes false.
Turning auto-resize off clears the inline height.

`maxRows` is converted to a pixel ceiling from computed `line-height`,
block padding, and border. If `line-height` is `normal`, the implementation
falls back to `font-size * 1.5` (`--ghost-type-line-normal`). Consumer
`max-height` CSS still clamps overflow; when the content exceeds the cap,
`overflow-y` becomes `auto` so the leftover lines remain reachable.

### Mobile and touch

Native virtual keyboard, selection, and zoom are preserved. The themed
wrapper uses control padding tokens; coarse-pointer floors on
`--ghost-control-touch-min` are already satisfied by two rows. Applications
remain responsible for adequate tap targets in the surrounding layout.

With `submitOnEnter`, the virtual keyboard's return key submits, and most
virtual keyboards have no `Shift+Enter`, so touch users cannot insert a
newline. That is the usual tradeoff in mobile chat apps. The docs show
passing `enterkeyhint="send"` through fallthrough so the key reads "Send", and
binding `submitOnEnter` to a fine-pointer media query when an app needs
newlines on touch devices. The component sets neither automatically.

## Performance

Value updates are constant-time. Auto-resize measures one element per
`input` / model change / observed resize. There is no global listener,
timer, or registry. One `ResizeObserver` per auto-resizing instance,
cleaned up on unmount.

## Composition

`useGhostTextarea` owns the model (`useControllableState`), native
disabled/readonly/required, `aria-invalid`, `data-part` / `data-state` /
`data-auto-resize`, auto-resize measurement, and the `submitOnEnter` key
handler (reusing `isImeComposing`). `GhostTextarea` spreads
those onto a native `<textarea>`. Themed `GhostTextarea` wraps that
component. Behavior stays in `packages/vue` because its component,
attribute-fallthrough, v-model, and template-ref contracts are Vue-specific.
No framework-neutral core abstraction is needed. No shared form-control
helper is introduced for Input.

The machine-readable contracts are
`packages/vue/manifests/ghost-textarea.manifest.json` and
`packages/themes/manifests/ghost-textarea.manifest.json`.

## Test plan

- Vue tests cover defaults (`textarea`, `rows=2`, empty uncontrolled value),
  controlled and uncontrolled `v-model`, `defaultValue` ignored after mount,
  native `disabled` / `readonly` / `required`, `aria-invalid` from `invalid`,
  `data-state` precedence, `data-auto-resize`, attribute/`id`/`aria-*`
  fallthrough, form association via `name`, exposed refs, and deterministic
  SSR markup that does not include an inline height.
- Composable tests cover the same state matrix, model writes, and
  `resize()` as a no-op when `autoResize` is false or the element is null.
- Browser tests cover typing into a labeled field, form submit of the
  native value, disabled/readonly/invalid/required semantics, auto-resize
  growing with content and honoring `maxRows` (height stops; overflow
  scrolls), themed size geometry, and an axe scan of pages that use the
  component.
- Compile-time tests cover native textarea attribute types on
  `GhostTextareaProps` and the exposed ref contract.
- Submit-on-Enter (Vue tests with a real `<form>`): plain `Enter` calls
  `requestSubmit` once and inserts no newline; `Shift+Enter` inserts a newline;
  `Alt`, `Control`, and `Meta` with `Enter` do not submit; `isComposing` and
  `keyCode === 229` keydowns do not submit; a repeated keydown neither submits
  nor inserts; a consumer `@keydown` that prevents default cancels it;
  read-only does not submit; no form owner keeps the newline and warns once;
  invalid `required` content runs constraint validation and does not fire
  `submit`; `GhostForm` receives its `submit` emit. The consumer-cancel case
  (`@keydown.enter.prevent`) and a held `Shift+Enter` (newlines, no submit)
  run through both the headless and the themed `GhostTextarea`.
- Browser: in a real form, typing then `Enter` fires the form's `submit`
  with focus still in the textarea, and `Shift+Enter` adds a line. A Chromium
  IME test drives a composition through CDP `Input.imeSetComposition` (as the
  command palette and data grid tests do) and confirms it with `Enter`
  without submitting.
- No framework-neutral unit tests: the component owns no core logic.
- Visual baselines: registered examples, via the existing examples visual
  suite.

## Documentation plan

Publish `docs/components/textarea.md` with an API reference, a labeled
basic `v-model` example, the composable path, disabled/readonly/invalid/
required, auto-resize with `maxRows`, a native form example, component
refs, themed use, styling hooks, Field-ready `id` / `aria-*` notes, and
SSR guidance. Mirror the same examples in the playground gallery.

The submit-on-Enter amendment adds a "Submit on Enter" section with a
composer example (`examples/textarea/submit-on-enter.vue`): a form with an
auto-resizing textarea, a visible key hint wired through `aria-describedby`,
`enterkeyhint="send"`, and a submit button. It notes the touch tradeoff and
the read-only-while-sending pattern.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.
`submitOnEnter` is opt-in and defaults to `false`, so existing textareas keep
native `Enter`. The public contract comprises the behavioral props, `useGhostTextarea`,
`v-model` timing, single-root attribute fallthrough, exposed refs,
`ghost-textarea` / `data-part` / `data-state` / `data-auto-resize`, native
form semantics, auto-resize measurement rules, and the themed `size` prop
plus CSS custom properties.

Future changes require compatibility review even when prop names are
unchanged: changing `rows` default, measuring during SSR, generating ids,
adding a label slot, introducing a shared form-control base, or changing
styling hooks.

## Open architectural questions

None blocking.

- **GHO-38 styling hooks.** This component uses the existing `data-part` /
  `data-*` configuration attributes. It does not introduce a parallel hooks
  contract.
- **Field (GHO-71).** Deferred. Standalone `id` / `aria-*` fallthrough is
  the integration surface. Do not generate ids here in anticipation.
- **Shared form-control primitive with GhostInput (GHO-70).** Rejected for
  this issue. Both components may repeat `disabled` / `readonly` /
  `invalid` / `required` / `v-model`. Align later under Field if needed.
- **CSS `field-sizing: content`.** Rejected as the only auto-resize
  mechanism: support is still uneven, and max-rows needs measurement. It
  may be added later as progressive enhancement in themed CSS without
  changing the headless contract.

## Typing with an input method (approved) {#textarea-amendment}

> **Approved by zprue743 on 2026-12-26 for `0.9.0`** in
> [PR #1211](https://github.com/zprue743/ghostvue/pull/1211), and implemented in
> [PR #1226](https://github.com/zprue743/ghostvue/pull/1226).

One fix and no new API.

### The fix {#textarea-composition}

People who write Japanese, Chinese or Korean, and many who use a phone keyboard, build a word in
steps. The browser owns the text during that time. The textarea writes the model back after each
step. When the parent changes the text, that breaks the word: with a parent that stores
uppercase text, typing "kan" leaves `KKAKANKAN` in the field, checked in Chromium.

`GhostInput` had the same fault. Its [approved fix](/specs/input#input-composition) applies here
without a difference:

- While composing, the component does not write to the field. The model still updates with each
  step.
- When composition ends, or the field loses focus or is reset first, the field shows the model
  once. The parent above ends with `KAN`.
- Outside a composition nothing changes.

Two things only the textarea has:

- `autoResize` keeps measuring during composition, because it reads the text in the field
  and does not write it. It measures once more after the field shows the model at the end,
  since the model itself may not change at that moment.
- `submitOnEnter` is not affected. An `Enter` that ends a composition still does not submit.

`GhostPromptComposer` and `GhostMentionInput` use this textarea and get the fix.

### Not added {#textarea-not-added}

| Request                    | Why not, and what to use                                                                                                                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Character counter          | Declined for [`GhostInput`](/specs/input#input-not-added) with a guide example instead. The same example works with a textarea, and the textarea guide links to it. It is shown, not cut off with `maxlength`. |
| Clear button and loading   | The model and the work belong to the app. A long text also deserves an undo more than a quick way to delete it. For a save in progress, set `readonly`, which keeps the focus.                                 |
| More control over the size | `rows`, `maxRows`, `autoResize`, `size` and the browser's resize handle ship today, and CSS sets the width.                                                                                                    |

### Tests {#textarea-amendment-tests}

| Must hold                                            | Broken if                                       | Evidence                                                                                            |
| ---------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A changed or shortened model does not disturb a word | "kan" ends as `KKAKANKAN`                       | Chromium with real composition events, with parents that uppercase, shorten and refuse              |
| The final text is the parent's                       | The field keeps `kan` while the model has `KAN` | The same test, value and caret after the end                                                        |
| Reset or blur in the middle leaves no stale state    | The next letter is not reconciled               | Vue test with synthetic events                                                                      |
| The height follows a composed line                   | The field grows only after the word is final    | Browser, `autoResize` with a composition that wraps, and with a parent that shortens it to one line |
| `Enter` that ends a composition does not submit      | The message is sent with half a word            | Existing test, unchanged                                                                            |

An input method on a real Windows, macOS and Android keyboard is a manual check.

### Compatibility {#textarea-amendment-compatibility}

A patch Changeset for `@ghostvue/vue`. No API changes. During a composition the field can differ
from the model for a moment, which is the point of the fix. Estimated size: 0.1 kB.

### Approved decisions {#textarea-amendment-decisions}

1. Fix composition as in `GhostInput`.
2. Add no props.

## One look for all fields (approved) {#field-fill-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472), and
> implemented in PR [#PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

In dark, a textarea is lighter than the input above it, and a read-only one has almost no fill of its own.
This changes the themed recipe:

- **Fill.** `--ghost-surface-bg`, as in `GhostInput`, instead of `--ghost-elevation-1-bg`. In light mode the default
  theme shows no difference.
- **Read-only.** `--ghost-surface-muted-bg`, as in `GhostInput`, instead of `--ghost-surface-subtle-bg`.
- [`GhostMentionInput`](/specs/mention) uses this textarea and follows.
  [`GhostPromptComposer`](/specs/prompt-composer) has a frame of its own and keeps its fill.
- **Invalid date and time inputs.** An invalid field has a danger border and nothing else. The inputs of [`GhostDatePicker`](/specs/date-picker) and
  [`GhostTimePicker`](/specs/time-picker) used on their own also have a pink fill today, and lose it with the red text.

| Must hold                                                                                                                    | Would break it                        | Evidence                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------- |
| Textarea, date input and time input have the fill and text color of a `GhostInput`: at rest, read-only, disabled and invalid | One recipe is forgotten               | Browser test that compares computed colors on one page, light and dark |
| Text and placeholder stay at 4.5:1, and the border at 3:1                                                                    | A palette with a different page color | The existing contrast tests in all four palettes                       |

**Compatibility.** Minor for `@ghostvue/themes`, and a row in the upgrade guide.
