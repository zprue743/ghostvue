---
schemaVersion: 1.0.0
component: GhostInlineAlert
components:
  - GhostInlineAlert
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the display components family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1210: https://github.com/zprue743/ghostvue/pull/1210. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-inline-alert.manifest.json
  - packages/themes/manifests/ghost-inline-alert.manifest.json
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

# GhostInlineAlert specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the display components family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

> **Amendment (approved 2026-12-26, implemented):** an `icon` slot, and a place
> for a close button. See
> [Icon and close button](#inline-alert-0-9-0-amendment).

## Purpose and user problems

`GhostInlineAlert` is inline contextual feedback for errors, warnings, and
recoverable failures near the content they describe. Immediate DataTable uses
include row-load failures, mutation failures, and retryable table errors shown
above or inside a table region. Sighted users see a compact title, message, and
optional action controls. Assistive technology reads the same copy in document
order, with `role="status"` or `role="alert"` only when the consumer opts in for
content that appears or updates after mount.

## Non-goals

- Global notification management, toasts, snackbars, or stacked notification
  lists. Use a future `GhostToast` / provider for transient global feedback.
- Dismissible chrome, auto-timeout, or swipe-to-dismiss. Consumers own removal
  with `v-if` and their own close buttons if needed.
- Fixed severity or status enums (`variant="error"`, `type="warning"`). Headless
  styling hooks and themed `tone` express color intent; meaning lives in slot
  copy.
- Replacing `GhostFieldError` inside `GhostField`. Field validation errors stay
  on the field primitive.
- `useControllableState` — there is no model.
- A parallel styling-hooks vocabulary beyond ADR 0004 (`data-part`, class,
  omitted-default `data-*` visual hooks).

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostInlineAlert` / `useGhostInlineAlert`:

| Prop           | Type                           | Default | Contract                                                                                                                                                                                                                                                     |
| -------------- | ------------------------------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `announce`     | `'off' \| 'status' \| 'alert'` | `'off'` | Live-region semantics. `off` is static feedback with no `role`. `status` sets `role="status"` (polite). `alert` sets `role="alert"` (assertive). Use `status`/`alert` only for copy that appears or changes after mount, not for always-present page chrome. |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6`   | `3`     | Level of the native heading wrapping the `#title` slot. Omitted `#title` skips the heading.                                                                                                                                                                  |
| `as`           | `GhostInlineAlertElement`      | `'div'` | Root element. Prefer `div` inside table cells; use `section` when the alert is a named landmark.                                                                                                                                                             |

```ts
type GhostInlineAlertElement = 'div' | 'section'
type GhostInlineAlertHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6
type GhostInlineAlertAnnounce = 'off' | 'status' | 'alert'
```

Named ESM exports: `GhostInlineAlert`, `useGhostInlineAlert`, and the types
above. Headless behavior lives in the composable; the SFC renders the root,
named slots, and part wrappers.

Native attributes and event listeners fall through to the root. Consumer
`class` is merged with `ghost-inline-alert`. The component's own root
attributes (`data-part`, `data-ghost-inline-alert`, the `role` set by
`announce`, and the generated `aria-labelledby`) are applied after fallthrough
attributes, so a consumer attribute with one of those names is replaced
whenever the component sets it. With `announce="off"` the component sets no
`role`, so a fallthrough `role` (for example `role="note"`) is kept.
`useGhostId('ghost-inline-alert-title')` supplies the title heading `id` when the
`#title` slot is rendered. When `#title` is present, `as` is `section`, and
`announce` is `off`, the root receives `aria-labelledby` pointing at that id.
Default `div` roots never get `aria-labelledby` (generic `div` has no nameable
role). When `announce` is `status` or `alert`, the root receives the matching
`role` and does not also use `aria-labelledby` on the same node.

### v-model contracts

There is no model. Visibility, copy, and live semantics are consumer-owned.

### Events, callbacks, slots, and exposed methods

| Slot      | Part element | Contract                                                                                          |
| --------- | ------------ | ------------------------------------------------------------------------------------------------- |
| `icon`    | `icon`       | Optional artwork before the title, hidden from assistive technology ([Icon](#inline-alert-icon)). |
| `title`   | `title`      | Optional short heading. Rendered as `h{headingLevel}` with generated `id`.                        |
| `message` | `message`    | Primary supporting copy. Rendered in a `<div>` so paragraphs and lists are valid.                 |
| `actions` | `actions`    | Optional action controls (e.g. `GhostButton`). Children remain focusable; the root is not.        |

A part is rendered whenever its slot is passed, whether or not the slot
renders anything. Make the slot itself conditional
(`<template v-if="..." #title>`) to drop a part; a passed `#title` that
renders nothing leaves an empty heading.

No default slot. In development, an alert that gets one logs
[GHOST290](../warnings.md#ghost290) once when it mounts. An alert that mounts with
neither `title` nor `message` logs [GHOST291](../warnings.md#ghost291), unless
`announce` makes it a live region without a `title` attribute, which may start
empty. No component-specific events. Template ref exposes:

- `element: HTMLElement | null` — the root host after mount.

### Themed `@ghostvue/themes` `GhostInlineAlert`

Wraps the unstyled component. Behavioral props pass through. Visual props:

| Prop      | Type                                                          | Default     | Contract                                                                                                                                                |
| --------- | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'ghost'`                   | `'soft'`    | Visual treatment (same set as `GhostBadge`).                                                                                                            |
| `tone`    | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `'neutral'` | Semantic color intent, independent of `variant`. Not a status enum. `success` and `warning` follow the [status tone amendment](#status-tone-amendment). |

Sets `data-themed` on the inner root (same pattern as `GhostEmptyState`). Sets
`data-variant` / `data-tone` when not the default so CSS can treat omitted hooks
as `soft` / `neutral`.

## State model

Stateless presentational markup. No `data-state`. Live behavior is entirely from
the `announce` prop and consumer mount timing.

### Loading, empty, disabled, read-only, and error states

None apply as component states. Consumers mount the alert when they have copy to
show. Loading indicators belong to `GhostSpinner` / `GhostSkeleton` siblings.

### Async behavior

The component performs no async work. For failures after fetch, consumers
typically mount the alert with `announce="alert"` or toggle `announce` when copy
appears. The primitive does not detect “after mount” automatically; misuse of
`announce` on static initial content is a consumer documentation issue.

## Consumer data

No data props and no mutation. Slot content is consumer-owned.

## Accessibility contract

### Semantics and relationships

DOM reading order: `#title`, `#message`, `#actions`.

The title uses a native heading when the slot is present. Message copy is
ordinary text in a `div` with `data-part="message"`.

When `announce` is `off`, the root has no live-region `role`. With `#title` and
`as="section"`, `aria-labelledby` names the section.

When `announce` is `status`, the root is `role="status"` (implicit `aria-live="polite"`).
When `announce` is `alert`, the root is `role="alert"` (implicit `aria-live="assertive"`).

Choose `status` for recoverable or informational updates; choose `alert` for
urgent errors that need immediate attention. Do not set `announce` to `status` or
`alert` for copy that is present in the initial HTML with no later change unless
the surrounding workflow intentionally wants a mount announcement.

Interactive controls live only in `#actions`. They are not part of the root
accessible name unless named normally as buttons or links.

### Keyboard interaction

No root key handling. `#actions` children keep normal tab order.

### Focus behavior

The root is not focusable. Actions remain focusable when present.

### Assistive technology expectations

Static alerts (`announce="off"`) are read in document order like surrounding
content. Live alerts announce their subtree when inserted or when the root
`role` changes from a non-live configuration to `status`/`alert` as supported by
the platform. ARIA does not guarantee an announcement for a live region that
is inserted together with its content; `alert` is widely announced on
insertion, `status` less consistently, and no assistive-technology review is
recorded for this component yet. The component does not move focus when an
alert appears.

## Rendering and customization

Slots and fallthrough attributes are the headless customization API. Stable
hooks:

- class `ghost-inline-alert`
- `data-part="root"` on the host
- `data-part="icon" | "title" | "message" | "actions"` on slot wrappers
- `data-ghost-inline-alert=""` on the root for instance queries
- no `data-state` at introduction
- themed: `data-themed` on the root, plus `data-variant` and `data-tone` when
  they are not the defaults (`soft` / `neutral`)

Themed recipe CSS applies under `.ghost-theme`, `.ghost-themed-scope`, or
`[data-themed]` on the root. Layout is inline-start block flow (not centered
like `GhostEmptyState`).

## Environment behavior

### SSR and hydration

Markup is deterministic from props and slot presence. Generated title ids come
from `useGhostId` and must match between server and client (covered by
`expectSsrHydration`). The exposed `element` is `null` until mount.

### Mobile and touch

No gestures. Action buttons inside `#actions` own touch target size when using
`GhostButton`.

## Performance

Constant-time render. No listeners or observers.

## Composition

`useGhostInlineAlert` owns root bindings. Unstyled `GhostInlineAlert` composes
`useGhostId`. Optional actions compose with `GhostButton`. No overlay or portal
primitives.

Machine-readable contracts:
`packages/vue/manifests/ghost-inline-alert.manifest.json` and
`packages/themes/manifests/ghost-inline-alert.manifest.json`.

## Test plan

- Vue unit tests: default markup, `announce` roles, section `aria-labelledby`
  only when `announce` is `off`, slots and part order, fallthrough, exposed
  `element`, composable contract, and SSR `renderToString`.
- SSR hydration: `expectSsrHydration` for title id stability.
- Compile-time tests for props and exposed ref.
- Integration tests for themed wrapper and theme CSS token wiring.
- Browser: axe on registered examples; live example with `announce="alert"` after
  interaction; action focus in `actions` slot.
- Visual baselines for registered examples via `pnpm test:visual:docker`.

## Documentation plan

`docs/components/inline-alert.md` with API reference, static vs live `announce`
guidance, DataTable failure patterns, themed props, accessibility notes, and
registered examples. Playground section mirroring headless and themed cases.

## Compatibility and release impact

Additive; minor Changesets for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

None blocking. GHO-38 remains undecided; this reuses existing `data-part` and
class hooks.

## Status tone amendment {#status-tone-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-02 by zprue743.** This amendment adds `success` and
> `warning` to the themed `tone`. It reuses the
> [Badge status-tone mapping](/specs/badge#props-and-configuration) and adds
> no tokens. The maintainer `zprue743` chose this tone set on 2026-12-01 and
> approved the amendment text on 2026-12-02. It is implemented in
> `@ghostvue/themes`, and the themed props table above includes both tones.

### Why status tones

An inline alert that reports a healthy or degraded state has no tone for it.
`accent` follows the brand color, so a "healthy" alert turns purple in Vibrant
and is close to `neutral` in Mono. `neutral` reads as inactive, so a
"degraded" alert looks like ordinary copy. `GhostBadge` already takes
`success` and `warning` for the same reason; an alert next to a badge should
be able to use the same tone.

### Proposed public API

Themed `GhostInlineAlert` in `@ghostvue/themes` only:

| Prop   | Type                                                          | Default     | Contract                                                            |
| ------ | ------------------------------------------------------------- | ----------- | ------------------------------------------------------------------- |
| `tone` | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `'neutral'` | Semantic color intent, independent of `variant`. Not a status enum. |

- `GhostInlineAlertTone` gains `success` and `warning`. The default stays
  `neutral` and still omits `data-tone`; the new tones render
  `data-tone="success"` and `data-tone="warning"`.
- `info` is not added. Informational copy keeps `neutral`, as on `GhostBadge`.
- `tone` stays a color intent. The title and message carry the meaning, and
  `announce` still decides live-region semantics; `tone` never sets a `role`.
- Headless `@ghostvue/vue` does not change: no prop, type, or manifest change.

### Token mapping

`accent`, `neutral`, and `danger` keep their action-tone colors. `success` and
`warning` read the existing status tokens, exactly as `GhostBadge` does, with
no new tokens and no per-component tokens. Text applies to the root, the
title, and the message:

| Variant   | Text                       | Fill                       | Border                         |
| --------- | -------------------------- | -------------------------- | ------------------------------ |
| `soft`    | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-border` |
| `outline` | `--ghost-status-<tone>-fg` | transparent                | `--ghost-status-<tone>-fg`     |
| `ghost`   | `--ghost-status-<tone>-fg` | transparent                | transparent                    |
| `solid`   | `--ghost-status-<tone>-bg` | `--ghost-status-<tone>-fg` | `--ghost-status-<tone>-fg`     |

`<tone>` is `success` or `warning`.

- **Title and message.** Both use the text color in the table. The `neutral`
  soft alert's muted message color is not used for status tones, because the
  required contrast pair is `status.<tone>.fg` on `status.<tone>.bg`.
- **Solid.** `solid` swaps the `fg` and `bg` pair, so it keeps the same ratio.
  There is no gradient fill: themes define gradients only for action tones.
- **Actions.** Transparent action controls in `#actions` (`outline` and
  `ghost` `GhostButton`) take the alert's text color in every variant. The
  recipe rule that does this matches `data-tone="danger"`, `success`, and
  `warning`, and every tone of the `solid` variant. Without it, those buttons
  would keep their default accent color, which can fall far below 3:1 on a solid
  fill. Filled action buttons keep their own tone.
- **Forced colors.** Unchanged: every tone resolves to `CanvasText` on
  `Canvas`.

### Accessibility

Roles, names, live-region behavior, keyboard, and focus do not change. Color
stays a supplementary encoding: the title and message still say what
happened.

### Implementation acceptance cases {#status-tone-acceptance-cases}

1. **Wrapper (unit).** `tone="success"` and `tone="warning"` render the
   matching `data-tone`; `neutral` and an omitted `tone` render none. A type
   test accepts both new tones and rejects `tone="info"`.
2. **Token wiring (integration).** The recipe maps each new tone and variant
   to the status tokens in the table, reads no action-tone token for them, and
   turns the solid gradient off.
3. **Contrast.** `pnpm contrast` keeps the `--ghost-status-success-*` and
   `--ghost-status-warning-*` text and fill pairs at WCAG 2 AA in light and
   dark for all four flagships (default, Calm, Vibrant, Mono). A browser check
   measures the rendered title and message text of each new tone in every
   variant, in light and dark, for the same four themes (at least 4.5:1).
4. **Transparent actions.** The existing danger-action contrast matrix in
   `tests/e2e/ghost-inline-alert.spec.ts` also covers `success` and `warning`.
   For each new tone, every alert variant (`solid`, `soft`, `outline`,
   `ghost`), `outline` and `ghost` action buttons, light and dark, and all four
   flagships, it requires the following. The button label is at least 4.5:1
   against the alert fill. The focus ring of the focused button is at least
   3:1. The `outline` button border is opaque and at least 3:1. The `ghost`
   button border stays transparent. A registered example or playground fixture
   provides one alert per new tone with a transparent action.
5. **Distinct tones in Mono.** In Mono, light and dark, a browser check renders
   `neutral`, `success`, `warning`, and `danger` soft alerts side by side and
   asserts that adjacent tones resolve to different text colors and fills.
6. **Defaults unchanged.** Existing tones, the `neutral` default, and the
   registered examples render as before.
7. **Manifests and API tables.** `pnpm manifests:write` records the tones in
   `packages/themes/manifests/ghost-inline-alert.manifest.json`, and
   `pnpm docs:api:write` updates the generated API table.

### Documentation plan

- `docs/components/inline-alert.md` explains which tone to pick (`success` for
  healthy or completed, `warning` for degraded or needs attention soon,
  `danger` for failures) and that `accent` does not mean success.
- One runnable example shows the status tones side by side.
- A `@ghostvue/themes` Changeset.

### Compatibility

Additive for `@ghostvue/themes` (minor Changeset). Existing tones, the
`neutral` default, and omitted-attribute behavior are unchanged, and
`@ghostvue/vue` is untouched. Removing a tone, or adding a tone not listed
here, requires compatibility review.

## Icon and close button {#inline-alert-0-9-0-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in
> [PR #1210](https://github.com/zprue743/ghostvue/pull/1210), design approval only. It is
> implemented. The manual screen reader checks are still open.

| Request                      | Answer                                                                 | Cost                                                                       |
| ---------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| An icon beside the text      | [Addition](#inline-alert-icon): an `icon` slot                         | 0.05 kB in `@ghostvue/vue`; 0.33 kB of CSS with the close button (gzipped) |
| A close button in the corner | [Theme style](#inline-alert-close) for a button the app already writes | See above                                                                  |

### Icon {#inline-alert-icon}

| Slot   | Contract                                                                                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `icon` | Decorative artwork before the title. Rendered in `data-part="icon"` with `aria-hidden="true"`, and only when the slot is used. No default icon for any tone. |

- The theme puts the icon in its own column at the inline start, level with the
  first line. Title, message and actions line up in the second column.
- The icon is always hidden from assistive technology, so it cannot be read twice.
  The title or the message says what the icon means.
- It is the first child of the root and takes the color of the title.
- An icon inside the `title` slot keeps working. The slot is for text that should
  not wrap under the icon.

### Close button {#inline-alert-close}

The app decides whether an alert is shown, so it already writes the button and
the `v-if`. What is missing is the place in the corner. The theme adds it for a
button in `actions` that has `data-part="close"`:

```vue
<GhostInlineAlert v-if="showNotice" tone="warning">
  <template #title>You have used 90% of your storage</template>
  <template #actions>
    <GhostButton size="sm" @click="upgrade">Upgrade</GhostButton>
    <GhostButton
      data-part="close"
      icon-only
      variant="ghost"
      size="sm"
      aria-label="Dismiss storage notice"
      @click="dismiss"
    >
      <GhostIcon :path="close" />
    </GhostButton>
  </template>
</GhostInlineAlert>
```

- The button is in the top corner at the inline end. The text does not run under
  it, and an alert with only a close button has no empty row for the actions.
- It stays last in reading and Tab order.
- **Fix that comes with it:** on `solid` alerts with the `accent` or `neutral` tone,
  transparent buttons in `actions` take the text color of the alert, as they already
  do for `danger`, `success` and `warning`. Today they keep their accent color, which
  has between 1:1 and 1.8:1 against the fill. This extends the
  "Actions" rule under [Token mapping](#token-mapping).
- The alert emits nothing and hides nothing. One press is one native `click`.
- Before the app removes the alert, it moves focus to a place that stays, as the
  shipped example does. The alert cannot know that place.

### Behavior and evidence {#inline-alert-0-9-0-evidence}

| Must hold                                                                             | Would break it                                    | Evidence                                                                                                    |
| ------------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Without the slot and the attribute, markup and look are unchanged                     | An empty icon column moves the text               | Vue test of the markup and the current screenshots                                                          |
| The icon is not read, in all three `announce` modes                                   | `role="alert"` reads "warning triangle" first     | Accessibility tree test with a named icon in the slot                                                       |
| Close works with Enter, Space, click and touch, once each                             | The button also submits the form around the alert | Browser test that counts events, inside a form                                                              |
| The close button and the text never overlap, at 320px, at 200% text size and in `rtl` | A long title runs under the button                | Browser test of the bounding boxes                                                                          |
| The close button has 3:1 for its mark and focus ring on every tone and variant        | It is invisible on a solid accent alert, as today | The existing transparent action contrast matrix, extended to `accent` and `neutral` and to the close button |

### Not added {#inline-alert-not-added}

- **A `closable` prop, a `close` event and a built-in label.** They would add a
  button, a message and an event to every app that uses alerts, to replace one
  `GhostButton`.
- **Default icons per tone.** The library ships no artwork beyond its few marks
  ([icon strategy](../adr/0013-icon-strategy.md)).
- **Closing by itself after a time.** That is [`GhostToast`](/specs/toast).
