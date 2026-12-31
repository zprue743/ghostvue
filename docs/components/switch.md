# GhostSwitch

`GhostSwitch` is an unstyled on/off control with `role="switch"`, Vue
`v-model`, and native form participation. Import it from `@ghostvue/vue` for
headless use, or from `@ghostvue/themes` for the default track-and-thumb
treatment.

<GhostExample id="switch/workspace-security" />

The security settings card pairs themed `GhostSwitch` with `GhostField` rows
so each label and description aligns beside its switch and the locked policy
row stays disabled.

## Basic use

The root is a native `<button type="button" role="switch">`. Space and Enter
both toggle, because native button activation fires for both keys. APG lists
Space as required and Enter as optional; this host implements the optional
key.

Name the control with [`GhostField`](./field.md) when it needs a hint. A
`<label for>` and a matching switch `id` also work with a standalone control. Do not
put "On" / "Off" in the accessible name; the name must stay stable while
`aria-checked` changes.

## Themed use

<GhostExample id="switch/themed" />

Importing `GhostSwitch` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/switch.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-switch begin -->

<!-- Source: packages/themes/manifests/ghost-switch.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostSwitch` API, which it forwards:

| Prop   | Type                                | Default    | Description                                                                      |
| ------ | ----------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'`              | `"md"`     | Control size. The default omits data-size so CSS can treat a missing hook as md. |
| `tone` | `'accent' \| 'neutral' \| 'danger'` | `"accent"` | Semantic color of the on track. The default omits data-tone.                     |

<!-- @generated docs-api:themes/ghost-switch end -->

The themed switch keeps `--ghost-control-size-*-min` as its hit target, so
it lines up with a `GhostButton` of the same size, and paints a smaller
track proportioned from `--ghost-control-size-*-font` (16, 20 and 24px tall
for `sm`, `md` and `lg` at comfortable density). The on fill uses
`--ghost-action-primary-*` (or the matching tone) and
`--ghost-gradient-action-*`. Off uses `--ghost-border-strong`, which
keeps the track at 3:1 or more against the canvas and the thumb. There are
no per-component tokens.

You can also import the stylesheet and wrap unstyled switches in
`.ghost-theme` when you want a region of headless components to pick up the
defaults. See the [default theme guide](../themes/default.md).

The thumb moves with a transform, so sliding it lays out nothing. It reads its
direction from the nearest `dir` attribute: in right-to-left text, on is the left
end. Set `dir`, not only the CSS `direction` property. Under `dir="auto"` the
thumb changes ends at once, without the slide.

## Disabled and read-only

<GhostExample id="switch/states" />

Disabled uses native `disabled`: the switch leaves the tab order, ignores
activation, and is omitted from `FormData`. Read-only stays focusable, sets
`aria-readonly="true"`, ignores user activation, and still submits.
Programmatic `v-model` writes apply in both states. When both flags are set,
native disabled wins.

With the theme, a disabled switch fades by `--ghost-action-disabled-opacity`. On keeps
a trace of its tone, and off stays gray. In forced colors, on is a filled gray track
and off a hollow one.

## Error state {#error}

<GhostExample id="switch/invalid" />

A switch has no `invalid` prop. Set `aria-invalid="true"`, or spread the slot
props of `GhostFieldControl`, which do that for a field in error. Off, the track is
hollow with an edge in the danger color. On, it is filled with that color and has a light
line inside the edge, dark in dark mode, so it differs from a valid switch without color. In
forced colors the border is thicker. A disabled switch does not show an error. Write next to it
what is wrong, for example with `GhostFieldError`.

## Form participation

<GhostExample id="switch/form" />

Turn **Daily digest** off and select **Save**. When the page reloads, the
example restores the last choice from browser storage. **Reset** restores the
initial on value in the form. Select **Save** again to store that value.

A named switch contributes `name=value` while it is on and enabled, and
contributes nothing while off, matching a native checkbox. `form.reset()`
restores the mounted `defaultValue` (or `false`). Controlled parents that
keep `v-model` in sync with `update:modelValue` reset as well.

## Customize with headless switches

Import from `@ghostvue/vue` for your own track and thumb styling, or bind
the composable to a native button. The basic example's short style block is a
starting point to copy: it fills the track and moves the thumb through the
root's `[data-state="checked"]` hook and dims a disabled switch.

