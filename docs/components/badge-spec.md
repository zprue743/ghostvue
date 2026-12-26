---
schemaVersion: 1.0.0
component: GhostBadge
components:
  - GhostBadge
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'On 2026-12-01, the maintainer @zprue743 approved the full GhostBadge contract, including the success and warning tones first approved on 2026-11-29. Approval given in the project tracker for PR #658. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-badge.manifest.json
  - packages/themes/manifests/ghost-badge.manifest.json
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

# GhostBadge specification

**Status:** Approved by the maintainer `zprue743` on 2026-12-01, covering the
contract first implemented for [GHO-75](https://linear.app/ghost-vue/issue/GHO-75)
and the `success` and `warning` tones approved on 2026-11-29 (see
[Post-approval amendments](#post-approval-amendments)).

> **Amendment (approved 2026-12-26, implemented):** a dot, and a way to place a
> badge on the corner of another element. See
> [Dot and corner placement](#badge-0-9-0-amendment).

## Purpose and user problems

`GhostBadge` is a compact, non-interactive label for short status and metadata
values. Immediate DataTable consumers are cell statuses (`Active`, `Draft`),
numeric counts (`12`), and active-filter summaries (`Status: Open`). Sighted
users and assistive technology both get the same text; color and iconography
are supplementary, never the only encoding.

## Non-goals

- Interactive, toggle, link, menu, and dismissible behavior. A badge is not a
  button, chip-with-remove, or filter control. Those are later components.
- A status enum or fixed status vocabulary (`paid`, `overdue`, `pending`).
  Headless styling hooks and themed `tone` (a closed set of color intents) are
  the customization API. `success` and `warning` are tones, not statuses: they
  pick a color, and the slot text still says what the status is. Domain status
  strings belong in slot text.
- Live-region announcements. A badge that changes is still ordinary text; the
  consuming workflow owns `aria-live` if an update must be announced.
- Truncation, overflow tooltips, and max-width policy. Consumers own layout.
- Loading, disabled, and pending states. Badges do not represent actions.
- `useGhostId` and `useControllableState`. There is no generated id and no
  model.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostBadge` / `useGhostBadge`:

The unstyled component declares no behavioral props. Native span attributes,
including accessible-name, `lang`, `title`, `data-*`, and event attributes,
are included in the public type and fall through to the root `<span>`. Named
ESM exports: `GhostBadge`, `useGhostBadge`, and the types below.

The root is always a native `<span>`. Table cells, filter bars, and other
phrasing contexts are valid parents. Consumers that need a different tag spread
`useGhostBadge().rootProps` onto that element; widening the SFC with `as` is
not required for the DataTable cases.

Themed `@ghostvue/themes` `GhostBadge` wraps the unstyled component and adds
visual props. Same fallthrough; these exist only on the themed wrapper:

| Prop      | Type                                                          | Default     | Contract                                                                         |
| --------- | ------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'ghost'`                   | `'soft'`    | Visual treatment.                                                                |
| `tone`    | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `'neutral'` | Semantic color intent, independent of `variant`. Not a status enum.              |
| `size`    | `'sm' \| 'md'`                                                | `'sm'`      | Compact type and padding. No control minimum size; badges are not touch targets. |

The themed wrapper sets matching `data-variant`, `data-tone`, and `data-size`
attributes on the inner span. Defaults omit the attribute so CSS can treat a
missing hook as the default (`soft` / `neutral` / `sm`). It also wraps the
span in `.ghost-themed-scope` (`display: contents`) so default CSS can style
that instance without forcing every `.ghost-badge` on the page.

`tone` is a closed set of color intents. Badge tones no longer mirror themed
`GhostButton` tones: Badge adds `success` and `warning`, and Button keeps
`accent`, `neutral`, and `danger`. A badge labels state rather than starting an
action, so `accent` cannot stand in for success. In Vibrant it turns purple,
and in Mono it is hard to tell from `neutral`.

`accent`, `neutral`, and `danger` keep their action-tone colors; soft text mixes
in some of the surface text color so it stays readable on its own tint. `success` and
`warning` take their colors from the existing status tokens, with no new
tokens and no per-component tokens:

| Variant   | Text                       | Fill                       | Border                         |
| --------- | -------------------------- | -------------------------- | ------------------------------ |
| `soft`    | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-border` |
| `outline` | `--ghost-status-<tone>-fg` | transparent                | `--ghost-status-<tone>-fg`     |
| `ghost`   | `--ghost-status-<tone>-fg` | transparent                | transparent                    |
| `solid`   | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-fg`     |

`<tone>` is `success` or `warning`. The `fg` and `bg` status tokens are already
a required contrast pair in every flagship theme, and `solid` swaps them, so it
keeps the same ratio. `solid` has no gradient fill for these tones: the theme
defines gradients only for action tones. In forced-colors mode the status
tokens resolve to `CanvasText` and `Canvas`, like the other tones.

`tone` stays a color intent, not a status enum. The slot text carries the
meaning (`Paid`, `Past due`), and a consumer picks the tone that matches it.
`info` and other status names remain out of scope. Consumers encode domain
status in text (and optional `data-*` they own).

### v-model contracts

There is no model. The component is presentational.

### Events, callbacks, slots, and exposed methods

The default slot supplies badge content (text, optional decorative icon). No
component-specific events are declared; native listeners attach to the span
and receive the native event. Icon structure is marked with `data-part="icon"`
inside the default slot, not an extra Vue slot.

A component template ref exposes:

- `element: HTMLSpanElement | null`

The property is `null` before mount and after unmount. There is no `focus()` or
`blur()` contract: the root is not an interactive control. Consumers should not
depend on any markup beyond the root span (the themed wrapper's extra scope
span is not a public layout surface).

## State model

The component has no behavioral states. It renders slot content. There is no
`data-state` hook at introduction because nothing in the contract would set
it.

### Loading, empty, disabled, read-only, and error states

None apply. Adding them would duplicate state the surrounding table, filter
bar, or form already owns.

An empty default slot renders an empty span. That is permitted and inert
rather than an error. It is not useful on its own, and the documentation says
so.

### Async behavior

The component performs no asynchronous work and owns no races, cancellation, or
announcements.

## Consumer data

No consumer data is accepted or mutated. Slot content is the consumer's own
template.

## Accessibility contract

### Semantics and relationships

The root is always a native `<span>`. There is no APG Badge pattern; the
closest practice is
[Names and Descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/).
The component adds no `role`. In particular it does not set `role="status"`
(that is a live region) or `role="img"` (the content is text, not a graphic).

Text in the default slot is the accessible name. Color and iconography must not
be the only encoding of meaning: a red badge still reads `Past due`, not an
unlabeled mark. Decorative icons must be `aria-hidden`. Icon-only use must
include real text (typically `GhostVisuallyHidden`). `aria-label` is prohibited
on a role-less `<span>` (ARIA 1.2 / axe `aria-prohibited-attr`); do not name a
badge that way.

### Keyboard interaction

The component adds no key handling and intercepts no keys. It is not a tab
stop. Keyboard interaction with surrounding table cells, buttons, and filters
is unchanged.

### Focus behavior

The root is not focusable and does not receive a `tabindex`. The component
does not move, trap, or restore focus. Visible focus indication on the themed
wrapper exists only so a consumer-supplied `tabindex` still meets 2.4.7; that
is not an invitation to make badges interactive.

### Assistive technology expectations

Assistive technology encounters ordinary phrasing content at its document
position, with no added role and no announcement of its own. Screen readers
read the text in sequence with surrounding content. Status changes are not
announced unless the consumer places the badge in a live region they own.

Automated checks cannot establish that the text is correct, adequate, or
appropriately terse. That judgment requires human review.

## Rendering and customization

The default slot and fallthrough attributes are the customization API for the
unstyled component. It ships no wrapper or visual styles.

Stable styling hooks follow ADR 0004 and do not invent a parallel contract
(GHO-38 remains undecided):

- class `ghost-badge`
- `data-part="root"` on the span
- `data-part="icon"` on consumer slot markup that opts into theme sizing
- no `data-state` at introduction
- no `data-ghost-*` hooks on the component (theme hosts already use
  `data-ghost-theme` / `data-ghost-density` / `data-ghost-mode`)

Consumers may also set `data-variant`, `data-tone`, and `data-size` on the
unstyled span when they style it themselves. The themed wrapper sets those
from visual props. Defaults omit the attribute.

Recipe CSS applies under `.ghost-theme` or `.ghost-themed-scope`, so a
headless `GhostBadge` on the same page stays unstyled when the stylesheet is
loaded. Token values inherit from the nearest `.ghost-theme` /
`[data-ghost-theme]`; `.ghost-themed-scope` is not a token host. There is no
`pt` passthrough object.

Themed values come from existing semantic `--ghost-*` tokens (action tones,
status tones for `success` and `warning`, type, space, radius, focus). There
are no per-component tokens. Compact padding uses space tokens rather than
`control-size-*-min`, because those minima exist for interactive targets and
would make table-cell badges too tall. Corner radius uses `--ghost-radius-pill`. Hover, press, and selected
overlays are omitted: those imply an action.

## Environment behavior

### SSR and hydration

Rendering is deterministic from slot content and themed visual props. The
implementation does not access browser globals during setup. The exposed
element is `null` until mount, so server output and hydration do not depend
on it.

### Mobile and touch

The badge is not a touch target and does not enforce a 44px minimum. Applications
that wrap a badge in a control own that control's target size. There are no
gestures.

## Performance

Rendering is constant-time. The component creates no global listeners, timers,
observers, registries, or cleanup obligations.

## Composition

`useGhostBadge` owns the `ghost-badge` class and `data-part` binding. Unstyled
`GhostBadge` spreads those onto a native `<span>`. Themed `GhostBadge` wraps
that component. Behavior stays in `packages/vue` because its component, slot,
attribute-fallthrough, and template ref contracts are Vue-specific. No
framework-neutral core abstraction is needed.

Optional icons compose with `GhostVisuallyHidden` when the icon needs a name
that is not visible. The badge does not import `GhostButton` or overlay
primitives.

The machine-readable contracts are
`packages/vue/manifests/ghost-badge.manifest.json` and
`packages/themes/manifests/ghost-badge.manifest.json`.

## Test plan

- Vue tests cover defaults (native span, class, `data-part="root"`, no `role`,
  no `data-state`), slots, typed fallthrough attributes/listeners, decorative
  `data-part="icon"`, icon naming through hidden text, exposed `element`, and
  SSR markup.
- Compile-time tests cover native attribute types on `GhostBadgeProps` and the
  exposed ref contract.
- Browser tests cover DataTable-like cell statuses, counts, and filter
  summaries; icon hooks; that the badge is not a tab stop; themed
  `data-variant` / `data-tone` / `data-size` (including omitted defaults);
  theme contrast for each tone/variant pair; forced-colors visibility; and an
  axe smoke check on registered examples.
- Contrast for `success` and `warning`: `pnpm contrast` keeps the
  `--ghost-status-success-*` and `--ghost-status-warning-*` text and fill pairs
  at WCAG 2 AA in light and dark for all four flagships (default, Calm,
  Vibrant, Mono). The browser contrast check measures the rendered text of
  each new tone in every variant (`solid`, `soft`, `outline`, `ghost`) in
  light and dark for the same four themes.
- Distinct tones in Mono: a browser check renders `neutral`, `success`,
  `warning`, and `danger` side by side in Mono, light and dark, and asserts
  that each pair of adjacent tones resolves to a different text color and, for
  `soft` and `solid`, a different fill. A Mono visual baseline records the row.
- No framework-neutral unit tests: the component owns no core logic.
- Visual baselines: registered example snapshots, generated with
  `pnpm test:visual:docker` so they match CI.

## Documentation plan

Publish `docs/components/badge.md` with an API reference, headless and themed
examples, an icon example, a table-cell / count / filter pattern, an explicit
"not interactive / not a status enum" section, accessibility and SSR guidance,
and the themed wrapper path. Keep equivalent examples in the playground.
Document default theme tokens separately. Link this specification.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`. The
public contract comprises the unstyled span, `useGhostBadge`, single-root
attribute fallthrough, exposed `element`, `ghost-badge` / `data-part`, and the
themed visual props plus CSS custom properties.

Future changes to native semantics, adding `role` or `data-state`, adding a
status enum, making the root interactive, changing omitted-default attribute
behavior, or changing styling hooks require compatibility review.

Adding `success` and `warning` to `tone` is additive for `@ghostvue/themes`
(minor Changeset): existing `tone` values, defaults, and omitted-attribute
behavior are unchanged, and `@ghostvue/vue` is untouched. Removing a tone, or
adding a tone not listed here, requires compatibility review.

Interactive and dismissible badges are follow-ups outside GHO-75.

## Open architectural questions

None blocking. GHO-38 (styling-hooks contract) stays undecided; this component
reuses `data-part` / class / omitted default `data-*` visual hooks from
`GhostButton` rather than inventing a new one.

## Post-approval amendments

- **`success` and `warning` tones** (approved 2026-11-29 by the maintainer
  `zprue743`). `tone` gains `success` and `warning`, mapped to the existing
  status tokens as described in [Props](#props-and-configuration). This ends
  the rule that Badge tones match `GhostButton` tones. `GhostButton` tones and
  the `neutral` default are unchanged, and `info` stays out of scope. The
  contract was amended here first, in a docs-only change, before the recipe,
  types, manifest, and docs page change.

## Dot and corner placement {#badge-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), design approval only. It is
> implemented. The manual screen reader checks are still open.

| Request                     | Answer                                                       | Cost                                                                                  |
| --------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| An unread or presence dot   | [Addition](#badge-dot): `dot` on the themed badge            | 0.07 kB of CSS, and 0.39 kB in the themed badge with the hidden text helper (gzipped) |
| A count or dot on a corner  | [Addition](#badge-corner): one value of the layout utilities | 0.24 kB gzipped in a stylesheet that apps import themselves                           |
| A badge that can be removed | Ships today as [`GhostTag`](/specs/tag)                      | None                                                                                  |

### Dot {#badge-dot}

Themed `GhostBadge` in `@ghostvue/themes`. The headless badge does not change.

| Prop  | Type      | Default | Contract                                                                                                 |
| ----- | --------- | ------- | -------------------------------------------------------------------------------------------------------- |
| `dot` | `boolean` | `false` | Draws a filled circle in the tone's color. Slot text is hidden visually and still read. Sets `data-dot`. |

- The color is the fill of the `solid` variant for the same tone. `variant` has no
  effect on a dot, because a pale or outlined dot is hard to see.
- `size` works as before: 8px for `sm`, 10px for `md`.
- A dot without slot content is decoration and says nothing. A dot that carries
  meaning needs words, either in the slot or in the name of the element it
  belongs to, but not in both.
- Forced colors draw the dot in `CanvasText`. Tones then look alike, which is
  another reason for the words.

### Corner placement {#badge-corner}

The opt-in `@ghostvue/themes/recipes/layout.css` gets a fourth layout. It works
for a badge, a dot or any other small element, on any host.

```vue
<span data-layout="corner">
  <GhostButton icon-only variant="ghost" aria-label="Notifications, 3 unread">
    <GhostIcon :path="bell" />
  </GhostButton>
  <GhostBadge tone="danger" variant="solid" aria-hidden="true">3</GhostBadge>
</span>
```

| Hook                          | Values                              | Contract                                                                                                      |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `data-layout="corner"`        |                                     | The wrapper is as large as its first child. The last child sits centered on the top corner at the inline end. |
| `data-layout-corner`          | `start` (default), `end`            | The block side: `end` is the bottom corner.                                                                   |
| `--ghost-layout-corner-inset` | A length or percentage, default `0` | Moves the last child toward the middle. `15%` puts it on the edge of a round avatar.                          |

- The wrapper holds exactly two children: the host, then the indicator.
- The indicator takes no pointer input. Where it covers the host, a press reaches
  the host. The part outside the host is not a target, and a press there reaches
  what is behind it. An indicator that is itself a control is not supported.
- It gets a 2px ring in `--ghost-surface-bg`, so a dot stays distinct on a photo.
- It takes no space, so it can overlap what is next to the wrapper by half its
  size. The app leaves room for it.
- A percentage in `--ghost-layout-corner-inset` is relative to the wrapper. Children
  reset the variable, so a corner inside a corner starts at `0`.
- `data-layout-gap` has no effect here. The attributes are typed where the other
  layout attributes are.
- This extends the
  [layout utilities decision](../plans/layout-primitives.md#decisions), which names
  three layouts that all read the gap scale. This one is a placement and has no gap.

### Behavior and evidence {#badge-0-9-0-evidence}

| Must hold                                                                                                                   | Would break it                                                                     | Evidence                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Each tone's dot has at least 3:1 against the surface, light and dark, in the four flagships                                 | A soft tint is used for the dot                                                    | Contrast check of the five fills. They measure between 6.1:1 and 17.9:1 today             |
| Slot text of a dot is read once and not shown; an empty dot adds nothing                                                    | "3 unread" is read from the button and again from the badge                        | Accessibility tree test for a dot with text, an empty dot and the example above           |
| The indicator is on the inline-end corner in both directions                                                                | It stays on the right in a right-to-left page                                      | Browser test of the center point, `dir` `ltr` and `rtl`, `start` and `end`, tolerance 1px |
| It works with themed and headless children                                                                                  | The themed badge's `display: contents` wrapper gets the position and nothing moves | The same test with a themed badge, a headless badge and a plain `span`                    |
| Where the indicator covers the host, a press activates the host                                                             | The badge covers the corner of the button                                          | Browser test that clicks a point where the badge lies over the button                     |
| The placement does not depend on whether `layout.css` is imported before or after the theme and the recipes of the children | A spinner or a tag keeps its own `position: relative` and is not placed            | Browser test in both import orders, with a badge, a spinner and an avatar                 |
| Without the new attributes nothing changes                                                                                  | An existing badge or layout moves                                                  | Wrapper unit test and the current screenshots                                             |

### Not added {#badge-not-added}

- **A remove button.** [`GhostTag`](/specs/tag) has it, with names and focus
  handling. A badge stays non-interactive.
- **A maximum count such as "99+".** The app writes the text.
- **`lg` and `info`.** See
  [Themed sizes and tones](../plans/themed-sizes-and-tones.md).
