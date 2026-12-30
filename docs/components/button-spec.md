---
schemaVersion: 1.0.0
component: GhostButton
components:
  - GhostButton
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'Approved for issue #1 implementation scope on 2026-08-15. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-button.manifest.json
  - packages/themes/manifests/ghost-button.manifest.json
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

# GhostButton specification

**Status:** Approved for issue #1 implementation scope on 2026-08-15.
Rebased onto ADRs 0002–0005 as `GhostButton` / `useGhostButton`, with a themed
wrapper in `@ghostvue/themes`.

> **Amendment (approved 2026-12-26 for `0.9.0`, implemented):** a loading button hides
> everything but its loading mark. See
> [Loading content and extra slots](#button-0-9-0-amendment).

> **Amendment (decided 2026-12-29 for `0.11.0`, implemented):** a themed button with
> only `aria-disabled="true"` looks disabled. See
> [Disabled look for `aria-disabled`](#button-0-11-0-amendment).

## Purpose and user problems

`GhostButton` provides the foundational action primitive for toolbar, retry,
pagination, and row actions. It keeps native browser behavior while standardizing
safe defaults, pending-action behavior, and the public Vue ref contract.

## Non-goals

- Toggle, menu, link, and composite-widget behavior are separate primitives.
  There is no `pressed` model, so `useControllableState` is not used.
- `GhostButton` does not start, cancel, or announce the result of asynchronous work.
- The unstyled component does not generate ids (`useGhostId` is unused; pass `id`
  as a native attribute) and ships no visual styles. Variants, tones, sizes,
  and target-size enforcement belong to the consuming design system or the
  themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostButton` / `useGhostButton`:

| Prop       | Type                              | Default    | Contract                                                                                                          |
| ---------- | --------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `type`     | `'button' \| 'submit' \| 'reset'` | `'button'` | Native button behavior. Submission and reset require explicit opt-in.                                             |
| `disabled` | `boolean`                         | `false`    | Applies native disabled semantics and prevents activation.                                                        |
| `loading`  | `boolean`                         | `false`    | Prevents activation, adds busy/unavailable semantics and `data-state="loading"`, and preserves content and focus. |

Native button attributes, including form, value, accessible-name, and event
attributes, are included in the public type and fall through to the root
`<button>`. Named ESM exports: `GhostButton`, `useGhostButton`, and the types above.

Themed `@ghostvue/themes` `GhostButton` wraps the unstyled component and adds visual
props. Same behavioral props; these exist only on the themed wrapper:

| Prop          | Type                                        | Default    | Contract                                                                                           |
| ------------- | ------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `variant`     | `'solid' \| 'soft' \| 'outline' \| 'ghost'` | `'solid'`  | Visual treatment.                                                                                  |
| `tone`        | `'accent' \| 'neutral' \| 'danger'`         | `'accent'` | Semantic color intent, independent of `variant`.                                                   |
| `size`        | `'sm' \| 'md' \| 'lg'`                      | `'md'`     | Control size.                                                                                      |
| `block`       | `boolean`                                   | `false`    | Stretch to the available inline size.                                                              |
| `iconOnly`    | `boolean`                                   | `false`    | Square icon-button treatment; still needs a name.                                                  |
| `interactive` | `'spotlight'`                               | omitted    | Opt-in pointer spotlight (`data-interactive`). Off by default. Tracks on `data-interactive-state`. |

The themed wrapper sets matching `data-variant`, `data-tone`, `data-size`,
`data-block`, `data-icon-only`, and optional `data-interactive` attributes on
the inner button. Defaults omit the attribute so CSS can treat a missing hook
as the default. It also wraps the
button in `.ghost-themed-scope` (`display: contents`) so default CSS can style
that instance without forcing every `.ghost-button` on the page.

`tone` stays `accent`, `neutral`, or `danger`; there is no `success`,
`warning`, or `info` tone. A button tone names the intent of the action it
starts (primary, secondary, or destructive), not the state of something. A
"success" button has no clear meaning. The reason is semantic, not a missing
token: `action.success` and `action.warning` already publish hover and active
values. Status tones belong to components that report state:
[`GhostBadge`](/specs/badge#props-and-configuration),
[`GhostInlineAlert`](/specs/inline-alert#status-tone-amendment), and
[`GhostProgress`](/specs/progress#status-tone-amendment).

### v-model contracts

There is no model. Pending and disabled state remain consumer-owned props.

### Events, callbacks, slots, and exposed methods

The default slot supplies button content. No component-specific events are
declared; native listeners such as `@click` attach to the button and receive the
native event. Icon and loading-indicator structure is marked with `data-part`,
not extra Vue slots. Per [ADR 0013](../adr/0013-icon-strategy.md), icon content
is always consumer-supplied: the headless button ships no icon artwork, and the
themed wrapper's only default mark is the CSS loading ring, which consumer
`data-part="loading-indicator"` content replaces.

A component template ref exposes:

- `element: HTMLButtonElement | null`
- `focus(options?: FocusOptions): void`
- `blur(): void`

The methods are no-ops before mount or after unmount. Consumers should not depend
on any markup beyond the root button (the themed wrapper's extra span is not a
public layout surface).

## State model

The component has enabled, disabled, and loading states. `disabled` and `loading`
may change independently. Loading takes no ownership of async work and ends only
when the consumer sets `loading` to `false`.

### Loading, empty, disabled, read-only, and error states

Disabled sets the native `disabled` attribute and cannot activate or receive
focus. Loading instead sets `aria-disabled="true"`; capture-phase click
cancellation prevents consumer listeners and native form submission while the
button remains focusable. This preserves the user's focus position when an
action becomes pending. When disabled and loading overlap, both contracts remain
visible. Loading does not replace slot content, avoiding an accessible-name
change while an action is pending.

An empty default slot is permitted only when another naming mechanism such as
`aria-label` or `aria-labelledby` gives the button an accessible name. There are
no read-only or error states.

### Async behavior

The component only represents consumer-owned pending state. The consumer owns
races, cancellation, stale results, error handling, and any result announcement.

## Consumer data

No consumer data is accepted or mutated.

## Accessibility contract

### Semantics and relationships

The root is always a native `<button>`. Text content normally provides its name.
Icon-only use requires `aria-label`, `aria-labelledby`, or hidden text (for
example `GhostVisuallyHidden`). `iconOnly` / `data-icon-only` only changes
sizing and never supplies a name. Decorative icons must be hidden from assistive
technology with `aria-hidden="true"` (plus `focusable="false"` on inline SVG),
as recorded in [ADR 0013](../adr/0013-icon-strategy.md). `disabled` uses native semantics. Loading exposes
`aria-disabled="true"` and `aria-busy="true"` while retaining the name and
focusability.

In development, the component logs `GHOST161` once per instance when the mounted
button has no name source: text outside `aria-hidden` content, `aria-label`,
`aria-labelledby`, `title`, named content such as an image with `alt`, or a
`<label>`. It is a presence check, so it does not resolve `aria-labelledby`
references or read styles, and it skips a button inside `aria-hidden` content.
The check does not run on the server, in production, or for a host element that
an app renders itself with `useGhostButton`.

### Keyboard interaction

Enabled buttons use native platform behavior: `Space` and `Enter` activate the
button. Disabled and loading buttons cannot be activated. Loading cancellation
handles the native click generated by keyboard, pointer, and programmatic
activation without reimplementing key behavior.

### Focus behavior

Enabled and loading buttons participate in the document's native tab order and
use consumer-supplied (or themed) focus styling. A button that becomes loading
retains focus. Disabled buttons do not receive sequential focus. The exposed
methods delegate to the native element and do not restore or trap focus.

### Assistive technology expectations

Assistive technology encounters an ordinary named button. Loading is conveyed as
busy and unavailable. The component does not use a live region because the
outcome and suitable announcement text belong to the consuming workflow.

## Rendering and customization

The default slot and fallthrough attributes are the customization API for the
unstyled component. It ships no wrapper or visual styles.

Stable styling hooks follow ADR 0004:

- class `ghost-button`
- `data-part="root"` on the button
- `data-state="loading"` while loading; `data-state="disabled"` while disabled
  and not loading. Loading wins when both props are true because native
  `disabled` already covers unavailability.
- `data-part="icon"` and `data-part="loading-indicator"` on consumer slot markup
  that opts into theme sizing

Consumers may also set `data-variant`, `data-tone`, `data-size`, `data-block`,
and `data-icon-only` on the unstyled button when they style it themselves. The
themed wrapper sets those from visual props.

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostButton` on the same page stays unstyled when the stylesheet is
loaded. Token values inherit from the nearest `.ghost-theme` /
`[data-ghost-theme]`; `.ghost-themed-scope` is not a token host. There is no
`pt` passthrough object.

## Environment behavior

### SSR and hydration

Rendering is deterministic from props and slot content. The implementation does
not access browser globals during setup. The exposed element is `null` until
mount, so server output and hydration do not depend on it.

### Mobile and touch

Native pointer and touch activation are preserved. Consumers own visual size
unless they use the themed wrapper, which provides minimum control sizes.
Applications remain responsible for adequate targets in their full interface.

## Performance

Rendering and state derivation are constant-time. The component creates no
global listeners, timers, observers, registries, or cleanup obligations.

## Composition

`useGhostButton` owns type/disabled/loading behavior and `data-part` / `data-state`
bindings. Unstyled `GhostButton` spreads those onto a native `<button>`. Themed
`GhostButton` wraps that component. Behavior stays in `packages/vue` because its
component, slot, attribute-fallthrough, and template ref contracts are
Vue-specific. No framework-neutral core abstraction is needed.

The machine-readable contracts are
`packages/vue/manifests/ghost-button.manifest.json` and
`packages/themes/manifests/ghost-button.manifest.json`.

## Test plan

- Vue tests cover defaults, slots, typed fallthrough attributes/listeners,
  disabled and loading activation, loading focus and semantics, icon-only naming,
  the missing-name warning,
  exposed refs, SSR, and `data-part` / `data-state`.
- Compile-time tests cover native attribute types on `GhostButtonProps` and the
  exposed ref contract.
- Browser tests cover click and keyboard activation, loading focus and geometry,
  disabled behavior, icon hooks, theme contrast, and an axe smoke check.
- No framework-neutral unit tests: the component owns no core logic.

## Documentation plan

Publish an API reference with ordinary, loading, icon-only, ref, accessibility,
keyboard, and SSR guidance, plus the themed wrapper path. Keep equivalent
examples in the playground. Document default theme tokens separately.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The public
contract comprises the behavioral props, `useGhostButton`, single-root attribute
fallthrough, exposed refs, `ghost-button` / `data-part` / `data-state`, and the
themed visual props plus CSS custom properties.

Future changes to event timing, native semantics, loading behavior, exposed refs,
semantic attributes, or styling hooks require compatibility review.

Themed visual states (GHO-67) are CSS-only. Hover, press, selected, and
dragged overlays use semantic `state.layer.*` tokens. `aria-pressed` and
`aria-grabbed` are native fallthrough hooks, not headless props.

## Open architectural questions

None blocking. Token pipeline, ramps, elevation, motion, density, the
GhostButton reference theme, and flagship `defineTheme` generation have landed
(ADR 0007, ADR 0008, GHO-63–GHO-68).

## Loading content and extra slots {#button-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), and implemented. Where the
> text above differs, this section replaces it.

| Request                                 | Answer                                                     | Cost                                   |
| --------------------------------------- | ---------------------------------------------------------- | -------------------------------------- |
| Loading mark drawn over colored content | [Fix](#button-loading-content), theme only                 | Below 0.1 kB of CSS gzipped (estimate) |
| Leading and trailing slots              | [Not needed](#button-not-added), the slot does it          | One more example                       |
| A default spinner that can be replaced  | Ships today, see [Rendering](#rendering-and-customization) | None                                   |

### Fix: loading content {#button-loading-content}

A loading themed button makes its text transparent and draws the ring over it.
Content with its own color stays visible under the ring: the logo of a "Sign in
with …" button, an image, a badge or a keyboard hint.

While `loading` is set, the theme hides every element in the slot, whatever its
color, except `data-part="loading-indicator"`, which stays visible at any depth.
An element that contains the mark is not hidden itself. The other elements inside it
are, so give that element no color of its own. The button keeps its size, and the
hidden content still names it. Nothing changes in `@ghostvue/vue`.

| Must hold                                                             | Would break it                                                                           | Evidence                                                                                           |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Only the loading mark is visible in a loading button                  | A red logo shows through the ring, or a themed badge does because its wrapper has no box | Browser test with an icon that has its own `fill`, an image and a themed `GhostBadge`, per variant |
| A custom mark is visible as a direct child and inside another element | Its parent is hidden, so the button looks empty                                          | The same test with both positions                                                                  |
| Size and accessible name are the same with and without `loading`      | `display: none` or `visibility: hidden` drops the text from the name                     | Bounding box and accessible name before, during and after loading                                  |
| The spotlight layer and the focus ring do not change                  | The glow vanishes while loading                                                          | Existing interactive and focus tests                                                               |

### Not added {#button-not-added}

- **`leading` and `trailing` slots.** The default slot already lays its content
  out in a row with the theme's gap, on both sides of the label. Two slots would
  be a second way to do the same thing.

  ```vue
  <GhostButton>
    <GhostIcon :path="calendar" />
    Choose dates
    <GhostIcon :path="chevronDown" />
  </GhostButton>
  ```

- **A loading slot.** `data-part="loading-indicator"` in the default slot
  replaces the ring.
- **`success` and `warning` tones.** See
  [Themed sizes and tones](../plans/themed-sizes-and-tones.md#tones).

The documentation gains one runnable example with icons on both sides and a
custom loading mark.

## Disabled look for `aria-disabled` {#button-0-11-0-amendment}

> [!IMPORTANT]
> **Decided on 2026-12-29 for `0.11.0`**, with the scope of that release that
> @zprue743 chose, and implemented. Where the text above differs, this section
> replaces it.

An app that keeps an unavailable button focusable sets `aria-disabled="true"`
instead of `disabled`. The theme already dropped the hover and press styles for it,
but kept the colors of an available button, so apps needed a second attribute or
CSS of their own.

The theme now draws `aria-disabled="true"` like `disabled`: colors, border, shadow
and cursor, also in forced colors. This covers `GhostButton` and `GhostLink` with
`appearance="button"`. Other components keep their own rules. Nothing changes in
`@ghostvue/vue`.

The move buttons of `GhostTransfer` are such buttons. Its recipe drops the opacity it
put on them, so they look like every other disabled button.

**The attribute alone does not stop activation.** Clicks, `Enter`, `Space` and form
submission still work, as in plain HTML, and the app has to ignore them. Only
`disabled` and `loading` block activation.

| Must hold                                                            | Would break it                                  | Evidence                                                                                                     |
| -------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| It has the colors of a disabled button in every variant and tone     | A pressed or hovered one keeps a tint           | Browser test against `disabled` in light, dark and forced colors, also with `aria-pressed` and while hovered |
| It keeps its focus ring                                              | The ring takes a disabled color or disappears   | Browser test against the ring of an available button                                                         |
| A loading button looks as before, although it has the same attribute | It turns gray, or gets the `not-allowed` cursor | Browser test against a loading button without the attribute, and with the `data-state` of a menu trigger     |
| `aria-disabled="false"` changes nothing                              | A selector for the bare attribute               | The same browser test                                                                                        |