<GhostExample id="switch/basic" />

<GhostExample id="switch/composable" />

### Component refs

<GhostExample id="switch/ref" />

The ref exposes `element`, `checked`, `toggle()`, `focus(options?)`, and
`blur()`. Before mount and after unmount, `element` is `null` and the
methods are safe no-ops. `toggle()` is the user-activation path and is a
no-op while disabled or readonly.

### Styling

The unstyled component renders a `<button>` with class `ghost-switch`,
`data-part="root"`, and `data-state="checked"` or `data-state="unchecked"`.
The decorative track and thumb are `data-part="track"` and
`data-part="thumb"`. There is no layout wrapper to target on the unstyled
root (the hidden input is not a styling surface).

```css
.ghost-switch[data-state='checked'] {
  /* Applies only while the switch is on. */
}
```

<!-- @generated docs-api:styling/ghost-switch begin -->

<!-- Source: styling in packages/vue/manifests/ghost-switch.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component     | Hook                     | Description                                                                                                                          |
| ------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostSwitch` | `data-part="root"`       | The native button element.                                                                                                           |
| `GhostSwitch` | `data-part="track"`      | Decorative track inside the root. aria-hidden. Select its state from the root, as in `[data-state='checked'] > [data-part='track']`. |
| `GhostSwitch` | `data-part="thumb"`      | Decorative thumb inside the track. Select its state from the root, as in `[data-state='checked'] [data-part='thumb']`.               |
| `GhostSwitch` | `data-state="checked"`   | Switch is on. Pair with aria-checked=true.                                                                                           |
| `GhostSwitch` | `data-state="unchecked"` | Switch is off. Pair with aria-checked=false.                                                                                         |

The components on this page also set `[aria-checked]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-switch end -->

## API

<!-- @generated docs-api:vue/ghost-switch begin -->

<!-- Source: packages/vue/manifests/ghost-switch.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type      | Default | Description                                                                        |
| -------------- | --------- | ------- | ---------------------------------------------------------------------------------- |
| `defaultValue` | `boolean` | `false` | Initial on/off when modelValue is omitted. Form reset restores this mounted value. |
| `disabled`     | `boolean` | `false` | Native disabled: not focusable, not operable, and not submitted.                   |
| `form`         | `string`  | —       | Associates the hidden input with an external form id.                              |
| `modelValue`   | `boolean` | —       | Controlled on/off. Omit for uncontrolled mode.                                     |
| `name`         | `string`  | —       | Form field name. Submits name=value while on and enabled.                          |
| `readonly`     | `boolean` | `false` | Focusable and submitted, but not user-operable. Expressed as aria-readonly.        |
| `value`        | `string`  | `"on"`  | Submitted string when on. Same default as a native checkbox.                       |

| Slot      | Slot props | Description                                                                                                                                                         |
| --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `default` | —          | Optional inner content, usually a visible name. Prefer a label for=id or aria-label when the name should not sit inside the control. Do not put On/Off in the name. |

<!-- @generated docs-api:vue/ghost-switch end -->

`v-model` is a boolean. Native attributes and listeners fall through to the
button, except `name`, `value`, and `form`, which route to the hidden form
input. The default slot is optional inner content. The component does not
generate an `id`.

The host is a `button`, not `input[type="checkbox"]`. A checkbox cannot
implement `readonly` natively, Enter would submit a form instead of
toggling, and sharing that host with `GhostCheckbox` would create the
shared abstraction GHO-31 forbids. Form submit uses a `type="hidden"`
input so the switch stays the only labelable element.

## Accessibility and environment behavior

Enabled switches retain native `Enter`, `Space`, pointer, touch, and focus
behavior. Disabled switches use native disabled semantics. Read-only
switches remain focusable while activation is suppressed. Without the
themed wrapper, you own visible focus indication, sufficient contrast, and
an adequate touch target.

SSR markup is deterministic from props and slot content. The form-reset
listener is registered after mount. No other listeners, timers, or
observers require cleanup.

See the [GhostSwitch specification](/specs/switch) for the complete
behavior and compatibility contract, including the host-element decision.
