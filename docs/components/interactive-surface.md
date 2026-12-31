# GhostInteractiveSurface

Import `GhostInteractiveSurface` from `@ghostvue/themes` for pointer effects with
built-in artwork. Leave out `effects` for Spotlight or pass `:effects="[]"` to
disable tracking. For your own styles, see [headless composition](#advanced-headless-composition).

## Feature tiles

<GhostExample id="interactive-surface/feature-tiles" />

Two themed `GhostInteractiveSurface` tiles from `@ghostvue/themes` sit in a
grid with a container query that becomes two columns when the preview is wide
enough. Move the pointer across a tile and a soft glow follows it.

The glow is decoration, so the surface itself never takes focus or handles
clicks. Each tile's action is a themed `GhostLink` inside it: Tab reaches the
link, its focus ring shows, and Enter follows it to the matching section of
this guide. Put buttons or links inside a surface rather than making the
surface clickable.

## Combining effects

<GhostExample id="interactive-surface/collection" />

Use `:effects="['holographic', 'tilt', 'edge-light']"` to sweep a foil highlight
across a tilting face and light the rim. An explicit list replaces Spotlight.
Include `spotlight` in the list if you also want the glow.

- Mix any of `spotlight`, `edge-light`, `tilt` and `magnetic`. Tilt rotates the
  artwork and Magnetic pulls it toward the pointer. The host and actions stay put.
- Add one showcase. `holographic` shifts bands of color, `x-ray` reveals a
  blueprint through a lens, and `deep-space` moves near stars farther than distant ones.
  The first showcase wins. Conflicts warn in development. Repeated names have no effect.
- Supply `#reveal` for the hidden illustration or replace either star layer with
  `#background` or `#foreground`. Omit a slot to use its themed artwork.
  Keep important text and controls in the default slot. Artwork is decorative,
  hidden from assistive technology and inert. Use images with empty alt text.

Tune the lens with `--ghost-interactive-lens-size`, the pull with
`--ghost-interactive-magnetic-distance` and the tilt with
`--ghost-interactive-tilt-max` (a number in degrees). The host keeps its
dimensions as the decorative face springs back. The foreground moves over
the background, behind your content.

If you [import recipes one by one](../themes/default.md#recipe-imports), add
`@ghostvue/themes/recipes/interactive-surface.css` for every effect except
Spotlight, which is in `base.css`. The default stylesheet has all of them.

Gravity Well and Digital Decay are playground experiments. They are absent
from the published effect list and require no rendering library in your app.

## Artwork without a pointer {#artwork-at-rest}

Artwork waits for the pointer, so a scene of your own is missing on a phone, with
reduced motion and until the pointer arrives. Set `rest="visible"` when the scene
is the picture of the card, as the Atlas card [above](#combining-effects) does:

```vue
<GhostInteractiveSurface :effects="['deep-space']" rest="visible">
  <template #background><div class="planet" /></template>
  <h3>Kepler</h3>
</GhostInteractiveSurface>
```

```css
/* A layer is as large as the surface. Let your drawing fill it. */
.planet {
  position: absolute;
  inset: 0;
  background: url('/planet.webp') center / cover;
}
```

- **What shows** is the face: the Deep Space layers, the holographic bands and the
  plate of Tilt, Magnetic and X-Ray, as strong as under a pointer. Spotlight, Edge
  Light and the X-Ray lens with its `#reveal` artwork still wait for one.
- **It stays still.** The layers follow a pointer and settle back when it leaves. On a
  touch screen, with reduced motion and before the page's script has run, nothing moves.
  An animation inside your own artwork is yours to stop.
- **It is still hidden** in forced colors, with `interactivity: 'none'`, with an opacity
  or `--ghost-motion-intensity` of 0, and with an empty `effects`. Keep a background
  color on the surface that your text is readable on.
- **Check the contrast of your text.** People now read it over the artwork all the time.
  Keep it at 4.5:1 or more, also where a drawing has bright spots such as stars.

The layers are painted in this order, from back to front:

1. The background of the surface
2. The artwork, with the X-Ray lens over it (`z-index: -2`)
3. The light of Edge Light and Spotlight (`z-index: -1`)
4. Your content in the default slot

To put something of your own behind the artwork, paint it as the background of the
surface, or put a positioned element with `z-index: -3` in the default slot.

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

## Text over the glow {#text-over-glow}

Default, muted and subtle text keep at least 4.5:1 over the theme's own glow. For
that, `--ghost-text-subtle` has the muted color on a surface or card with
Spotlight, at rest too, so text does not change color under the pointer.

- **Brand and status colors** are too weak over the glow. Write that text in the
  default or muted color, and show a status in a soft or solid
  [badge](./badge.md).
- **On a solid button**, use only the label's own color. Default, muted and subtle
  text do not belong on its fill.
- **To keep the theme's own subtle color**, set `--ghost-text-subtle: inherit` on the
  surface, or set a color of your own there, and check the contrast. A value set further
  out does not reach into the surface. A variable of your own that you declare outside it
  from `--ghost-text-subtle` keeps the old color.
- **Check the contrast yourself** after you override `text.muted` or a surface in
  [`defineTheme`](../themes/define-theme.md#override-tokens), or change the glow's
  color or opacity.
- **Use default text** over Deep Space or X-Ray, and on a Spotlight surface without
  a background inside another one.
- **Give a nested theme or color mode a background.** Its subtle text has its own
  color again.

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
default is **subtle** (`10rem` / `0.28`). **expressive** enlarges the glow
(`20rem` / `0.32`). Calm and mono use subtle. Vibrant uses expressive.
Default, muted and subtle text keep at least 4.5:1 over either glow, on every
elevation. If you raise the opacity yourself, check that contrast. See
[text over the glow](#text-over-glow).
`defineTheme` also picks the solid button glows for its palette.

**none** sets `--ghost-interactive-spotlight-opacity` to zero, hiding every
effect, including custom artwork. The other effects use four times this
opacity, clamped to 0–1, then scaled by `--ghost-motion-intensity`.
To hide only the glow, omit `spotlight` from `effects`.

## A surface inside another surface {#nesting}

Each surface tracks the pointer on its own. While the pointer is over the
inner surface, both are `tracking`: each writes the pointer position in its
own coordinates and draws its own effects. Moving back onto the outer surface
settles only the inner one, and leaving the outer surface settles both.
Controls inside the inner surface work as usual.

Two tracking surfaces do twice the work per move, so let one of them react
when you nest: pass `:effects="[]"` to the surface that should stay still.

## Accessibility and environment behavior

All effects are decorative. Forced colors hide them. Reduced motion and coarse pointers
turn them off. Only artwork with [`rest="visible"`](#artwork-at-rest) stays, without
moving.
SSR markup is `data-state="off"`; capable surfaces become `idle` after
mount. Setup does not read browser globals.

To check the fallbacks in Chrome or Edge, open the developer tools' Rendering
panel and emulate `prefers-reduced-motion: reduce` or `forced-colors: active`.
For a coarse pointer, turn on device emulation with a touch device. Surfaces
react to reduced motion and to a coarse pointer without a reload.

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
When a scroll or a resize moves the surface under a still pointer, it measures
again and the effects stay under the pointer.

<!-- @generated docs-api:styling/ghost-interactive-surface begin -->

<!-- Source: styling in packages/vue/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                 | Hook                     | Description                                                                                                                                          |
| ------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostInteractiveSurface` | `data-part="root"`       | The element selected by as. Receives data-interactive, data-rest, data-state, and --ghost-pointer-* variables.                                       |
| `GhostInteractiveSurface` | `data-part="glow"`       | Decorative spotlight overlay. aria-hidden. Not a public slot.                                                                                        |
| `GhostInteractiveSurface` | `data-part="face"`       | Decorative layer that moves independently of content. With data-rest="visible" on the root it also shows without a pointer.                          |
| `GhostInteractiveSurface` | `data-part="edge"`       | Light along the rim.                                                                                                                                 |
| `GhostInteractiveSurface` | `data-part="lens"`       | X-Ray reveal layer.                                                                                                                                  |
| `GhostInteractiveSurface` | `data-part="foil"`       | Holographic bands.                                                                                                                                   |
| `GhostInteractiveSurface` | `data-part="background"` | Distant scenery.                                                                                                                                     |
| `GhostInteractiveSurface` | `data-part="foreground"` | Near scenery.                                                                                                                                        |
| `GhostInteractiveSurface` | `data-state="off"`       | Reduced motion, coarse pointer, empty effects, or unmounted. No listeners.                                                                           |
| `GhostInteractiveSurface` | `data-state="idle"`      | Capable of tracking. At rest; glow opacity is 0.                                                                                                     |
| `GhostInteractiveSurface` | `data-state="tracking"`  | Pointer is over the host. Glow follows --ghost-pointer-x/y.                                                                                          |
| `GhostInteractiveSurface` | `--ghost-pointer-x`      | Pointer x in CSS pixels from the left edge, written imperatively on the host. Starts at the center and keeps its last value when the pointer leaves. |
| `GhostInteractiveSurface` | `--ghost-pointer-y`      | Pointer y in CSS pixels from the top edge, written imperatively on the host. Starts at the center and keeps its last value when the pointer leaves.  |
| `GhostInteractiveSurface` | `--ghost-pointer-nx`     | Unitless pointer x from -0.5 to 0.5. Returns to 0 when the pointer leaves.                                                                           |
| `GhostInteractiveSurface` | `--ghost-pointer-ny`     | Unitless pointer y from -0.5 to 0.5. Returns to 0 when the pointer leaves.                                                                           |

<!-- @generated docs-api:styling/ghost-interactive-surface end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-interactive-surface begin -->

<!-- Source: packages/vue/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop      | Type                                                                     | Default             | Description                                                                                                                                                                                         |
| --------- | ------------------------------------------------------------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`      | `InteractiveSurfaceElement` `'article' \| 'aside' \| 'div' \| 'section'` | `"div"`             | Rendered root element. Choose the tag that is valid in the parent context.                                                                                                                          |
| `effects` | `readonly InteractiveEffect[]`                                           | `"[\"spotlight\"]"` | Any of the accents `spotlight`, `edge-light`, `tilt` and `magnetic`, and one showcase of `holographic`, `x-ray` and `deep-space`. Omit for Spotlight or pass [] to disable.                         |
| `rest`    | `InteractiveSurfaceRest` `'hidden' \| 'visible'`                         | `"hidden"`          | Whether the artwork shows while no pointer is over it. `visible` shows it still, also on touch screens and with reduced motion. Spotlight, Edge Light and the X-Ray lens always wait for a pointer. |

| Slot         | Slot props | Description                                                                  |
| ------------ | ---------- | ---------------------------------------------------------------------------- |
| `background` | —          | Distant Deep Space artwork.                                                  |
| `default`    | —          | Surface content. The glow layer is rendered by the component, not this slot. |
| `foreground` | —          | Near Deep Space artwork.                                                     |
| `reveal`     | —          | Decorative artwork under the X-Ray lens.                                     |

<!-- @generated docs-api:vue/ghost-interactive-surface end -->

<!-- @generated docs-api:themes/ghost-interactive-surface begin -->

<!-- Source: packages/themes/manifests/ghost-interactive-surface.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostInteractiveSurface` API, which it forwards.

<!-- @generated docs-api:themes/ghost-interactive-surface end -->

`InteractiveEffect` includes all seven names above. The Card and Button opt-ins remain Spotlight only. Native attributes fall through to the
root. The default slot is the content. A template ref exposes `element`.
