---
schemaVersion: 1.0.0
component: GhostCard
components:
  - GhostCard
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-card.manifest.json
  - packages/themes/manifests/ghost-card.manifest.json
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

# GhostCard specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-26 for `0.9.0`, not implemented yet):** the themed card follows the
> theme's elevation and material attributes. See
> [Elevation, material and padding](#card-0-9-0-amendment).

## Purpose and user problems

`GhostCard` is a composable surface container with optional **header**, **content**,
and **footer** parts. Dashboards, settings panels, and catalog grids need a
predictable structure and stable styling hooks without prescribing layout or
chrome. Optional ambient **spotlight** reuses `useGhostInteractiveSurface` (ADR 0009) so a resting card can feel alive while semantics stay on the root element the
consumer chooses.

The consumer owns copy, density, and whether the whole card navigates or only
in-card actions activate. This primitive supplies part wrappers, accessibility
guards for action roots, and token-driven themed defaults.

## Non-goals

- Fixed grid layouts, media-object presets, or built-in cover images.
- Card selection, multi-select, or roving focus across a card list. Selectable
  cards are `GhostRadioCard` and `GhostCheckboxCard` (see the
  [choice cards spec](/specs/choice-card)), which render a `<label>` root rather
  than `GhostCard`.
- Replacing `GhostDialog`, `GhostPopover`, or disclosure primitives.
- A parallel styling-hooks vocabulary. GHO-38 remains undecided; this uses
  `data-part`, `data-ghost-card`, `data-interactive`, and existing classes from
  ADR 0004.
- Ship layout in the unstyled package. Spacing and elevation belong to the themed
  wrapper or consumer CSS.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostCard` / `useGhostCard`:

| Prop      | Type                  | Default     | Contract                                                                                                                                 |
| --------- | --------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `as`      | `GhostCardElement`    | `'article'` | Root element. Native `article` suits self-contained summaries; use `div` inside foreign contexts; `a` / `button` for whole-card actions. |
| `effects` | `InteractiveEffect[]` | `[]`        | Spotlight recipes on `data-interactive`. Empty array keeps the card inert (no glow, no pointer listeners).                               |

```ts
type GhostCardElement = 'div' | 'article' | 'section' | 'aside' | 'a' | 'button'

type InteractiveEffect = 'spotlight' // from ghost-interactive-surface
```

Named ESM exports: `GhostCard`, `useGhostCard`, spotlight types re-exported
from `ghost-interactive-surface`, and the types above.

Native attributes and listeners fall through to the root (`href`, `type`,
`aria-*`, `class`, and so on). Consumer `class` is merged with `ghost-card`.
The component's own root hooks (`data-part`, `data-ghost-card`,
`data-interactive`, `data-interactive-state`) are applied after fallthrough
attributes, so a consumer attribute with one of those names is replaced.

The root always carries `data-interactive` with the space-separated `effects`
list: `data-interactive=""` when `effects` is empty and
`data-interactive="spotlight"` with spotlight. When `effects` includes
`spotlight`, the component composes `useGhostInteractiveSurface` with
`stateAttribute: 'data-interactive-state'` so a future `data-state` on the card
is not overwritten, and a decorative `data-part="glow"` child is rendered.
With an empty `effects` list there is no `data-interactive-state` attribute, no
glow child, and no pointer listeners.

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

| Slot      | Part      | Contract                                                                                          |
| --------- | --------- | ------------------------------------------------------------------------------------------------- |
| `header`  | `header`  | Optional top region. `div` by default; `span` on `a` / `button` roots for valid phrasing content. |
| `default` | `content` | Primary body copy or controls.                                                                    |
| `footer`  | `footer`  | Optional bottom region for secondary actions when the root is **not** an action element.          |

A part wrapper is rendered whenever its slot is passed, whether or not the
slot renders anything. To drop a part, do not pass the slot (for example
`<template v-if="..." #footer>`); a passed slot that renders nothing leaves an
empty wrapper.

When `as` is `button` and `type` is omitted, the root defaults to `type="button"`.

No component-specific events. Exposed API:

- `element: HTMLElement | null` — root after mount.

### Themed `@ghostvue/themes` `GhostCard`

Wraps the unstyled primitive, declares `as` with the same contract, and
forwards it. `effects` is not a themed prop: the wrapper always derives it
from `interactive`, so an `effects` attribute passed to the themed card is
ignored. Adds optional ambient spotlight:

| Prop          | Type                       | Default | Contract                                                        |
| ------------- | -------------------------- | ------- | --------------------------------------------------------------- |
| `interactive` | `'spotlight' \| undefined` | omitted | When `'spotlight'`, forwards `effects: ['spotlight']` and glow. |

Sets `data-themed` on the inner root (same pattern as `GhostEmptyState`).
Elevation and padding use existing `--ghost-elevation-*` and spacing tokens only.

## State model

Stateless aside from `useGhostInteractiveSurface` off / idle / tracking on
`data-interactive-state` when spotlight is enabled. `off` is the server value
and the value under reduced motion or a coarse pointer. Without spotlight the
attribute is absent rather than `off`.

### Loading, empty, disabled, read-only, and error states

None as first-class props. Consumers express disabled navigation with native
`aria-disabled` on an `a` root or `disabled` on `button`.

## Consumer data

No data props; slot content is consumer-owned.

## Accessibility contract

### Semantics and relationships

There is no WAI-ARIA **card** role. Prefer native elements:

- **`article`** (default) for self-contained summaries in a feed or grid.
- **`div` / `section` / `aside`** when landmark rules require a different host.
- **`a`** when the **entire card** navigates. One tab stop; do not nest links or
  buttons inside header, content, or footer (HTML interactive content model).
- **`button`** when the entire card submits a single action (rare). Same nesting
  rule: no descendant focusable controls.

### Clickable card pattern (required documentation)

1. **Navigational card:** `as="a"` with `href` on the root. Header, content, and
   footer contain only non-interactive markup. Put secondary actions on a
   sibling card or outside the link.
2. **Card with in-place actions:** keep `as="article"` (or `div`) and place
   `GhostButton` / links in `#footer` or `#content`. The root is not focusable.
3. **Decorative spotlight:** `effects` / `interactive="spotlight"` does not make
   the card actionable; it must not be the only carrier of information (ADR 0009).

Automated axe runs cover examples; nested interactives in an action root are a
consumer mistake documented here, not silently prevented at runtime.

### Keyboard interaction

The component handles no keys. An `a` or `button` root keeps the browser's
native activation (`Enter`, plus `Space` on `button`); static roots have no
keyboard behavior of their own. Spotlight does not change focus order.

### Focus behavior

Action roots participate in tab order once. Static roots are not focusable.

### Assistive technology expectations

Reading order follows DOM: header, content, footer. The glow layer is
`aria-hidden="true"`.

## Rendering and customization

Stable hooks:

- class `ghost-card` on the root
- `data-ghost-card=""` on the root
- `data-part="root" | "header" | "content" | "footer" | "glow"`
- `data-interactive` on the root, always present: `""` without effects,
  `"spotlight"` with spotlight
- spotlight only: `data-interactive-state="off" | "idle" | "tracking"` on the
  root, and the inline custom properties `--ghost-pointer-x`,
  `--ghost-pointer-y`, `--ghost-pointer-nx`, and `--ghost-pointer-ny` written
  from pointer events

Themed: `data-themed` on the inner root.

## Environment behavior

### SSR and hydration

`useGhostInteractiveSurface` does not read browser globals during setup. SSR
markup for a spotlight card uses `data-interactive-state="off"`; a card without
spotlight renders no `data-interactive-state`. Hydration tests cover a
spotlight card.

### Mobile and touch

Coarse pointers disable spotlight tracking per ADR 0009.

## Performance

Constant-time render; pointer tracking follows the interactive-surface budget.

## Composition

`useGhostCard` owns root bindings. `GhostCard` optionally composes
`useGhostInteractiveSurface`. Themed wrapper mirrors `GhostButton` spotlight
opt-in.

## Test plan

- Part wrappers and hook attributes; optional sections omitted when slots empty.
- Spotlight: glow presence, `data-interactive`, SSR off state.
- Action root: `a` forwards `href`; nesting guidance covered by axe on link example.
- WCAG: glow hidden from AT; no spurious roles on static root.
- SSR hydration via `expectSsrHydration` for spotlight card.
- Type tests for props and exposed ref.
- Browser: axe on examples; visual baselines for registered examples.

## Documentation plan

- API reference in `docs/components/card.md`
- Examples: basic, actions footer, link card, interactive spotlight, themed, composable
- Accessibility section for clickable card patterns
- Roadmap status update for GHO-96

## Compatibility and release impact

Additive minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. No changes
to existing public APIs.

## Open architectural questions

None blocking v1. GHO-38 may later standardize additional `data-ghost-*` hooks.

## Elevation, material and padding {#card-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), and not implemented yet. Design
> approval only. The text above describes what ships today. Where the two differ, this
> section replaces it once it ships.

| Request                  | Answer                                                           | Cost                                   |
| ------------------------ | ---------------------------------------------------------------- | -------------------------------------- |
| Elevation                | [Fix](#card-elevation): the existing attribute works on the card | About 0.1 kB of CSS gzipped (estimate) |
| A glass or grain surface | The same fix                                                     | In the figure above                    |
| Padding                  | [Not needed](#card-not-added): one line in the app               | One example                            |
| `variant`                | [Not now](#card-not-added)                                       | None                                   |

### Fix: elevation and material {#card-elevation}

The theme has attributes for surfaces, [`data-elevation`](../themes/elevation.md)
and `data-material`. On a plain element they work. On a themed `GhostCard` the
card's own background, border and shadow win, so `data-elevation="4"` looks the
same as `data-elevation="0"`, and glass is opaque.

After the fix:

- `data-elevation` sets background, border, shadow and highlight, as on a plain
  element.
- `data-material` replaces the background, and for `glass` the border color. The card
  keeps its border and its shadow, unless `data-elevation` is set as well. The noise
  of `glass` and `grain` follows the card's radius.
- Radius, padding and layout stay the card's.

```vue
<GhostCard data-elevation="0">Flat, inside another card</GhostCard>
<GhostCard data-elevation="3">Raised</GhostCard>
```

A card without the attributes does not change. There is no new prop: the attribute
falls through today, on the headless and the themed card.

| Must hold                                                                                                                                                   | Would break it                                                  | Evidence                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| For each elevation, background, border and shadow equal a plain element's. For each material, the background does, and the card keeps its border and shadow | Level 4 has the shadow of level 1, or grain takes the edge away | Browser test that compares computed styles with a plain `div`, light and dark   |
| The noise stays inside the rounded corners                                                                                                                  | A square of noise covers the corners of the card                | Browser test that samples a pixel in the corner with the noise at full strength |
| Without an attribute, the card is unchanged                                                                                                                 | The dark highlight appears on every card                        | The current screenshots                                                         |
| An attribute on a card does not reach a card inside it                                                                                                      | A flat card flattens its children                               | The same test with a nested card                                                |
| It does not depend on the order in which the app imports `base.css` and the card recipe                                                                     | It works with `default.css` and not with single files           | The same test with both import paths                                            |
| The card has a visible edge in forced colors at every level and with every material                                                                         | Level 0 or grain has no border                                  | Browser test with forced colors                                                 |

### Not added {#card-not-added}

- **`padding`.** The recipe has zero specificity, so a class wins without
  `!important`: `.dense { padding: var(--ghost-space-inset-sm) }`. The
  documentation shows it.
- **`variant` and an `elevation` prop.** Elevation 0, elevation 1 and the
  materials cover the looks that were asked for, and a prop would be a second name
  for an attribute that works on every surface.
- **A font family.** A card is a container for the app's content and takes the
  font around it, which is the theme's inside a theme host.
