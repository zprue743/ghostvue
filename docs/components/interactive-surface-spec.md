---
schemaVersion: 1.0.0
component: GhostInteractiveSurface
components:
  - GhostInteractiveSurface
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'ADR 0009 and PR #1210 cover Spotlight through 0.9.0. The maintainer approved the GhostInteractiveSurface variants implementation plan for 0.10.0 on 2026-12-27, including six built-ins, one showcase at a time and optional artwork slots. The amendment for text over the glow was accepted on 2026-12-29 under the zprue743 instruction to go ahead with 0.10.0 work without waiting for approvals, as written in PR #1392: https://github.com/zprue743/ghostvue/pull/1392. Design approval only. On 2026-12-30 zprue743 approved the artwork without a pointer amendment, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-interactive-surface.manifest.json
  - packages/themes/manifests/ghost-interactive-surface.manifest.json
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
unresolvedQuestions: []
---

# GhostInteractiveSurface specification

**Status:** Approved for 0.10.0 and implemented in
[PR #1317](https://github.com/zprue743/ghostvue/pull/1317),
[PR #1318](https://github.com/zprue743/ghostvue/pull/1318) and
[PR #1361](https://github.com/zprue743/ghostvue/pull/1361). The [0.9.0 review](#interactive-surface-0-9-0-review)
remains the basis for keeping action targets stationary.

> **Amendment (accepted 2026-12-29 for `0.10.0`, implemented):** subtle text on a
> Spotlight surface takes the muted color, so it stays readable over the glow. See
> [Text over the glow](#text-over-glow-amendment).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** an opt-in prop that shows artwork without a pointer. See
> [Artwork without a pointer](#artwork-at-rest-amendment).

## Purpose and user problems

`GhostInteractiveSurface` makes a host notice the pointer. A glow follows the
cursor so a card or opted-in control feels alive. The effect is decoration.
Focus, selection, and status stay on the host's existing semantics.

## Non-goals

- Moving the pointer target or applying movement to buttons and links.
- Canvas, WebGL, or particle fields. Playground-only; a future particle
  background would be a separate opt-in package.
- A JS spring integrator. Leave uses the existing CSS `linear()` spring.
- A singleton that forbids more than one tracking surface. One active
  surface is a documented budget, not an invariant.
- Changing themed `GhostButton` by default. Spotlight is opt-in.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostInteractiveSurface` / `useGhostInteractiveSurface`:

| Prop / option    | Type                                         | Default         | Contract                                                                                                        |
| ---------------- | -------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------- |
| `as`             | `'div' \| 'article' \| 'section' \| 'aside'` | `'div'`         | Root tag on the unstyled SFC. Not an option on the composable.                                                  |
| `effects`        | `InteractiveEffect[]`                        | `['spotlight']` | Recipes on `data-interactive`. Combine accents with up to one showcase. An empty list is an explicit off.       |
| `rest`           | `InteractiveSurfaceRest`                     | `'hidden'`      | `'visible'` shows the artwork [without a pointer](#artwork-at-rest-amendment). Not an option on the composable. |
| `stateAttribute` | `'data-state' \| 'data-interactive-state'`   | `'data-state'`  | Composable-only. Hosts that already own `data-state` (themed GhostButton) use `data-interactive-state`.         |

```ts
export type InteractiveEffect =
  | 'spotlight'
  | 'edge-light'
  | 'magnetic'
  | 'tilt'
  | 'holographic'
  | 'x-ray'
  | 'deep-space'
export type InteractiveSurfaceState = 'off' | 'idle' | 'tracking'
export type InteractiveSurfaceRest = 'hidden' | 'visible'
```

The first showcase wins. Ignore repeated names and warn in development
once per distinct conflict until the conflict changes or clears. Preserve every distinct accent and leave
the caller's list unchanged. Switching enabled effects preserves the pointer
sample, content identity and focus.

- Spotlight follows the pointer. Edge Light illuminates only the rim.
- Tilt rotates and Magnetic translates the decorative face. They share a
  stationary host and settle with the theme spring. Content and controls
  stay outside the moving face.
- Holographic sweeps spectral bands across the artwork. X-Ray reveals a
  blueprint inside a lens. Deep Space shifts two layers of stars at different
  speeds, with more travel on the near layer.

Named ESM exports: `GhostInteractiveSurface`, `useGhostInteractiveSurface`, and
the types above. Native attributes fall through to the root. There is no
`pt` object.

Themed `@ghostvue/themes` `GhostInteractiveSurface` wraps the unstyled
component in `.ghost-themed-scope` and re-exports `as`, `effects` and `rest`. Visual
values come from `interactive.*` tokens and scoped recipes.

Spotlight uses `--ghost-interactive-spotlight-opacity` directly. The other
effects multiply it by four and clamp to 0–1. Both then scale by
`--ghost-motion-intensity`. Zero opacity or `interactivity: 'none'` hides
all effects, including artwork slots. Omitting Spotlight leaves the other
effects enabled.

Spotlight is in `base.css`, because `GhostButton` and `GhostCard` use it. The
other effects are in `recipes/interactive-surface.css`, which `default.css`
includes and an app that lists its recipes imports.

Themed `GhostButton` gains `interactive?: 'spotlight'`. Omitting it leaves
markup identical to today. The glow color of a solid button, and an app's own
color, follow the [ADR 0009
amendment](../adr/0009-ambient-interactivity.md#solid-button-glow).

### v-model contracts

None. Tracking is derived from the pointer, reduced motion, and pointer
accuracy.

### Events, callbacks, slots, and exposed methods

The default slot is the content. The unstyled SFC always renders an
`aria-hidden` `data-part="glow"` sibling; that layer is not a public slot.
Optional decorative slots replace the X-Ray grid (`reveal`) or independent
Deep Space layers (`background`, `foreground`). Render only the active
showcase's artwork. Mark wrappers inert and hidden from assistive technology.
No component events. A template ref exposes `element: HTMLElement | null`.

`useGhostInteractiveSurface` returns `rootProps` for `data-part`,
`data-interactive`, and the chosen state attribute. CSS variables
`--ghost-pointer-x`, `--ghost-pointer-y`, `--ghost-pointer-nx`, and `--ghost-pointer-ny`
are written on the host imperatively so pointer motion does not invalidate
Vue subtrees.

## State model

`off` → no listeners, no glow. `idle` → capable, at rest. `tracking` →
pointer is over the host.

Reduced motion and coarse pointers force `off`. Hidden tabs and
off-screen hosts cancel the frame loop and return to `idle` if they were
tracking. Empty `effects` is `off`.

### Loading, empty, disabled, read-only, and error states

None of these belong to the surface. On a themed `GhostButton`, loading and
disabled stay on `data-state`; spotlight uses `data-interactive-state`.

## Accessibility contract

Decoration is never the sole carrier of information. The glow is
`aria-hidden`. `prefers-reduced-motion: reduce` turns the effect fully
off, not a fade. Coarse pointers are fully off — no static centered glow.
Forced colors drop all decoration. Keyboard focus is unchanged. With
[`rest="visible"`](#artwork-at-rest-amendment), "off" is about the movement and
the light: the artwork stays, without moving.

## Rendering and customization

Stable hooks: `data-part="root"`, `data-part="glow"`, `data-interactive`,
`data-state` or `data-interactive-state`, and the `--ghost-pointer-*` /
`--ghost-interactive-spotlight-*` variables. Recipes live in `recipes.css`.

## Environment behavior

### SSR and hydration

Setup does not read `window` / `document` / `matchMedia`. SSR markup is
`data-state="off"`. After mount, a capable surface becomes `idle`.

### Mobile and touch

`pointer: coarse` disables tracking so scrolling does not fight a glow.

## Performance

rAF-batched pointer writes, cached rects (invalidate on resize/scroll),
`IntersectionObserver` plus `visibilitychange` pause. One tracking surface
is the expected case.

## Composition

`useGhostInteractiveSurface` owns sampling and attributes. Unstyled
`GhostInteractiveSurface` spreads those onto `as`. The themed wrapper scopes
CSS. Themed `GhostButton` opts in with `interactive="spotlight"`.

## Test plan

- Vue tests: all 63 active combinations, conflicts, reactive changes, slot identity, state transitions, reduced motion, coarse pointer, empty
  effects, cleanup, SSR, button opt-in vs default.
- Browser tests: pointer CSS variables, reduced-motion off, opted-in
  snapshot. Check focus, rapid re-entry, nested surfaces and custom art.
- `defineTheme` tests for `interactivity: 'none' | 'subtle' | 'expressive'`.

## Documentation plan

API reference with a live demo, themed button opt-in, token knob, and a
link to ADR 0009. Playground exercises the published API.

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.
Existing themed `GhostButton` snapshots stay unchanged when the prop is
omitted.

## Tilt, magnetic pull and border glow {#interactive-surface-0-9-0-review}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210): add no effect and document what the public variables already allow.

| Request       | Answer                                                                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Magnetic pull | Not added. It moves a control while someone aims at it, so the place they press is no longer where it was drawn. That is a cost for people with a tremor, for decoration.                               |
| Tilt          | Not added. It needs an inner element that the button and the card do not have, because a tilted host would change the box that the pointer is measured against. The app can tilt its own inner element. |
| Border glow   | Not added. It is a few lines of CSS on `--ghost-pointer-x` and `--ghost-pointer-y`, and each brand wants another one.                                                                                   |

[ADR 0009](../adr/0009-ambient-interactivity.md) named tilt and magnetic pull as
follow-ups. This closes that for `0.9.0` without ruling them out later. Spotlight remained the only value of `effects` in 0.9.0.

The documentation gains one example, a
`<GhostCard class="plan" interactive="spotlight">` with a border glow and a slight tilt
of an inner element, in the app's own CSS:

```css
.plan[data-interactive-state='tracking'] .plan-face {
  transform: perspective(60rem) rotateY(calc(var(--ghost-pointer-nx) * 4deg))
    rotateX(calc(var(--ghost-pointer-ny) * -4deg));
}
```

`GhostCard` and `GhostButton` set `data-interactive-state`; `GhostInteractiveSurface`
sets `data-state`. Neither is ever `tracking` under reduced motion or with a coarse
pointer, so the example needs no media query of its own. An app that wants its own effect
without the glow sets `--ghost-interactive-spotlight-color: transparent`.

| Must hold                                                                                                                                | Would break it                                                                              | Evidence                                                                            |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| The four `--ghost-pointer-*` variables and the state attribute keep their meaning                                                        | A change to how the glow moves drops or renames a variable                                  | Vue test of the four variables on enter and move, and of the state on leave         |
| The example moves with a fine pointer, does not move under reduced motion or with a coarse pointer, and its link stays where it is drawn | The selector names the wrong attribute and nothing ever moves, or the host itself is tilted | Browser test of the example in the three modes, and a click at the edge of the card |

## Text over the glow {#text-over-glow-amendment}

> [!IMPORTANT]
> **Accepted for `0.10.0`, implemented**, as written in
> [PR #1392](https://github.com/zprue743/ghostvue/pull/1392), after an independent agent review whose findings were
> applied. @zprue743 did not review this text; it was accepted under the instruction they gave on 2026-12-28 to go ahead
> with `0.10.0` work without waiting for approvals. Design approval only.

### Problem {#text-over-glow-problem}

Someone moves the pointer over a card with Spotlight to read the small print in it, and the small
print gets harder to read. Default and muted text keep 4.5:1 over the glow. `--ghost-text-subtle`
does not. These are its lowest ratios at the peak of the glow, over the six elevations and
without the motion intensity, which an app can raise to 1:

| Theme                                | Light  | Dark   |
| ------------------------------------ | ------ | ------ |
| default                              | 4.23:1 | 4.61:1 |
| calm                                 | 4.28:1 | 4.67:1 |
| mono                                 | 3.60:1 | 4.58:1 |
| vibrant                              | 3.93:1 | 4.38:1 |
| `expressive` with black as `primary` | 3.02:1 | 4.29:1 |

At their own motion intensity, calm (0.6) and mono (0.45) stay above 5:1 today. The rule covers them
because an app can raise the intensity.

Axe does not report this, because it skips text over a gradient.

### Contract {#text-over-glow-contract}

**On a host with Spotlight, `--ghost-text-subtle` is the theme's `--ghost-text-muted`.** Default,
muted and subtle text then keep at least 4.5:1 over one Spotlight with the theme's own glow color and
opacity, on every elevation, in the shipped themes and in `defineTheme` themes that do not override
`text.muted`, a surface or an elevation.

- **Where.** The host is any element with `spotlight` in `data-interactive`: `GhostInteractiveSurface`,
  `GhostCard`, `GhostButton`, and headless markup that uses the recipe. The value is inherited, so it also
  reaches components inside, such as the outside days of a calendar.
- **When.** In every state, not only while the pointer is over the host. Text that changes color under the
  pointer would flicker and look like a control. The surface therefore looks the same with reduced motion,
  on a touch screen, in server markup, and with a glow that a theme turned off.
- **What wins over it.** A nested theme host starts again with its own colors, and so does a nested
  `data-ghost-mode`. A `--ghost-text-subtle` that the app sets on the host is used as written when its CSS is
  unlayered or in a layer after `ghostvue-theme`; inside the host it is always used. Its contrast is the app's
  responsibility. A value set further out, or `text.subtle` in the `overrides` of `defineTheme`, does not reach
  into the surface; `text.muted` does. An alias declared outside the surface, such as
  `--app-caption: var(--ghost-text-subtle)`, keeps the old color.
- **A host with its own `data-ghost-mode` or `data-ghost-theme`** follows the rule too, in the muted color of
  that mode and theme. This holds with a palette file and with a `defineTheme` sheet, before or after
  `default.css` or `base.css`.
- **Forced colors** do not change: both tokens are `CanvasText` there.

No prop, attribute, token or opacity changes.

### Not covered {#text-over-glow-not-covered}

- **Colored text.** `--ghost-text-primary` and the status text colors fall below 4.5:1 over the glow in most
  themes, down to about 2.4:1 in dark mode. They have no stronger shade to fall back to. The guide tells people
  to use default or muted text on a Spotlight surface, and to put status in a soft (the default) or solid
  `GhostBadge`. The outline and ghost variants have no fill.
- **An app's own colors.** `defineTheme` does not check an overridden `text.muted`, surface or elevation against the glow.
  A muted color that is quieter than the generated one can also make subtle text weaker than today. The same goes for
  a glow color or a higher opacity that the app sets. The app checks the contrast.
- **More than one layer of decoration.** Spotlight together with X-Ray or Deep Space, and a Spotlight surface without a
  fill inside another one, can take muted text to about 4:1. Use default text there, or give the inner surface a fill.
- **A nested mode or theme host without a fill.** Its text has its own subtle color again and is still over the outer
  glow. Give it a background.
- **Solid buttons.** Their label has its own color and its own [glow](../adr/0009-ambient-interactivity.md#solid-button-glow).
  Muted and subtle text do not belong on that fill, with or without Spotlight.
- **The other effects without Spotlight.** They do not change the token. Subtle text is not guaranteed over them, and over
  Deep Space it falls to about 3.5:1 in light mode. Use default text there.

### Alternatives considered {#text-over-glow-alternatives}

- **Only advice in the guide.** Built-in parts use the subtle color themselves, such as the outside days of a
  calendar and the separators of a breadcrumb, and an app cannot choose another one there.
- **A weaker glow.** Subtle text needs a peak of at most 0.175 in light mode to hold in every palette tried, and
  about 0.29 in dark mode. Today's peaks are 0.28 and 0.32. The glow would nearly vanish in light mode, also for
  surfaces without subtle text, and the other effects, which take their strength from the same
  number, would fade with it.
- **A darker `text.subtle` in every theme.** It would have to be almost as dark as `text.muted`. That removes the third
  level of text from every page for the sake of an effect that is off by default.
- **The change only while the pointer is over the host.** Rejected above, under _When_.

### Evidence {#text-over-glow-evidence}

| Must hold                                                                                                    | Would break it                                                      | Evidence                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Subtle text has 4.5:1 at the peak of the glow, in light and dark                                             | The token keeps its own color, or a theme's muted text gets lighter | Browser test that reads the painted pixels, for the four themes and an expressive black one on elevations 1 and 5, and for a vibrant card. The unit test of muted text covers all elevations and more brand colors |
| A surface without Spotlight, text outside the surface, and a nested theme host keep the theme's subtle color | The rule is too wide                                                | Browser test of the computed colors                                                                                                                                                                                |
| A host with its own `data-ghost-mode` or `data-ghost-theme` gets that muted color, in any load order         | The palette declares its tokens again on the host and wins          | Browser test of the published files: a palette file and a `defineTheme` sheet, each before and after `default.css` and `base.css`                                                                                  |
| A color that the app sets on the host is used unchanged                                                      | The rule is stronger than the app's CSS                             | Browser test with a class of the app                                                                                                                                                                               |

### Compatibility {#text-over-glow-compatibility}

Patch for `@ghostvue/themes`. Subtle text on a Spotlight surface looks stronger, also at rest: clearly in light
mode, hardly in dark mode. To keep the old color, an app sets `--ghost-text-subtle` on the surface and checks its
contrast. The unsorted mark of a themed data table inside such a surface no longer gets stronger on hover, because it starts
with the muted color; the background and the focus ring of its button stay. `base.css` grows by about 30 bytes with gzip, within its limit.

## Artwork without a pointer (approved) {#artwork-at-rest-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437) and implemented in
> [PR #PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).

**User task.** Someone opens a card with a drawn scene on a phone and sees the scene.

**Problem.** Since 0.10.0 an app can draw its own scene in `background` and `foreground`. The
layers are hidden until a pointer arrives, and removed on touch screens and with reduced
motion. That rule was written for the glow, which is only an answer to the pointer. For a scene it
means an empty card. Our own collection example paints the scene a second time as a CSS background.

### Contract {#artwork-at-rest-contract}

| Prop   | Type                    | Default    | Contract                                               |
| ------ | ----------------------- | ---------- | ------------------------------------------------------ |
| `rest` | `'hidden' \| 'visible'` | `'hidden'` | Whether the artwork shows while no pointer is over it. |

The headless component writes `data-rest="visible"` on the root. The default writes
nothing, so existing markup stays the same. The themed component passes the prop on. The type is
exported as `InteractiveSurfaceRest`. `GhostCard` and `GhostButton` do not get it, because they
offer only Spotlight.

With `rest="visible"`:

- **What shows.** The `face`, which holds the Deep Space layers, the holographic bands and the
  plate of Tilt, Magnetic and X-Ray. It has the same strength as under a pointer, so the scene does not get brighter when one
  arrives.
- **What stays closed.** Spotlight, Edge Light and the lens of X-Ray, with its `reveal` slot. They
  mark where the pointer is, and there is none.
- **At rest** the layers are centered and still. When a pointer arrives they follow it as today,
  and settle back when it leaves.
- **Where tracking is off,** on a touch screen, with reduced motion or before the page's
  script has run, the layers show and nothing moves, also not by a transition. The state stays `off`.
- **Still hidden** in forced colors, with `interactivity: 'none'`, with zero opacity, and with an empty `effects`.

**Accessibility.** The layers stay `aria-hidden` and inert. Text over them is now read over the
artwork all the time, so the app checks its contrast. The guide says so, and the examples keep 4.5:1.
The guide also gets the order of the layers: host background, artwork, light, content.

### Evidence {#artwork-at-rest-evidence}

| Must hold                                                                              | Would break it                                          | Evidence                                                       |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------- |
| A scene in the slots is painted at rest, with a coarse pointer and with reduced motion | One of the three media rules still hides the layer      | Browser test in the three modes, with pictures                 |
| Nothing moves with a coarse pointer or with reduced motion                             | A transition runs when the page loads                   | Browser test of the computed transform and transition          |
| The lens stays closed at rest                                                          | `reveal` shows at the corner where the pointer was last | Browser test after a pointer has left                          |
| Forced colors and a theme without interactivity hide everything                        | Artwork under system colors                             | Browser test                                                   |
| The server's markup shows the scene                                                    | It appears only after hydration                         | SSR test of `data-rest`, and a browser test without JavaScript |
| Without the prop, markup and look are as before                                        | A new attribute in every snapshot                       | Existing snapshots and pictures                                |

These tests are in `tests/e2e/interactive-surface-rest.spec.ts`, `GhostInteractiveSurface.test.ts` and
`ghost-interactive-surface-themed.test.ts`. The browser tests also measure the contrast of the text in the
collection example against every pixel behind it: at least 4.5:1. When reduced motion is turned on under the
pointer, the artwork stops at once, and the Spotlight glow fades out as it does without the prop. Not tried
on a real phone.

### Compatibility {#artwork-at-rest-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`: one optional prop, one type and one
attribute. The sentences "Coarse pointers are fully off" and "turns the effect fully off" in the
[accessibility contract](#accessibility-contract) then apply to the movement and the light, and to the
artwork only without `rest="visible"`.

### Decisions for review {#artwork-at-rest-decisions}

1. **An option, off by default.** Alternative: show filled slots at rest for everyone. It is simpler,
   but it changes how existing apps look.
2. **One value for the whole surface.** Alternative: a setting for each layer. No one asked for it, and
   an app can hide a layer by leaving its slot out.
