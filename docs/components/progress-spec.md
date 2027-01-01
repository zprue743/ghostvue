---
schemaVersion: 1.0.0
component: GhostProgress
components:
  - GhostProgress
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. On 2026-12-24 zprue743 approved the active motion amendment, merged in PR #1015, in a general go-ahead that took the recommended option on open decisions: https://github.com/zprue743/ghostvue/pull/1015. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only. zprue743 approved the pace of loops amendment on 2026-12-27, as written in PR #1327: https://github.com/zprue743/ghostvue/pull/1327. Design approval only. On 2026-12-31 zprue743 approved the track in forced colors amendment, as written in PR #1472: https://github.com/zprue743/ghostvue/pull/1472. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-progress.manifest.json
  - packages/themes/manifests/ghost-progress.manifest.json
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

# GhostProgress specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-24 by @zprue743):** an `active` prop on the
> themed `GhostProgress`, for a bar that has a value while work continues, is
> specified in the [Active motion amendment](#active-motion-amendment).

> **Amendment (approved 2026-12-26, implemented):** a ring with text in its
> middle, and a readable pulse under reduced motion. See
> [Ring and reduced motion](#progress-0-9-0-amendment).

> **Amendment (approved 2026-12-27, implemented):** loops keep their pace when an app
> lowers the motion intensity, and the `active` band moves evenly. See
> [Pace of loops](#loop-pace-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** an outline around the track in forced colors. See
> [Track in forced colors](#forced-track-amendment).

## Purpose and user problems

`GhostProgress` is a determinate progress indicator. It tells the user how far
a known-duration task has gone (`value` of `max`) and names that task for
assistive technology. When the current value is unknown, it falls back to an
indeterminate bar so the same primitive still occupies the slot.

The immediate consumers are upload and download rows, table or report
generation that can report percent-complete, and any other region that needs a
named `progressbar` rather than a compact spinner or a silent skeleton.
`GhostSpinner` (GHO-72) remains the compact **status** for work with no
percent; `GhostSkeleton` (GHO-73) remains the non-speaking placeholder for
unready layout. This primitive does not replace either.

## Non-goals

- It does not start, cancel, time, or retry asynchronous work. Updating
  `value` and mounting or unmounting the bar is the consumer's orchestration.
- It is not a compact spinner, skeleton, toast, or live-region manager. Those
  are separate primitives (`GhostSpinner`, `GhostSkeleton`, `GhostToast`).
- It is not a slider, meter, or range input. Users cannot change `value`.
  Measurement of a static quantity (disk used, score) belongs to
  [`GhostMeter`](/specs/meter); this role is task progress.
- It does not generate ids (`useGhostId` is unused) and has no
  controlled/uncontrolled model (`useControllableState` is unused). `value` is
  a one-way prop; there is no `v-model`.
- Vertical orientation and buffer/`valueBuffer` (video download vs playback) are
  out of scope. A bar is horizontal, and a [ring](#progress-ring) is an opt-in
  style of the same component.
- The unstyled component ships no visual styles. Thickness, color, and motion
  belong to the consumer or the themed wrapper. Visual `size` and `tone` props
  live only on the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostProgress` / `useGhostProgress`:

| Prop        | Type             | Default | Contract                                                                                                                                                                                                                                                             |
| ----------- | ---------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`     | `number \| null` | omitted | Current progress in the same unit as `max`. Omit or pass `null` for the indeterminate fallback. Non-finite numbers are treated as unknown (indeterminate). Finite values are clamped to `[0, max]`.                                                                  |
| `max`       | `number`         | `100`   | Inclusive upper bound of the range. Must be a finite number greater than `0`; otherwise the ARIA default `100` is used so `aria-valuemax` is never `0` or `NaN`.                                                                                                     |
| `label`     | `string`         | omitted | Accessible name, applied as `aria-label`. An empty string counts as omitted. `role="progressbar"` is `nameFrom: author`; contents are presentational and cannot name the widget. Prefer `aria-labelledby` fallthrough when a visible heading already names the task. |
| `valueText` | `string`         | omitted | Accessible value text (`aria-valuetext`) for determinate instances. When omitted or empty, the default is the rounded percent (`"40%"`). Ignored while indeterminate.                                                                                                |

`max` defaults to `100`, matching the ARIA `progressbar` default for
`aria-valuemax`, not the HTML `<progress>` default of `1`. Consumers think in
percent-complete for the stated upload/table jobs; a `0–1` fraction remains
available by passing `max={1}`. Changing the default later would rewrite every
unnamed `value={40}` call site and is breaking.

The root is always a `<div>`. Named ESM exports: `GhostProgress`,
`useGhostProgress`, and the types `GhostProgressProps`,
`UseGhostProgressOptions`, `GhostProgressRootProps`, and
`GhostProgressIndicatorProps`. Headless behavior lives in the
composable; the SFC is a thin unstyled root that spreads `rootProps` onto the
div and renders one `data-part="indicator"` child from `indicatorProps`.

Native attributes and listeners fall through to the root. That fallthrough, not
dedicated props, is how consumers attach `id`, `class`, `data-*`,
`aria-labelledby`, and `aria-describedby`. The component sets `role`,
`data-part`, `data-state`, `aria-valuemin` / `aria-valuemax` /
`aria-valuenow` / `aria-valuetext`, and `aria-label` when `label` is set.
Fallthrough attributes are applied after those, so a consumer attribute with
the same name replaces the generated value (an `aria-label` attribute wins
over the `label` prop, and a `role` or `aria-valuenow` attribute would break
the contract). Use the props for the value and name, and do not pass those
attributes.

Themed `@ghostvue/themes` `GhostProgress` wraps the unstyled component and adds
visual props. Same behavioral props; these exist only on the themed wrapper:

| Prop   | Type                                                          | Default    | Contract                                                                                                                                                                            |
| ------ | ------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `'accent'` | Semantic color intent. The default omits `data-tone` so CSS can treat a missing hook as accent. `success` and `warning` follow the [status tone amendment](#status-tone-amendment). |
| `size` | `'sm' \| 'md' \| 'lg'`                                        | `'md'`     | Track thickness. The default omits `data-size` so CSS can treat a missing hook as md.                                                                                               |

The themed wrapper sets matching `data-tone` and `data-size` on the inner
progress root and wraps it in `.ghost-themed-scope` (`display: contents`) so
default CSS can style that instance without forcing every `.ghost-progress` on
the page.

### Native `<progress>` versus `role="progressbar"`

Prefer native HTML when it already expresses the widget. Native `<progress>`
was considered and **rejected** for this primitive:

- The issue names `role="progressbar"` with accessible label and value text as
  the contract. That maps directly onto ARIA `progressbar`, not onto a replaced
  form control.
- Native `<progress>` is a replaced element. WebKit
  (`::-webkit-progress-bar` / `::-webkit-progress-value`) and Gecko
  (`::-moz-progress-bar`) expose incompatible fill pseudo-elements. There is
  no single `data-part="indicator"` child a headless consumer or the themed
  recipe can target. ADR 0004 requires `data-part` for structure.
- Indeterminate native progress cannot host a reduced-motion pulse that matches
  `GhostSpinner` / `GhostButton`. UA animation is not a `--ghost-*` token and
  cannot be swapped under `prefers-reduced-motion` in a cross-browser recipe.
- `aria-valuetext` on `<progress>` is not interoperable enough for the
  required custom value text (`"3 of 10 files"`). Explicit
  `role="progressbar"` plus `aria-valuetext` is.
- A visually-hidden native `<progress>` plus a styled sibling would add a
  wrapper on the headless path, duplicate value/max onto two nodes, and still
  fail the `data-part` contract. That is more machinery, not more native.

The root is therefore a `div` with `role="progressbar"`. `value` and `max`
mirror the HTML attribute names so the mental model stays native even though
the element is not.

### v-model contracts

There is no model. `value` is consumer-owned and one-way. The bar never emits
`update:value`; users cannot change progress.

### Events, callbacks, slots, and exposed methods

No component-specific events; native listeners attach to the root. The default
slot is for text inside a shape with room for it, such as the
[ring](#progress-ring), and is not read: `progressbar` children are
presentational (ARIA 1.2). A visible percent for a bar belongs next to it, not
inside it. Named slots are not used; the fill is `data-part="indicator"`, not a slot invented to target CSS.

Custom graphics are the composable escape hatch: spread `rootProps` onto a host
and `indicatorProps` onto a fill. Do not invent a `pt` passthrough object.

No methods are exposed. The root is never interactive, so there is no
`focus()` / `blur()` contract. Consumers that need the element attach a `ref`
and read the component instance's `$el`: on the unstyled component it is the
progressbar root. On the themed wrapper `$el` is the
`span.ghost-themed-scope` wrapper and the progressbar is its only child; the
themed wrapper exposes no `element` member.

## State model

The component has two behavioral states derived from `value`:

| `value`                        | State         | `data-state`    | ARIA value attributes                                                                  |
| ------------------------------ | ------------- | --------------- | -------------------------------------------------------------------------------------- |
| omitted, `null`, or non-finite | indeterminate | `indeterminate` | `aria-valuemin="0"`, `aria-valuemax` set; `aria-valuenow` and `aria-valuetext` omitted |
| finite number (clamped)        | determinate   | omitted         | `aria-valuemin="0"`, `aria-valuemax`, `aria-valuenow`, `aria-valuetext`                |

There is no `data-state="complete"`. Completion is `value >= max` (after
clamp) and is already visible as `aria-valuenow` equal to `aria-valuemax`.
Inventing a complete hook would duplicate that.

`max` and `valueText` are configuration, not states. They may change
independently; each render is a pure function of the current props.

### Loading, empty, disabled, read-only, and error states

None apply as component states. Loading of the surrounding workflow is why the
bar is mounted. Disabled, read-only, and error belong to that workflow or to
other primitives. An unnamed bar (no `label`, no `aria-label` /
`aria-labelledby`) is a consumer error: the widget has no accessible name.
There is no empty-value state distinct from indeterminate.

### Async behavior

The component performs no asynchronous work and owns no races, cancellation,
stale results, or result announcements. Assistive technology reads the current
`aria-valuenow` / `aria-valuetext` when focus is on a related control or when
the user inspects the bar; this role is **not** a live region. Announcing every
percent tick would be noisy. Completion, errors, and "done" copy belong to the
consumer's own status (`GhostSpinner` unmount, `GhostVisuallyHidden` live
region, or the control that became busy).

## Consumer data

The component accepts no data objects and mutates nothing. `value`, `max`,
`label`, and `valueText` are scalars owned by the consumer.

## Accessibility contract

### Semantics and relationships

Follow WAI-ARIA `progressbar`
([ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/#progressbar)). APG has no
dedicated Progress Bar pattern; the closest APG widget is
[Meter](https://www.w3.org/WAI/ARIA/apg/patterns/meter/), which explicitly
says a meter must not display task progress — use a progressbar instead.

| Attribute        | Determinate                                | Indeterminate            |
| ---------------- | ------------------------------------------ | ------------------------ |
| `role`           | `progressbar`                              | `progressbar`            |
| `aria-valuemin`  | `"0"` (explicit; ARIA default is 0)        | `"0"`                    |
| `aria-valuemax`  | string of resolved `max`                   | string of resolved `max` |
| `aria-valuenow`  | string of the clamped `value`              | omitted                  |
| `aria-valuetext` | `valueText` or the default rounded percent | omitted                  |
| `aria-label`     | `label` when that prop is set              | same                     |

`aria-labelledby` fallthrough wins in the accessible-name calculation when both
it and `aria-label` are present, so a visible heading can name the bar without
dropping `label`. Prefer one naming method.

The indicator child is presentational (ARIA children-presentational on
`progressbar`) and has no role of its own.

The component never sets `aria-busy` or `aria-live`. Busy belongs on the
surrounding region when the consumer wants a live announcement.

### Keyboard interaction

None. The component adds no key handling and is not in sequential tab order.

### Focus behavior

The root is never itself focusable and never receives a `tabindex`. The
component does not move, trap, or restore focus. A loading workflow that must
preserve focus (a pending button, a refreshing grid) keeps focus on that
control.

### Assistive technology expectations

Assistive technology encounters a named progressbar. In determinate mode it
can report the accessible name plus the value text (or the numeric now/max).
In indeterminate mode it reports the name and the progressbar role without a
current value, which is the ARIA signal that the value is unknown.

Automated checks cannot tell whether `label` / `valueText` match the workflow
("Uploading invoice.pdf" vs "Progress", "3 of 10 files" vs "30%"). That
judgment requires human review. Axe is a baseline for missing names and invalid
ARIA, not evidence of a good announcement.

## Rendering and customization

Attribute fallthrough, `label` / `valueText`, and the composable are the
customization API for the unstyled component. It renders exactly two elements:
the root and the indicator. There is no extra wrapper on the headless path.
The themed wrapper's extra `span.ghost-themed-scope` is not a public layout
surface (`display: contents`).

Stable styling hooks follow ADR 0004. This component does not invent a
parallel styling-hooks contract (GHO-38 remains undecided):

- class `ghost-progress`
- `data-part="root"` on the progressbar
- `data-part="indicator"` on the fill
- `data-state="indeterminate"` while the value is unknown; omitted when
  determinate
- themed visual hooks `data-tone` and `data-size`, omitted at the defaults
- determinate fill size from an inline `inline-size` percentage on the
  indicator (also returned as `indicatorProps.style`) so headless consumers
  get a functional fill without the theme

Visual values in the recipe come from existing `--ghost-*` tokens. There are
no per-component progress tokens:

- track fill `--ghost-border-muted` (see [Track contrast](#track-contrast))
- indicator `--ghost-action-primary-bg` / `neutral` / `danger`
- thickness `--ghost-track-thickness-sm` / `md` / `lg` (4 / 6 / 8px). These
  are painted-thickness tokens, independent of density: layout gaps such as
  `--ghost-space-gap-xs` collapse to zero at compact density and must not size
  paint
- rounding `--ghost-radius-pill`
- determinate transition `--ghost-motion-duration-fast` and
  `--ghost-motion-easing-standard`
- indeterminate motion `--ghost-action-spinner-duration` so the bar does not
  loop at a different rate from `GhostSpinner` / `GhostButton`

Bundled presets, and themes made with `defineTheme`, keep the default 120 ms
update and 700 ms loop even when their interaction feedback is faster. A theme
with `motionIntensity: 0` has neither. A subtree override of
`--ghost-motion-intensity` scales progress relative to the theme's own intensity.

Under `prefers-reduced-motion: reduce`, the determinate width transition uses
the token's reduced duration (already ~80ms). Indeterminate translation is
replaced by a full-width, opaque fill with the [`active`](#active-motion-amendment)
band pulsing over it at `--ghost-action-spinner-duration`,
matching the spinner so the two do not flicker at different rates. `--ghost-motion-duration-*` is not used for that
pulse because those tokens collapse to 80ms under reduced motion.

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostProgress` outside both stays unstyled when the stylesheet is
loaded. Token values inherit from the nearest `.ghost-theme` /
`[data-ghost-theme]`. There is no `pt` passthrough object.

Forced colors map the track to `Canvas`, with an
[outline](#forced-track-amendment) in `CanvasText`, and the fill to `Highlight`.

### Track contrast {#track-contrast}

The fill's end against the track is what shows the value (WCAG 2.2 SC 1.4.11).
The track reads `--ghost-border-muted`, so the resting fill has at least 3:1
against it in all five tones, in light and dark, in the four flagships. The
lowest is `danger` in dark mode, at about 3.2:1. It read
`--ghost-border-default` until 2026-12-24; on that token, dark `accent` and
`danger` were only about 2.1 to 2.4:1. The change was made under the freedom
@zprue743 gave on 2026-12-24 to choose polish work for 0.8.0. Values, roles, and
geometry do not change. The indeterminate reduced-motion pulse is not covered;
see the open question in the frontmatter.

## Environment behavior

### SSR and hydration

Rendering is a pure function of props and attributes. Setup reads no browser
globals, registers no lifecycle hooks, and produces identical markup on server
and client. Reduced-motion handling is CSS `@media`; it does not require a
client-only motion query in JavaScript, so hydration cannot disagree with the
server about semantics.

### Writing direction

The determinate fill is sized with `inline-size` and starts at the inline-start
edge, so it grows from the right under `dir="rtl"` with no extra code. The
themed indeterminate sweep is mirrored: its keyframes translate along the
physical X axis, so the recipe flips their sign under the nearest
`dir="rtl"` ancestor and the fill sweeps from inline-start to inline-end in
both directions. The direction comes from the `dir` attribute, not `:dir()`,
which bundlers lower to a `:lang()` list; `dir="auto"` keeps the inherited
direction. Semantics are unaffected, and the reduced-motion pulse is
direction-neutral.

### Mobile and touch

The progressbar is not a touch target and adds no gesture handling. Consumers
own layout. Themed sizes are track thicknesses, not 44px controls.

## Performance

Rendering is constant-time and allocates two elements. The component registers
no global listeners, timers, observers, or registries. CSS animation is the
only motion; there is no cleanup obligation.

## Composition

`useGhostProgress` owns clamping, determinate vs indeterminate, ARIA value
attributes, `aria-label` from `label`, and `data-part` / `data-state` bindings.
`GhostProgress` spreads those onto a `div` and renders the indicator child.
Themed `GhostProgress` wraps that component. Behavior stays in `packages/vue`
because its component, attribute-fallthrough, and Vue SFC contracts are
Vue-specific. No framework-neutral core abstraction is needed: clamping a
number is not sufficient justification to promote this to `core`.

`GhostSpinner` and `GhostSkeleton` are complementary, not dependencies. This
component does not import them.

The machine-readable contracts are
`packages/vue/manifests/ghost-progress.manifest.json` and
`packages/themes/manifests/ghost-progress.manifest.json`.

## Test plan

- Vue tests cover defaults (indeterminate, `max` 100, no `aria-valuenow`),
  determinate `aria-valuenow` / default percent `aria-valuetext`, custom
  `valueText`, `label` → `aria-label`, `aria-labelledby` fallthrough, clamping
  below 0 and above `max`, non-finite `value` as indeterminate, invalid `max`
  falling back to 100, class / `data-part` / `data-state` hooks, indicator
  `inline-size`, and deterministic SSR markup.
- Composable tests cover the same determinate/indeterminate matrix and
  clamping.
- Compile-time tests cover native attribute types on `GhostProgressProps`.
- Browser tests cover a named determinate progressbar, custom value text, the
  indeterminate fallback, themed size/tone hooks, reduced-motion pulse vs
  translation, the indeterminate sweep running from inline-start to
  inline-end under both `dir="ltr"` and `dir="rtl"`, and an axe smoke check on
  the playground section and registered examples.
- Theme CSS tests forbid hardcoded colors and duration/size literals so the
  recipe stays on `--ghost-*` tokens.
- No framework-neutral unit tests: the component owns no core logic.
- Visual baselines: registered examples, via the existing examples visual
  suite (already `animations: 'disabled'` plus `prefers-reduced-motion: reduce`).

## Documentation plan

Publish `docs/components/progress.md` with an API reference, a minimal
determinate example, the composable escape hatch, indeterminate fallback,
custom `valueText`, themed size/tone, when to use Progress vs Spinner vs
Skeleton, reduced-motion and SSR notes, and a link to this spec. Register the
same examples in `examples/registry.ts`. Mirror determinate, value-text, and
indeterminate cases in the playground so e2e can target them.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The
public contract comprises `value` / `max` / `label` / `valueText`,
`useGhostProgress`, single-root attribute fallthrough, `role="progressbar"`,
the determinate/indeterminate ARIA matrix, class `ghost-progress` /
`data-part` / `data-state`, the indicator part, and the themed `tone` / `size`
props plus CSS custom properties.

Future changes require compatibility review even when prop names are unchanged:
switching the root to native `<progress>`, changing the default `max` from
100, announcing value changes from a live region, adding a wrapper on the
headless path, or changing the styling hooks.

## Open architectural questions

None blocking.

- **GHO-38 styling hooks.** This spec uses the existing `data-part` /
  `data-state` / `class` / `--ghost-*` contract from ADR 0004. It does not
  introduce a new hook vocabulary.
- **Native `<progress>`.** Rejected for this primitive; see Public API. Revisit
  only if a future UA makes the fill a restyleable child that can carry
  `data-part="indicator"` without a wrapper.
- **Meter.** APG Meter is a different role, built separately as
  [`GhostMeter`](/specs/meter).
- **Circular / vertical.** Deferred. Horizontal track is the smallest complete
  indicator for GHO-90.
- **Reduced-motion pulse.** Answered for `0.9.0`: the fill of every tone stays
  opaque. See [Fix: reduced motion](#progress-reduced-motion).

## Status tone amendment {#status-tone-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-02 by zprue743.** This amendment adds `success` and
> `warning` to the themed `tone`. It reuses the
> [Badge status-tone mapping](/specs/badge#props-and-configuration) and adds
> no tokens. The maintainer `zprue743` chose this tone set on 2026-12-01 and
> approved the amendment text on 2026-12-02. It is implemented in
> `@ghostvue/themes`, and the themed props table above includes both tones.

### Why status tones

A bar for a task that is on track, such as a sync or backup job running
cleanly, or one that is running behind or retrying, has no tone for it.
`accent` follows the brand color, so "on track" turns purple in Vibrant and is
close to `neutral` in Mono, and `neutral` reads as inactive. `GhostBadge`
already takes `success` and `warning`; a bar next to a status badge should be
able to match it.

The amendment stays within task progress. A bounded quantity such as storage
used against a quota is a meter, not a progressbar, and belongs to
[`GhostMeter`](/specs/meter).

### Proposed public API

Themed `GhostProgress` in `@ghostvue/themes` only:

| Prop   | Type                                                          | Default    | Contract                                                                                        |
| ------ | ------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `'accent'` | Semantic color intent. The default omits `data-tone` so CSS can treat a missing hook as accent. |

- `GhostProgressTone` gains `success` and `warning`. The default stays
  `accent`; the new tones render `data-tone="success"` and
  `data-tone="warning"`.
- `info` is not added, as on `GhostBadge`.
- `tone` stays a color intent. It does not change `role`, the ARIA value
  attributes, `valueText`, or `data-state`, and it adds no text. The consumer
  must say the status in text (see [Status in text](#status-tone-text)).
- Headless `@ghostvue/vue` does not change: no prop, type, or manifest change.

### Token mapping

Progress has no `variant`, and its indicator is a filled shape with no text.
It takes the color that `GhostBadge` `solid` uses as its fill:

| Tone      | Indicator fill              | Track                  |
| --------- | --------------------------- | ---------------------- |
| `success` | `--ghost-status-success-fg` | `--ghost-border-muted` |
| `warning` | `--ghost-status-warning-fg` | `--ghost-border-muted` |

- No new tokens and no per-component tokens. `accent`, `neutral`, and `danger`
  keep their action-tone fills.
- `--ghost-status-<tone>-bg` is not used: it is a pale tint for text
  backgrounds and does not stand out from the track.
- The thickness and indeterminate translation do not change. The
  indeterminate bar uses the same tone fill.
- **Reduced-motion pulse.** Until `0.9.0` the pulse faded the fill itself, to 80%
  opacity for these two tones and to 35% for the others. The fill of every tone
  now stays opaque; see [Fix: reduced motion](#progress-reduced-motion).
- Forced colors are unchanged: the track is `Canvas` and the fill is
  `Highlight` for every tone.

### Accessibility

Roles, names, value attributes, and focus do not change. The fill is a
graphical object (WCAG 2.2 SC 1.4.11).
Every tone has at least 3:1 against the track on every frame, including the
middle of the reduced-motion pulse.

#### Status in text {#status-tone-text}

Color must not be the only way to tell the status (WCAG 2.2 SC 1.4.1). The
component cannot supply that text: an indeterminate bar has no
`aria-valuetext`, and a determinate bar defaults to a percent. So a consumer
who sets `tone="success"` or `tone="warning"` must also say the status in text,
in at least one of these places:

- the accessible name (`label`, or `aria-labelledby` pointing at a visible
  heading), for example `"Syncing files, retrying"`;
- `valueText` on a determinate bar, for example `"40%, behind schedule"`;
- visible copy next to the bar, linked with `aria-describedby` so assistive
  technology reads it with the bar.

A label that names only the task (`"Syncing files"`) is not enough for these
tones. This is a consumer requirement, stated in the docs and shown in every
status-tone example. There is no development warning. The component cannot
tell whether nearby copy states the status, so a warning would fire on correct
use or miss incorrect use. The repo's diagnostic codes (`docs/warnings.md`)
cover conditions the component can detect, such as a dialog with no
accessible name.

### Implementation acceptance cases {#status-tone-acceptance-cases}

1. **Wrapper (unit).** `tone="success"` and `tone="warning"` render the
   matching `data-tone`; `accent` and an omitted `tone` render none. A type test
   accepts both new tones and rejects `tone="info"`.
2. **Token wiring (integration).** The recipe sets the indicator fill for each
   new tone to `--ghost-status-<tone>-fg` and reads no action-tone token for
   it.
3. **Fill contrast.** A browser check measures each new tone's rendered
   indicator against the rendered track, in light and dark, for all four
   flagships (default, Calm, Vibrant, Mono), and requires at least 3:1.
   It checks a determinate bar and, under `prefers-reduced-motion: reduce`, an
   indeterminate bar with the pulse paused at the middle of its cycle, with the
   band composited over the fill. `pnpm contrast` keeps
   the status token pairs passing.
4. **Distinct tones in Mono.** In Mono, light and dark, a browser check renders
   `neutral`, `success`, `warning`, and `danger` bars side by side and asserts
   that adjacent tones resolve to different indicator fills.
5. **Status in text (browser).** Each registered status-tone example, in
   determinate and indeterminate form, exposes the status word in the
   progressbar's accessible name, `aria-valuetext`, or `aria-describedby`
   description. The test reads these from the accessibility tree, not from
   the fill color.
6. **Defaults unchanged.** Existing tones, the `accent` default, the
   indeterminate fallback, and the registered examples render as before.
7. **Manifests and API tables.** `pnpm manifests:write` records the tones in
   `packages/themes/manifests/ghost-progress.manifest.json`. The themed
   manifest's `tone` description states the status-in-text requirement, and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- `docs/components/progress.md` explains which tone to pick (`success` for a
  task that is on track, `warning` for one that is behind or retrying,
  `danger` for one that failed) and that `accent` does not mean success. It
  also says that quotas and other measurements are not progress.
- The page states the [status-in-text](#status-tone-text) requirement next to
  the tone guidance, with a correct and an incorrect label.
- One runnable example shows the status tones side by side. Each bar says its
  status in text, including an indeterminate `warning` bar.
- A `@ghostvue/themes` Changeset.

### Compatibility

Additive for `@ghostvue/themes` (minor Changeset). Existing tones, the
`accent` default, and omitted-attribute behavior are unchanged, and
`@ghostvue/vue` is untouched. Removing a tone, or adding a tone not listed
here, requires compatibility review.

## Active motion amendment (approved) {#active-motion-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-24**, in a general go-ahead that took the
> recommended option on open decisions. The text and its implementation merged
> in [PR #1015](https://github.com/zprue743/ghostvue/pull/1015). This amendment
> adds a boolean `active` prop to the themed `GhostProgress` in
> `@ghostvue/themes`.

### Why active motion

Consumer feedback: with a value, the fill is still between updates, so a long
step looks stuck. The only motion the recipe has is the indeterminate sweep,
and dropping a known value to get it would hide how far the task has gone. The
app that reported this wrote its own bar and animation.

### Contract

Themed `GhostProgress` only:

| Prop     | Type      | Default | Contract                                                                                               |
| -------- | --------- | ------- | ------------------------------------------------------------------------------------------------------ |
| `active` | `boolean` | `false` | Moves the fill between value updates. No effect while the bar is indeterminate or complete (`>= max`). |

- **Hook.** The root carries `data-active=""` while `active` is true, the value
  is known, and the clamped value is below the resolved `max`. The wrapper
  omits it otherwise, so the attribute always means "moving now", and a bar
  that reaches `max` stops without the app changing the prop.
- **Visual only.** `role`, `data-state`, the ARIA value attributes, the
  accessible name, and the fill's inline `inline-size` do not change. There is
  no `aria-busy` and no announcement.
- **Text.** Movement does not say what is happening. The consumer still says it
  in the label, `valueText`, or visible copy.
- **When to set it.** The consumer sets `active` while work runs and clears it
  when work is paused or has failed. The component does not detect a stall.
- **At zero.** The motion is inside the fill, so a bar at `0` shows none. While
  there is no first value to report, use the indeterminate fallback.
- **Headless.** `@ghostvue/vue` does not change: no prop, type, or manifest
  change. A headless app sets its own attribute through fallthrough and draws
  its own motion; the guide shows how. The headless indeterminate example gains
  a sweep and a reduced-motion pulse in consumer CSS. The headless layer still
  ships no stylesheet.

### Motion

- A soft band crosses the fill from inline-start to inline-end, clipped to the
  fill, on the indicator's `::after`. It adds no element or text. It reads the
  same direction property as the indeterminate sweep, so it is mirrored under
  `dir="rtl"`.
- One crossing takes two `--ghost-action-spinner-duration` periods, slower than
  the indeterminate sweep, so the two do not look alike. It scales with
  `--ghost-motion-intensity`; at `0` the band rests outside the fill and the bar
  looks as it does without `active`.
- The band is `--ghost-text-default` at its shoulders and an equal mix of that
  color and the track at its center, at half opacity. Text color alone would
  not show on a fill of the same color, such as the Mono accent in light mode,
  and a lighter band alone would push several fills below 3:1. No new tokens.
- Under `prefers-reduced-motion: reduce`, nothing travels. The same band stays
  in place across the fill and pulses once per spinner period.
- Forced colors keep the `Canvas` track and `Highlight` fill, and draw the band
  from `CanvasText`.

### Contrast

At every point of the band and on every frame, moving or pulsing, the fill
keeps at least 3:1 against the track in every tone, in light and dark, in the
four flagships.

### Implementation acceptance cases {#active-motion-acceptance-cases}

1. **Wrapper (unit).** `active` renders `data-active` on a determinate bar
   below `max`, and renders none by default, while indeterminate, or at or
   above `max`. ARIA attributes and the fill's `inline-size` are the same with
   and without it.
2. **Motion (browser).** The band moves from inline-start to inline-end of the
   fill in LTR and RTL, in every tone and size, and the track and fill boxes do
   not change.
3. **Reduced motion (browser).** The band does not travel and its opacity
   pulses. At the peak, every sampled point of the fill meets the
   [contrast rule](#contrast) in every tone, in light and dark, in all four
   flagships.
4. **Forced colors (browser).** The band is drawn from system colors and the
   fill stays `Highlight`.
5. **Headless example (browser).** The indeterminate example travels in LTR and
   RTL, and pulses in place under reduced motion.
6. **Defaults unchanged.** Bars without `active` render as before.

### Documentation plan

`docs/components/progress.md` shows `active` in a runnable example whose text
names the current step and whose motion stops on pause, and gives the CSS a
headless app needs for the same effect. A `@ghostvue/themes` Changeset.

### Compatibility

Additive for `@ghostvue/themes` (minor Changeset). `@ghostvue/vue` is
untouched. Removing the prop or hook, changing the default, or adding ARIA to
the active state requires compatibility review.

## Ring and reduced motion {#progress-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), design approval only. It is
> implemented. The manual screen reader checks are still open.

| Request                              | Answer                                                         | Cost                                                                                     |
| ------------------------------------ | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Faint bar under reduced motion       | [Fix](#progress-reduced-motion), theme only                    | Close to nothing                                                                         |
| A circular display with a value slot | [Addition](#progress-ring): a default slot and an opt-in style | 0.13 kB in `@ghostvue/vue` for everyone, 0.7 kB of CSS for apps that import it (gzipped) |
| A segmented display                  | [Not now](#progress-not-added)                                 | None                                                                                     |

### Fix: reduced motion {#progress-reduced-motion}

This answers the open question in the frontmatter. While the value is unknown and
the reader prefers less motion, the fill fades to 35% opacity and back. For
`accent`, `neutral` and `danger` it then has only 1.5:1 to 2.1:1 against the track.
Raising the opacity to the 80% that `success` and `warning` use is not enough:
`accent` and `danger` reach only 2.5:1 to 2.9:1 in dark mode, because at full
strength they start at 3.2:1 to 3.6:1.

So the fill stays opaque for all five tones, and the bar pulses the way a bar with
[`active`](#active-motion-amendment) already does: a band over the fill, which keeps
3:1 in every tone, comes and goes.

| Must hold                                                                                  | Would break it               | Evidence                                                                               |
| ------------------------------------------------------------------------------------------ | ---------------------------- | -------------------------------------------------------------------------------------- |
| Every frame has at least 3:1 against the track: five tones, light and dark, four flagships | Dark `danger` fades to 2.5:1 | Browser check at the start, middle and end of the pulse, which fails on today's recipe |
| The pulse is visible in every tone                                                         | The bar looks finished       | The same check: start and middle differ                                                |
| Without reduced motion nothing changes                                                     | The moving bar changes       | The current screenshots                                                                |

### Ring {#progress-ring}

The app imports a new opt-in recipe, `progress-ring.css`, and sets an attribute.
Role, name, bounds and value text are those of the bar, because it is the same
component.

```vue
<GhostProgress
  data-shape="ring"
  :value="uploaded"
  :max="total"
  label="Uploading photos"
  :value-text="`${uploaded} of ${total} photos`"
  v-slot="{ percent }"
>
  {{ percent === null ? '' : `${Math.round(percent)}%` }}
</GhostProgress>
```

For the bar, a visible percent still belongs next to it.

Headless `GhostProgress` gains two things, which the themed one passes through:

- **A default slot** after the indicator, with
  `{ percent: number | null, value: number | null, max: number }` as in
  `useGhostProgress`. It is rendered in
  `<span data-part="value" aria-hidden="true">`, only when the slot is used. The text
  is for the eye, and `valueText` is what is read, so say the same in both.
- **`--ghost-progress-value`** on the root: the share from `0` to `1`. It is absent
  while the value is unknown. An app can draw its own shape with it.

The ring:

- starts at the top and fills clockwise, also in right-to-left pages;
- takes `tone`. `size` sets its diameter, 32px, 48px and 72px, and its thickness from
  the same tokens as the bar. `--ghost-progress-ring-size` sets another diameter;
- centers the slot. Text that has to be readable needs `md` or `lg`;
- shows a turning quarter while the value is unknown. Under reduced motion it is a
  full ring that pulses under the rule above;
- changes to a new value without a transition;
- does not support `active`, which has no effect on it;
- is drawn in system colors in forced colors.

Without the stylesheet, the attribute does nothing and the bar is shown. The slot is
for shapes that have room for it: a themed bar is 4 to 8px tall and cuts off what is
inside, so text for a bar goes beside it, as today.

| Must hold                                                                                                       | Would break it                                 | Evidence                                                      |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------- |
| Bar and ring with the same props have the same role, name, value, bounds and value text                         | The slot's text is read as well as `valueText` | Accessibility tree test of both, side by side                 |
| The arc matches the value at 0, 1, 50, 99 and 100%, with a custom `max`, and out-of-range values are clamped    | 100% leaves a gap, or 0% shows a dot           | Browser test that samples pixels on the ring                  |
| An unknown value has no `aria-valuenow` and no `--ghost-progress-value`, and the slot gets `null`               | "0%" while the total is not known yet          | Vue test, also when the value becomes known and unknown again |
| No turning motion under reduced motion                                                                          | The quarter keeps turning                      | Browser test of the running animations                        |
| The ring does not depend on whether its stylesheet is imported before or after the theme or the progress recipe | The bar's height wins and the ring is 6px tall | Browser test in both import orders                            |
| Each tone has at least 3:1 between arc and track                                                                | The ring uses other colors than the bar        | The contrast check of the bar, on the ring                    |
| Server and client render the same markup                                                                        | The share is set after mount                   | `expectSsrHydration`                                          |
| Without slot and attribute only the custom property is new                                                      | A bar changes its size                         | Vue test of the markup and the current screenshots            |

### Not added {#progress-not-added}

- **A segmented bar.** Steps that a person goes through are a
  [`GhostStepper`](/specs/stepper). Gaps in a bar are decoration, and an app can cut
  them with a CSS mask.
- **A value slot for the bar.** Text beside the bar needs no slot.
- **A ring for [`GhostMeter`](/specs/meter).** Nobody asked. The same style could
  serve it later.

## Pace of loops (approved) {#loop-pace-amendment}

> [!NOTE]
> **Approved by @zprue743 on 2026-12-27 for `0.10.0`**, as written in
> [PR #1327](https://github.com/zprue743/ghostvue/pull/1327). Design approval only. Implemented in
> [PR #1342](https://github.com/zprue743/ghostvue/pull/1342).

**Problem.** `--ghost-motion-intensity` shortens durations, so that a change on screen is
over sooner. A loop is never over. A shorter loop only turns faster, so an app that asks
for less motion gets more. Themes already start at the
[default pace](#rendering-and-customization), but lowering the value on a part of the page still speeds its loops up.
Also, the band of an [`active`](#active-motion-amendment) bar speeds up and slows down in
each pass, which reads as stopping and starting.

**Contract.**

1. **Loops turn at 700ms for every intensity above 0, and stop at 0.** This is a change of
   the token `--ghost-action-spinner-duration`, so it covers everything that uses it:
   `GhostSpinner`, a loading `GhostButton`, a progress bar or ring without a value, the
   `active` band, and their pulses under reduced motion.
2. **The `active` band moves with `linear` easing.** One pass still takes two turns, 1.4s.

What an app sees that sets the intensity today:

| Setting                                   | A turn today | A turn then |
| ----------------------------------------- | ------------ | ----------- |
| Nothing, or a built-in theme              | 700ms        | 700ms       |
| `0.5` on a part of the page               | 350ms        | 700ms       |
| Calm, lowered from `0.6` to `0.3`         | 350ms        | 700ms       |
| `0`                                       | Stopped      | Stopped     |
| Its own `--ghost-action-spinner-duration` | Its own      | Its own     |

- **The update of a bar with a value** still gets shorter with the intensity. It ends, so
  shorter is less motion.
- **Values above 1** are outside the documented range. They slow loops down today and no
  longer do.
- **Reduced motion, contrast, keyboard and screen reader** do not change.

**Not added.** The shimmer of `GhostSkeleton`, the typing dots of the chat, and the pulses of
reasoning and tool calls use other tokens and still run faster with a lower intensity.
Changing them also changes how the built-in Calm and Mono themes look, so they need their
own proposal. A separate setting for the pace of loops: the token above is one.

**Size.** Measured on a prototype: 7 bytes with gzip for each theme sheet, within the limits.

| Must hold                                          | Broken if                          | Evidence                                                                                                        |
| -------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Every loop takes 700ms above 0, and none runs at 0 | One of them scales, or still turns | Browser test of the running animations at `0`, `0.3`, `0.5` and `1`, in each built-in theme and a generated one |
| An app's own duration wins                         | The new rule overrides it          | Browser test, on the host and on a part of the page                                                             |
| The band moves evenly                              | Its speed changes within a pass    | Browser test of its position at four times, both directions                                                     |
| The update of a value still scales                 | It takes 120ms at `0.5`            | Browser test                                                                                                    |

**Compatibility.** Minor Changeset for `@ghostvue/themes`. An app that made its theme with
`defineTheme` has to generate the CSS again. The build also changes the
[motion guide](../themes/motion.md) and the paragraph on tokens above.

## Track in forced colors (approved) {#forced-track-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1472](https://github.com/zprue743/ghostvue/pull/1472), and
> implemented in PR [#PRNUM](https://github.com/zprue743/ghostvue/pull/PRNUM).
> Where the text above differs, this section replaces it.

In forced colors the track is `Canvas` on `Canvas`. Only the fill shows, so nobody can see how much is left.

- In forced colors the track has an outline in `CanvasText`, as [`GhostMeter`](/specs/meter) has. It is outside the box, so
  the bar keeps its size. The track stays `Canvas` and the fill `Highlight`.
- This holds for every tone, size and state, with a value or without. A ring has the outline around
  its outer edge.
- Nothing changes without forced colors.

| Must hold                                               | Would break it                                   | Evidence                                                   |
| ------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| At 0%, 30% and 100% the whole length of the track shows | 30% of a long bar looks like 100% of a short one | Forced colors screenshot of the three values, bar and ring |
| The bar has the same box with and without forced colors | The outline moves the text below                 | Browser test of the box                                    |

**Compatibility.** Minor for `@ghostvue/themes`.
