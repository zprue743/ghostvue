# GhostButton

`GhostButton` is a native action control with safe form behavior and a
consumer-owned loading state. Import it from `@ghostvue/themes` for the default
visual treatment, as every example on the ordinary path below does. Teams that
bring their own styles can use the same contract from `@ghostvue/vue`; see
[Advanced: headless composition](#advanced-headless-composition).

## Action area

<GhostExample id="button/action-bar" />

A save and publish bar shows the usual hierarchy. **Publish** is the one solid
accent action. **Save draft** is a neutral outline. **Discard changes** is a
ghost danger action, kept apart from the primary so it is not hit by mistake.
Use the controls to change the size of every action or to preview the pending
publish. While pending, the button keeps its width and focus, and the status
line under the title is a polite live region that reports the result.

The row adapts to its own width with a container query. Narrow
previews stack the summary above the actions and put the destructive action on
its own row.

The default `type` is `button`, so placing the component in a form does not
submit accidentally. Set `type="submit"` or `type="reset"` explicitly when that
native behavior is intended.

## Refresh and retry {#refresh-and-retry}

<GhostExample id="button/refresh-status" />

Focus **Refresh status** and press `Enter`. The first request fails on purpose.
While it runs, the button is busy: it blocks further activation but keeps focus
and the same name. When the failure ends the loading state, focus is still on
the button, so pressing `Enter` again retries from the same place. The status
line beside the title is a polite `role="status"` region: it reports the pending
check, the failure, and the recovered result without moving focus. The button
does not announce results itself; the application owns the request and its
message.

## Loading and disabled actions

<GhostExample id="button/loading" />

The themed wrapper hides everything in the slot while loading, colored icons and
images included, but keeps it in the layout, so a pending button stays the same
size and nothing around it moves. Disabled
buttons use desaturated action colors rather than a faded rest tone and leave
the tab order. A loading button stays focusable and still draws the focus ring.

Loading adds `aria-disabled="true"`, `aria-busy="true"`, and
`data-state="loading"`. Activation is blocked while the native button remains
focusable, so an action becoming pending does not discard the user's focus
position. Slot content remains rendered so the button keeps the same accessible
name. The application still owns the asynchronous operation, errors,
cancellation, and any success or failure announcement.

### Unavailable, but still focusable {#keep-focus}

A disabled button leaves the tab order, and loses focus if it had it. If a press
can make a button unavailable, such as **Undo** at the last step, set
`aria-disabled="true"` instead of `disabled`. The theme gives it the same disabled
look, and it keeps focus and its focus ring.

The attribute alone does not block anything: a click, `Enter` or `Space` still
runs your handler, and a `type="submit"` button still submits. Return early in the
handler when there is nothing to do.

```vue
<GhostButton
  :aria-disabled="canUndo ? undefined : 'true'"
  @click="canUndo && undo()"
>
  Undo
</GhostButton>
```

### Loading without the theme

The headless button sets the same loading attributes but draws no ring. To draw one
with your own CSS, copy the [headless loading example](#headless-loading).

## Icon-only actions

Icon-only buttons require an accessible name. Hide decorative icon content from
assistive technology with `aria-hidden="true"` (and `focusable="false"` on
inline SVG).

<GhostExample id="button/icon-only" />

With the themed wrapper, `iconOnly` is a prop. Text buttons normally receive
their accessible name from the slot. You can also forward `aria-labelledby` or
`aria-describedby`, or compose with `GhostVisuallyHidden` when the name should
be translated as content.

In development, a button that renders without a name logs
[`GHOST161`](../warnings.md#ghost161) once, with its markup so you can find it.
Text, `aria-label`, `aria-labelledby`, `title`, an image's `alt`, and a
`<label>` all count as a name; content with `aria-hidden="true"` does not. The
check runs after the button mounts and is not part of production builds.

GhostButton ships no icons and has no icon prop or icon slot. Put your own icon
component or SVG in the default slot and add `data-part="icon"` so the themed
wrapper sizes it with `--ghost-action-icon-size`; it inherits the button color
through `currentColor`. See
[ADR 0013: Icon strategy](../adr/0013-icon-strategy.md) and
[icons in the default theme](../themes/default.md#icons).

## Icons on both sides and your own loading mark {#icons-and-loading-mark}

<GhostExample id="button/marked-parts" />

The slot is a row, so an icon before the text leads and one after it trails.
While loading, only the element with `data-part="loading-indicator"` is visible.
It replaces the default ring and can sit inside another element. The theme does
not hide an element that contains the mark, so give that element no color of its
own.

## Links that look like buttons {#links}

`GhostButton` is always a native `<button>`. It takes no `as`, `href` or `to`,
and in development it logs [`GHOST295`](../warnings.md#ghost295) when it gets
one. For navigation, use [`GhostLink`](./link.md) with `appearance="button"`:

```vue
<GhostLink :as="RouterLink" appearance="button" to="/press">Press</GhostLink>
```

## Variants, tones, and sizes {#themed-use}

<GhostExample id="button/themed" />

Importing `GhostButton` from `@ghostvue/themes` loads every style it needs. If
you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/button.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper; see its [generated
reference](/reference/themes/ghost-button).

Themed size, padding, gap, radius, and type come from density, spacing, and
roundness tokens. A medium button at comfortable density is 36px tall, with a
6px radius at `--ghost-roundness: 1`; compact density makes it 32px and spacious
40px. Compact and spacious nest through `data-ghost-density`; coarse pointers
floor heights to 44px. See [density, type, and roundness](../themes/density.md).

Solid accent (the default), neutral, and danger fills use `--ghost-gradient-action-*`
(a restrained single-hue fill in `default`, or expressive OKLCH gradients in
`vibrant`) with an inset hairline bevel and elevation-1 shadow.
Hover, press, selected, and dragged are **state-layer overlays**
(`--ghost-state-layer-*`) mixed onto the current tone, so they work in every
mode without per-tone hover colors. There are no per-component tokens.

### State matrix

Headless `GhostButton` has no `pressed` model. The theme still styles
`aria-pressed` and `aria-grabbed` when a consumer sets them, so later
toggle and drag controls can reuse the same overlay tokens.

| State                  | How it appears         | Overlay                        | Motion                                                                        | Notes                                                                                                                           |
| ---------------------- | ---------------------- | ------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Rest                   | Default                | none                           | —                                                                             | Solid: fill, inner hairline bevel, elevation 1.                                                                                 |
| Hover                  | `:hover`               | `--ghost-state-layer-hover`    | color                                                                         | Not applied while disabled or loading.                                                                                          |
| Focus-visible          | `:focus-visible`       | two-tone ring                  | ring entrance (`--ghost-focus-ring-duration`)                                 | Inner `--ghost-focus-ring-contrast`, outer `--ghost-focus-ring-color`. Instant under reduced motion.                            |
| Hover + focus-visible  | both                   | hover overlay + ring           | ring entrance                                                                 | Overlay and ring compose.                                                                                                       |
| Pressed                | `:active`              | `--ghost-state-layer-press`    | scale `--ghost-motion-press-scale` (0.98), elevation 0, snappy spring release | No scale under reduced motion; color overlay stays.                                                                             |
| Pressed + focus        | both                   | press overlay + ring           | press + ring                                                                  |                                                                                                                                 |
| Loading                | `loading`              | none                           | spinner                                                                       | Fixed width, `aria-busy`, focusable. Focus-visible still draws the ring.                                                        |
| Loading + focus        | both                   | ring                           | spinner + ring                                                                | Activation stays cancelled.                                                                                                     |
| Disabled               | `disabled`             | none                           | none                                                                          | Desaturated `--ghost-action-disabled-*` colors, `cursor: not-allowed`. A ghost button gets no box. Not a low-opacity rest tone. |
| Unavailable, focusable | `aria-disabled="true"` | ring on focus                  | none                                                                          | Same colors and cursor as disabled. Your handler has to ignore the press.                                                       |
| Selected               | `aria-pressed="true"`  | `--ghost-state-layer-selected` | —                                                                             | CSS hook only; not a headless API.                                                                                              |
| Dragged                | `aria-grabbed="true"`  | `--ghost-state-layer-dragged`  | —                                                                             | CSS hook for later drag controls.                                                                                               |

Docs and visual snapshots freeze hover/press/focus with `data-visual-state`.
That attribute is not a component prop.

See the [default theme guide](../themes/default.md) for tokens and overrides.

## Accessibility and environment behavior

Enabled buttons retain native `Enter`, `Space`, pointer, touch, and focus
behavior. Disabled buttons use native disabled semantics; loading buttons remain
focusable while activation is suppressed. The themed wrapper draws the focus
ring and floors heights to 44px on coarse pointers; without it, see
[Advanced: headless composition](#advanced-headless-composition).

SSR markup is deterministic from props and slot content, and setup does not read
browser globals. No listeners, timers, or observers require cleanup.

See the [approved GhostButton specification](/specs/button) for the complete
behavior and compatibility contract.

## Advanced: headless composition {#advanced-headless-composition}

Use this section when your team brings its own design system and wants the
button contract without the default visual treatment. Import from
`@ghostvue/vue`; nothing here is needed for a themed app.

You can also import the stylesheet and wrap unstyled buttons in `.ghost-theme`
when you want a region of headless components to pick up the defaults.

### Basic use

<GhostExample id="button/basic" />

The unstyled component renders the same native `<button>` with no visual
treatment. You own visible focus indication, contrast, and touch target size.
For an icon-only unstyled button, set `data-icon-only` yourself; the themed
`iconOnly` prop sets the same hook.

### Loading {#headless-loading}

<GhostExample id="button/headless-loading" />

The unstyled button draws nothing while it is loading, so the ring here is a
`::before` on `[data-state='loading']`. Press **Save changes** to see it start
and stop. The label stays visible beside the ring, so the button keeps its name
and width. With reduced motion the ring fades instead of spinning, and in forced
colors it uses `ButtonText`.

### Composable

<GhostExample id="button/composable" />

`useGhostButton` applies the same contract to a native host element you
render yourself.

### Component refs

<GhostExample id="button/ref" />

The ref exposes three members, and the themed wrapper exposes the same ones:

- `element`: the native button, or `null` before mount and after unmount.
- `focus(options?)`: focuses the button when it is mounted and enabled.
- `blur()`: removes focus from the button.

Before mount and after unmount, the methods are safe no-ops.

### Styling

The unstyled component renders one native button with class `ghost-button` and
`data-part="root"`. There is no internal wrapper to target.

While pending, the button sets `data-state="loading"`. While disabled and not
loading, it sets `data-state="disabled"`.

```css
.ghost-button[data-state='loading'] {
  cursor: progress;
}
```

[Loading](#headless-loading) uses the same hook to draw a ring.

These hooks are the stable styling API (see the
[styling hook contract](../architecture/styling.md#styling-hooks)), so utility
CSS can target them directly. With Tailwind CSS data variants:

```vue
<template>
  <GhostButton
    :loading="saving"
    class="rounded-md bg-blue-600 px-3 py-2 text-white data-[state=disabled]:opacity-50 data-[state=loading]:cursor-progress"
  >
    Save
  </GhostButton>
</template>
```

The themed wrapper adds a data attribute for each visual prop, such as
`data-variant` and `data-size`. The [themed props](#api) below name each one,
and the generated reference lists their values.

<!-- @generated docs-api:styling/ghost-button begin -->

<!-- Source: styling in packages/vue/manifests/ghost-button.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component     | Hook                            | Description                                                                                                      |
| ------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `GhostButton` | `data-part="root"`              | The native button element.                                                                                       |
| `GhostButton` | `data-part="icon"`              | Optional decorative icon content inside the default slot.                                                        |
| `GhostButton` | `data-part="loading-indicator"` | Optional decorative pending indicator inside the default slot. Replaces the themed default spinner when present. |
| `GhostButton` | `data-state="loading"`          | Pending action. Used when native disabled is the wrong focus model. Wins over disabled when both props are true. |
| `GhostButton` | `data-state="disabled"`         | Unavailable action. Prefer the native disabled attribute when both apply. Omitted while loading.                 |

<!-- @generated docs-api:styling/ghost-button end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-button begin -->

<!-- Source: packages/vue/manifests/ghost-button.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                                | Default    | Description                                                                                                                                                                       |
| ---------- | --------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `disabled` | `boolean`                                           | `false`    | Applies native disabled semantics, prevents activation, and removes the button from sequential focus order.                                                                       |
| `loading`  | `boolean`                                           | `false`    | Consumer-owned pending state. Prevents activation while remaining focusable, sets aria-disabled and aria-busy, and preserves slot content so the accessible name does not change. |
| `type`     | `GhostButtonType` `'button' \| 'reset' \| 'submit'` | `"button"` | Native button behavior. Defaults to button so a control inside a form does not submit unless the consumer opts in.                                                                |

| Slot      | Slot props | Description                                                                                                                       |
| --------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `default` | —          | Button label and optional decorative content such as an icon. Icon-only use requires aria-label, aria-labelledby, or hidden text. |

<!-- @generated docs-api:vue/ghost-button end -->

<!-- @generated docs-api:themes/ghost-button begin -->

<!-- Source: packages/themes/manifests/ghost-button.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostButton` API, which it forwards:

| Prop          | Type                                        | Default    | Description                                                                                                                               |
| ------------- | ------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`     | `'solid' \| 'soft' \| 'outline' \| 'ghost'` | `"solid"`  | Visual treatment. The default omits data-variant so CSS can treat a missing hook as solid.                                                |
| `tone`        | `'accent' \| 'neutral' \| 'danger'`         | `"accent"` | Semantic color intent, independent of variant. The default omits data-tone.                                                               |
| `size`        | `'sm' \| 'md' \| 'lg'`                      | `"md"`     | Control size. The default omits data-size so CSS can treat a missing hook as md.                                                          |
| `block`       | `boolean`                                   | `false`    | Stretch to the available inline size via data-block.                                                                                      |
| `iconOnly`    | `boolean`                                   | `false`    | Square icon-button treatment via data-icon-only. Still requires an accessible name.                                                       |
| `interactive` | `'spotlight'`                               | —          | Opt-in pointer spotlight. Off by default. Sets data-interactive and tracks on data-interactive-state so loading/disabled keep data-state. |

<!-- @generated docs-api:themes/ghost-button end -->

All native button attributes and event listeners fall through to the root
button. The default slot is the only content slot. The component does not
generate an `id`; pass one as a native attribute when you need it. There is no
toggle/`pressed` model.
