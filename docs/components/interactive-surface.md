# GhostInteractiveSurface

Pointer spotlight for surfaces that should notice the cursor. Import the
themed `GhostInteractiveSurface` from `@ghostvue/themes`. The spotlight is the only
built-in effect. For others, use the pointer variables in
[your own CSS](#tilt). See [ADR 0009](../adr/0009-ambient-interactivity.md). To track the pointer on
markup you style yourself, see
[Advanced: headless composition](#advanced-headless-composition).

## Feature tiles

<GhostExample id="interactive-surface/feature-tiles" />

Two themed `GhostInteractiveSurface` tiles from `@ghostvue/themes` sit in a
`@container ghost-demo` grid that becomes two columns when the preview is wide
enough. Move the pointer across a tile and a soft glow follows it.

The glow is decoration, so the surface itself never takes focus or handles
clicks. Each tile's action is a themed `GhostLink` inside it: Tab reaches the
link, its focus ring shows, and Enter follows it to the matching section of
this guide. Put buttons or links inside a surface rather than making the
surface clickable.

## Spotlight a single card {#basic-use}

<GhostExample id="interactive-surface/basic" />

Wrap any content block in `GhostInteractiveSurface`. Pass `as` (`div`,
`article`, `section`, or `aside`) for the element that is valid in the parent
context. Pass `:effects="[]"` to turn the glow off for one instance without
removing the wrapper. Copy stays readable when the glow is off.

## Themed GhostButton opt-in

Themed `GhostButton` stays inert unless you pass `interactive="spotlight"`.

<GhostExample id="interactive-surface/button" />

That sets `data-interactive="spotlight"` and tracks on
`data-interactive-state` so loading and disabled keep `data-state`.

## Glow color {#glow-color}

The glow has the theme's primary action color. A solid `GhostButton` has a glow
of its own for each tone, `--ghost-action-primary-spotlight`,
`--ghost-action-neutral-spotlight` and `--ghost-action-danger-spotlight`, chosen
to stand out from the fill and to keep the label at 4.5:1 or more. If you change
a button's fill in CSS, check the label under the glow.

To use one color everywhere, set `--ghost-interactive-spotlight-color` on the
page or on any element. It is used unchanged, also on solid buttons, so check
the contrast of the text over it. GhostVue's stylesheets do not declare this
variable. If your own CSS reads it, give it a fallback:

```css
.my-glow {
  background: var(
    --ghost-interactive-spotlight-color,
    var(--ghost-action-primary-bg)
  );
}
```

## Tilt and border glow {#tilt}

<GhostExample id="interactive-surface/tilt" />

The surface writes where the pointer is, and your CSS can use it. This card tilts
an element inside it and draws a glow along its edge with
`--ghost-pointer-nx`, `--ghost-pointer-ny`, `--ghost-pointer-x` and
`--ghost-pointer-y`.

- Select on `tracking`. `GhostCard` and `GhostButton` set `data-interactive-state`,
  and `GhostInteractiveSurface` sets `data-state`. Neither is ever `tracking` under
  reduced motion or with a coarse pointer, so you need no media query.
- Tilt an element inside the surface, not the surface. The pointer is measured
  against the surface, and a control that moves is harder to press.
- To have your effect without the spotlight, set
  `--ghost-interactive-spotlight-color: transparent`.

## Theme knob

`defineTheme({ interactivity: 'none' | 'subtle' | 'expressive' })` maps onto
`interactive.spotlight.size` and `interactive.spotlight.opacity`. The
authored default is **subtle** (`10rem` / `0.28`). **none** zeros the glow.
**expressive** enlarges it (`20rem` / `0.75`). Flagships: calm and mono use
subtle (mono’s chroma-0 primary is the hairline color); vibrant uses
expressive. `defineTheme` also picks the solid button glows for its palette.

## Accessibility and environment behavior

Spotlight is decoration. Reduced motion and coarse pointers are fully off.
SSR markup is `data-state="off"`; capable surfaces become `idle` after
mount. Setup does not read browser globals.

See the [approved specification](/specs/interactive-surface).

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, `GhostInteractiveSurface` from
`@ghostvue/vue` tracks the pointer with no surface styling, and
`useGhostInteractiveSurface` adds the same tracking to an element you render.

### Composable {#composable}

<GhostExample id="interactive-surface/composable" />

`useGhostInteractiveSurface(target, options?)` also accepts `stateAttribute`
(`'data-state'` or `'data-interactive-state'`) for hosts that already own
`data-state`. It writes `--ghost-pointer-x` / `--ghost-pointer-y` (px) and
unitless `--ghost-pointer-nx` / `--ghost-pointer-ny` on the host. Render the
`data-part="glow"` element yourself, as a direct child of the host.

### Styling

Recipes key off `data-interactive~='spotlight'` and `data-part="glow"`.
Peak opacity is
`calc(var(--ghost-interactive-spotlight-opacity) * var(--ghost-motion-intensity, 1))`.
When the pointer leaves, the glow fades where it was, over
`--ghost-interactive-leave-spring-duration`. Forced colors and
`prefers-reduced-motion: reduce` drop the glow. Coarse pointers never
track.

`data-part="glow"` covers the host and clips. The glow itself is its
`::before`, a disc that moves with the pointer, so restyle the gradient there.

One active tracking surface is the expected case. The library does not
enforce a singleton. A surface listens to page scrolling and resizing only while
the pointer is over it, so many idle surfaces on a page add no such listeners.

<!-- @generated docs-api:styling/ghost-interactive-surface begin -->

<!-- Source: styling in packages/vue/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                 | Hook                    | Description                                                                                                                                          |
| ------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostInteractiveSurface` | `data-part="root"`      | The element selected by as. Receives data-interactive, data-state, and --ghost-pointer-* variables.                                                  |
| `GhostInteractiveSurface` | `data-part="glow"`      | Decorative spotlight overlay. aria-hidden. Not a public slot.                                                                                        |
| `GhostInteractiveSurface` | `data-state="off"`      | Reduced motion, coarse pointer, empty effects, or unmounted. No listeners.                                                                           |
| `GhostInteractiveSurface` | `data-state="idle"`     | Capable of tracking. At rest; glow opacity is 0.                                                                                                     |
| `GhostInteractiveSurface` | `data-state="tracking"` | Pointer is over the host. Glow follows --ghost-pointer-x/y.                                                                                          |
| `GhostInteractiveSurface` | `--ghost-pointer-x`     | Pointer x in CSS pixels from the left edge, written imperatively on the host. Starts at the center and keeps its last value when the pointer leaves. |
| `GhostInteractiveSurface` | `--ghost-pointer-y`     | Pointer y in CSS pixels from the top edge, written imperatively on the host. Starts at the center and keeps its last value when the pointer leaves.  |
| `GhostInteractiveSurface` | `--ghost-pointer-nx`    | Unitless pointer x from -0.5 to 0.5. Returns to 0 when the pointer leaves.                                                                           |
| `GhostInteractiveSurface` | `--ghost-pointer-ny`    | Unitless pointer y from -0.5 to 0.5. Returns to 0 when the pointer leaves.                                                                           |

<!-- @generated docs-api:styling/ghost-interactive-surface end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-interactive-surface begin -->

<!-- Source: packages/vue/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop      | Type                        | Default             | Description                                                                                           |
| --------- | --------------------------- | ------------------- | ----------------------------------------------------------------------------------------------------- |
| `as`      | `InteractiveSurfaceElement` | `"div"`             | Rendered root element. Choose the tag that is valid in the parent context.                            |
| `effects` | `'spotlight'[]`             | `"[\"spotlight\"]"` | Recipes advertised on data-interactive. v1 supports spotlight only. An empty list is an explicit off. |

| Slot      | Slot props | Description                                                                  |
| --------- | ---------- | ---------------------------------------------------------------------------- |
| `default` | —          | Surface content. The glow layer is rendered by the component, not this slot. |

<!-- @generated docs-api:vue/ghost-interactive-surface end -->

<!-- @generated docs-api:themes/ghost-interactive-surface begin -->

<!-- Source: packages/themes/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostInteractiveSurface` API, which it forwards.

<!-- @generated docs-api:themes/ghost-interactive-surface end -->

`InteractiveEffect` is `'spotlight'`. Native attributes fall through to the
root. The default slot is the content. A template ref exposes `element`.
