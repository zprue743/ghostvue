---
schemaVersion: 1.0.0
component: GhostCollapsible
components:
  - GhostCollapsible
  - GhostCollapsibleTrigger
  - GhostCollapsibleContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the disclosure and navigation family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 amendment on 2026-12-26, as written in PR #1212: https://github.com/zprue743/ghostvue/pull/1212. Design approval only. On 2026-12-31 zprue743 approved the default disclosure mark amendment, as written in PR #1457: https://github.com/zprue743/ghostvue/pull/1457. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-collapsible.manifest.json
  - packages/vue/manifests/ghost-collapsible-trigger.manifest.json
  - packages/vue/manifests/ghost-collapsible-content.manifest.json
  - packages/themes/manifests/ghost-collapsible.manifest.json
  - packages/themes/manifests/ghost-collapsible-content.manifest.json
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
unresolvedQuestions:
  - question: '`GhostCollapsibleTrigger` drops a consumer `role` on the default `<button>` host and on a component host; only a non-button string host honors it. Forward it on every host, or keep the restriction as the documented contract.'
    blocking: false
    reviewer: zprue743
---

# GhostCollapsible specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the disclosure and navigation family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The approved amendment below is unchanged.

> **Amendment (approved 2026-12-03):** a `variant` prop on the themed
> `GhostCollapsibleContent` is recorded in the
> [Content variant amendment](#content-variant-amendment). The maintainer
> @zprue743 approved it in PR review on 2026-12-03.

> **Amendment (approved 2026-12-26):** focus that survives closing and an opt-in `lazy`
> prop, both implemented, are specified in the [Panel content and focus amendment](#panel-content-amendment).

> **Amendment (approved 2026-12-31 for 0.12.0, implemented):** a default disclosure mark, and one edge when open. See
> [Default disclosure mark](#default-mark-amendment).

## Purpose and user problems

`GhostCollapsible` is an accessible **disclosure** primitive: a trigger control
expands or collapses associated content in place. Immediate consumers include
DataTable expandable rows and grouped table sections where content must stay in
document order, not float or trap focus.

The component composes `useControllableState` and `useGhostId` so applications
get controlled/uncontrolled open state, deterministic `id` / `aria-controls`
relationships, and SSR-stable markup without reimplementing disclosure wiring.

## Non-goals

- Accordion coordination (only one open panel or arrow-key navigation between
  headers). That belongs to `GhostAccordion`, which is built on
  `GhostCollapsible` (see the [accordion specification](/specs/accordion)).
- Floating overlays, portaling, focus trapping, or modal semantics (`GhostPopover`,
  `GhostDialog`).
- DataTable row expansion state machines or server-driven lazy load. Consumers
  own data; this primitive only toggles visibility.
- Built-in heading styles, chevron icons in headless `@ghostvue/vue`, or animation
  presets beyond optional theme CSS driven by `data-state` and
  `prefers-reduced-motion`. The themed trigger has a
  [default mark](#default-mark-amendment).

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostCollapsible` (root state and context provider; renderless)
- `GhostCollapsibleTrigger` (disclosure button)
- `GhostCollapsibleContent` (in-flow panel hidden when collapsed)
- `useGhostCollapsible` (composable with reactive open state, controls, and IDs)
- Types: `GhostCollapsibleProps`, `GhostCollapsibleSlotProps`,
  `GhostCollapsibleTriggerElement`, `GhostCollapsibleTriggerProps`,
  `GhostCollapsibleTriggerExposed`, `GhostCollapsibleContentElement`,
  `GhostCollapsibleContentProps`, `GhostCollapsibleContentExposed`,
  `UseGhostCollapsibleOptions`, `UseGhostCollapsibleReturn`,
  `GhostCollapsibleContext`

Themed exports from `@ghostvue/themes`:

- `GhostCollapsible`, `GhostCollapsibleTrigger`, `GhostCollapsibleContent`
  (plus re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostCollapsible` (root)

| Prop          | Type                   | Default     | Contract                                                                |
| ------------- | ---------------------- | ----------- | ----------------------------------------------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode.                      |
| `defaultOpen` | `boolean`              | `false`     | Initial open state in uncontrolled mode.                                |
| `disabled`    | `boolean`              | `false`     | When `true`, the trigger cannot toggle open state (root-level disable). |

#### `GhostCollapsibleTrigger`

| Prop       | Type                                                     | Default    | Contract                                                                                                                                                                                                                              |
| ---------- | -------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostCollapsibleTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                                                                                                                                                 |
| `disabled` | `boolean`                                                | `false`    | Prevents toggling when `true` or when the root is `disabled`. A `<button>` host gets native `disabled`, a component host gets a `disabled` prop, and any other host gets `aria-disabled="true"` and loses its default `tabindex="0"`. |

#### `GhostCollapsibleContent`

| Prop               | Type                                                     | Default | Contract                                                                                                      |
| ------------------ | -------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `as`               | `GhostCollapsibleContentElement` (`Component \| string`) | `'div'` | Element tag or component for the panel.                                                                       |
| `disableAnimation` | `boolean`                                                | `false` | When `true`, sets `data-animation="off"` so theme height transitions are skipped even when motion is allowed. |
| `lazy`             | `boolean`                                                | `false` | Creates the slot content on first open. See [`lazy`](#collapsible-lazy).                                      |

Native attributes and listeners fall through to the element that
`GhostCollapsibleTrigger` and `GhostCollapsibleContent` render, with these
component-owned exceptions:

- `GhostCollapsible` is renderless (it renders only its slot), so it has no
  element. Attributes passed to it are dropped, and Vue warns about them in
  development. Put `class`, `id`, and similar attributes on a wrapper element
  or on the parts.
- Trigger: `aria-expanded`, `aria-controls`, `data-part`, and `data-state`
  are always set by the component. A consumer `id` is used and becomes the
  panel's `aria-labelledby` target. `type` is honored on a `<button>` or
  component host. `tabindex` is kept on every host. `role` is honored only on a
  non-button element host; on the default `<button>` and on a component host it
  is dropped (see [Open architectural questions](#open-architectural-questions)).
  Consumer `click` and `keydown` listeners are called by the trigger, not
  attached natively (see the disabled rules below).
- Content: `data-part` and `data-state` are always set by the component. A
  consumer `id` is used and becomes the trigger's `aria-controls` target. A
  consumer `hidden` attribute is ignored: the component owns `hidden`.

### v-model contracts

`GhostCollapsible` owns `open` via `useControllableState`:

- When `open` is `undefined` (omitted), internal state starts at `defaultOpen`
  and updates on user toggles while still emitting `update:open`.
- When `open` is `boolean`, `update:open` is emitted and the consumer owns the
  state update. A parent that ignores the event keeps the panel as it was.

### Events, callbacks, slots, and exposed methods

- `GhostCollapsible` emits `update:open` with `[open: boolean]`.
- `GhostCollapsible` default slot receives `{ open: boolean, toggle: () => void }`.
  `toggle` flips the state unconditionally; custom UI that calls it owns the
  `disabled` check.
- `GhostCollapsibleTrigger` and `GhostCollapsibleContent` expose
  `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`.
  The themed wrappers forward the same members. `GhostCollapsible` exposes
  nothing.
- `useGhostCollapsible({ open, defaultOpen, onOpenChange })` returns
  `{ isOpen, open(), close(), toggle(), triggerId, contentId }` for custom
  markup. `open()` and `close()` do nothing when the state already matches.
  It does not know about `disabled`.

## State model

- Two binary states: `'closed'` and `'open'`.
- `GhostCollapsibleContent` stays mounted in document order. When closed it uses
  the native `hidden` attribute (not `v-if`) so layout identity is stable for
  tables and SSR.
- **When `hidden` is set.** A headless panel gets `hidden` in the same update
  that closes it. A themed panel (one that carries `data-themed` or sits
  under `.ghost-theme` / `.ghost-themed-scope`) with motion allowed keeps
  `data-state="closed"` without `hidden` until its height transition ends,
  or for at most 400 ms, so the theme can animate the close. During that
  time the closing content is still in the accessibility tree and its
  controls can still take focus. `disableAnimation`, `data-animation="off"`,
  and `prefers-reduced-motion: reduce` set `hidden` at once. Opening always
  removes `hidden` at once.
- `data-state="open" | "closed"` is set on trigger and content.
- `data-animation="off"` is set on content when `disableAnimation` is `true`.

### Loading, empty, disabled, read-only, and error states

`GhostCollapsibleTrigger` honors root and local `disabled`. Disabled triggers
ignore click and disclosure keyboard activation, and consumer `click` /
`keydown` listeners are not called while disabled. A consumer listener that
calls `preventDefault()` cancels the toggle. `disabled` blocks only the
trigger: a disabled collapsible keeps its current state, and a controlled
`open`, the slot `toggle`, and the composable still change it.

## Consumer data

`GhostCollapsible` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows
[WAI-ARIA APG Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/):

### Semantics and relationships

- `GhostCollapsibleTrigger` renders `type="button"` (when `as="button"`),
  `id` (from `useGhostId`, overridable by consumer `id`), `aria-expanded="true" |
"false"`, `aria-controls="<contentId>"`, `data-part="trigger"`, and
  `data-state="open" | "closed"`. No `aria-haspopup`.
- `GhostCollapsibleContent` renders `id` (matching `aria-controls`), `hidden`
  when closed, `data-part="content"`, `data-state="open" | "closed"`, and
  `aria-labelledby="<triggerId>"` by default unless the consumer provides
  `aria-label` or `aria-labelledby`. The default `aria-labelledby` is set
  only while a `GhostCollapsibleTrigger` is mounted in the same root. The
  panel has no role of its own.
- The trigger's `aria-controls` always names the content id, so render a
  `GhostCollapsibleContent` in the same root; without one the reference
  points at no element.

### Keyboard interaction

- **Trigger (button host):** native `Enter` and `Space` toggle (no extra handler
  required on `<button>`).
- **Trigger (non-button host with `role="button"`):** `Enter` and `Space` toggle
  on `keydown` unless disabled or default-prevented on a consumer handler. The
  trigger prevents the key's default action so `Space` does not scroll. A
  non-button host gets `role="button"` unless the consumer passes `role`, and
  `tabindex="0"` unless the consumer passes `tabindex`. While disabled it
  loses the default `tabindex` (a consumer `tabindex` is kept) and the keys
  do nothing.
- **Trigger (anchor with `href`):** `Enter` is left to the native link
  activation, whose `click` toggles; `Space` toggles from the handler.
- **Component host (`as` is a component):** when the component renders a
  `<button>` (for example `GhostButton`), native activation applies;
  otherwise the trigger handles `Enter` and `Space` as above. The trigger does
  not add `role` or `tabindex` to a component host, but it passes on a consumer
  `tabindex`.
- **Content:** no roving keys; focus moves normally through focusable descendants
  when the panel is open and visible.

### Focus behavior

- Toggling does not move focus into content automatically (disclosure pattern).
- Focus remains on the trigger unless the consumer moves it.
- When the panel closes while focus is inside it, focus moves to the trigger
  instead of being lost. See [the rules](#collapsible-close-focus).

### Assistive technology expectations

- Collapsed content is removed from the accessibility tree via `hidden` and
  hidden from sighted users via `display: none` from the user agent or theme CSS.

## Rendering and customization

- Headless parts use classes `ghost-collapsible-trigger` and
  `ghost-collapsible-content` for theme recipes. A consumer `class` is merged
  with them.
- Theme CSS animates open/close using `data-state` and semantic
  `--ghost-motion-*` tokens, only under
  `@media (prefers-reduced-motion: no-preference)`.
- **Theme opt-in.** The collapsible recipe applies under `.ghost-theme` or
  `.ghost-themed-scope`, or to a part that carries `data-themed`. The themed
  `GhostCollapsibleTrigger` and `GhostCollapsibleContent` wrappers do not add
  `data-themed` themselves (the themed accordion parts do), so outside a
  theme host the consumer adds `data-themed` to each part, as the themed
  examples do.
- **Animation shell.** When the content carries `data-themed` and its host is
  a block element (`div`, `section`, `article`, `aside`, `nav`, `main`,
  `header`, `footer`) or a component, the slot is wrapped in one
  `<div data-part="content-inner">` that the theme uses for the
  `grid-template-rows` transition. List and other hosts (`ul`, `ol`, `dl`)
  get no shell, and the theme animates `block-size` where the browser
  supports `interpolate-size`. A headless panel never renders the shell.

## Environment behavior

### SSR and hydration

- Deterministic `id` values from `useGhostId` populate `aria-controls` on the
  server.
- Closed collapsibles render the content node with `hidden` in SSR HTML.
- No `window` / `document` access during setup of root state or IDs.

### Mobile and touch

- Trigger uses native click activation; no custom gestures.

## Performance

- Content remains one DOM subtree; toggling only flips `hidden`, `data-state`,
  and ARIA state. A themed close adds one `transitionend` listener and one
  timer, both removed when the close ends or the panel unmounts.

## Composition

- Reuses `useControllableState`, `useGhostId`, and the `as` + `inheritAttrs:
false` attribute-splitting pattern from `GhostPopover` / `GhostDialog` triggers.

## Test plan

- Vue: uncontrolled and controlled `open`, `disabled` on root and trigger,
  `aria-expanded` / `aria-controls` / `hidden`, SSR render, cleanup on unmount,
  exposed `element` / `focus` / `blur`.
- Browser: `Enter` / `Space` toggle on the headless and themed triggers with
  focus kept on the trigger (`ghost-collapsible-keyboard.spec.ts`, mapped to
  both keys in the manifest), axe on examples, playground disclosure
  exercise, the deferred `hidden` on a themed close, and the plain variant
  (`ghost-collapsible.spec.ts`). Non-button host keys are covered by the Vue
  tests.
- Integration: themed wrappers and SSR hydration of a closed collapsible.
- Type: checked through `pnpm typecheck` and the typed examples. There is no
  dedicated consumer type fixture for the collapsible yet.

## Documentation plan

- API reference (`docs/components/collapsible.md`), basic and themed examples, and
  playground `CollapsibleReference` with unique copy.

## Compatibility and release impact

New minor export from `@ghostvue/vue` and `@ghostvue/themes`. Requires Changeset.

## Open architectural questions

None for the minimal disclosure scope; accordion coordination is explicitly
out of scope and lives in `GhostAccordion`.

One point is recorded in the frontmatter as non-blocking: the trigger drops
a consumer `role` on the default `<button>` host and on a component host. The
options are to forward it on every host (the public API standard's default for
native attributes) or to keep the restriction as written above. The same
question about `tabindex` is settled: every host keeps it, so a widget that
manages focus itself can take the trigger out of the tab order.

## Content variant amendment {#content-variant-amendment}

> [!IMPORTANT]
> **Maintainer decision recorded 2026-12-01; spec amendment approved by
> @zprue743 on 2026-12-03.** Themed `GhostCollapsibleContent` and `GhostTabsContent` take the
> same `variant` prop with the same values. This section records it for
> `GhostCollapsibleContent`; the [tabs spec](/specs/tabs#content-variant-amendment) carries the
> matching amendment.

### Why a variant

The themed panel draws a hairline border (open at the top, under its trigger), rounded lower corners, and inset padding. Placed inside another framed surface, such as a `GhostCard` or a code
block, the panel draws a second border and inset padding inside the first.
There is no supported way to turn that frame off.

### Public API

Themed `GhostCollapsibleContent` in `@ghostvue/themes` only:

| Prop      | Type                  | Default    | Contract                                                                                              |
| --------- | --------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| `variant` | `'framed' \| 'plain'` | `'framed'` | `framed` is today's panel. `plain` removes the panel's border, corner radius, background and padding. |

- The union is exported as `GhostCollapsibleContentVariant`, following `GhostInlineAlertVariant`
  and `GhostBadgeVariant`.
- The wrapper renders `data-variant="plain"` on the panel and omits
  `data-variant` for `framed`, as `GhostInlineAlert` and `GhostBadge` omit
  their default. The wrapper consumes `variant`, so it never reaches the DOM
  as a `variant` attribute.
- `data-variant="plain"` on the `ghost-collapsible-content` panel is the styling hook, under the same
  `.ghost-theme`, `.ghost-themed-scope`, or `[data-themed]` scopes as the
  framed recipe.
- Headless `@ghostvue/vue` does not change: no prop, type, or manifest change.
  `GhostCollapsible` and `GhostCollapsibleTrigger` take no `variant`. Accordion content is out of scope.

### Styling contract

- **Removed by `plain`:** border, border radius, background, and padding on
  the panel, including the inner animation shell's padding.
- **Kept:** text color and type, `data-state`, the `grid-template-rows` and `block-size` height transitions, the deferred `hidden` on close, `disableAnimation`, and `prefers-reduced-motion` handling. The trigger keeps its own frame.
- **Tokens only.** The plain rules reset properties to `0` or `transparent`
  and add no literal sizes or colors.

### Accessibility and motion

Roles, names, states, keyboard, and focus order do not change. The plain panel opens and closes with the same transition and `hidden` timing as the framed one. Because it has no inset padding, it clips with `overflow: clip` and an `overflow-clip-margin` of the focus ring width plus offset, so a focus ring on a control at the panel edge stays visible where the engine supports `overflow-clip-margin`; elsewhere it clips at the edge.

### Implementation acceptance cases

1. **Wrapper (integration).** Omitting `variant` and `variant="framed"`
   render no `data-variant`; `variant="plain"` renders `data-variant="plain"`;
   no `variant` attribute reaches the DOM.
2. **Computed styles (browser).** In a themed host, a plain open panel has zero border width, zero radius, a transparent background, and zero padding on the panel and its inner shell; a framed panel keeps its border and padding. With motion allowed, closing a plain panel still defers `hidden` until the transition ends.
3. **Example and baseline.** `collapsible/build-output` shows the plain panel inside a
   `GhostCard` and has visual baselines in light and dark.
4. **Manifests and API tables.** The themed manifest `packages/themes/manifests/ghost-collapsible-content.manifest.json` records the
   prop, and `pnpm docs:api:write` updates the table on `docs/components/collapsible.md`.

### Compatibility

Additive. The default stays `framed`, so existing panels render as before. A
`variant` attribute passed to the themed panel today falls through to the DOM
and has no effect; after the change it is a typed prop. Minor Changeset for
`@ghostvue/themes`.

## Panel content and focus amendment {#panel-content-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for `0.9.0`**, as written in [PR #1212](https://github.com/zprue743/ghostvue/pull/1212). Design approval only. Implemented. One fix and one opt-in prop, both on `GhostCollapsibleContent`. `GhostAccordion` gets them through the same part.

### Fix: closing keeps focus {#collapsible-close-focus}

A "Show less" button inside the panel is a common way to close it. Today the panel is hidden
with the focus still in it, and the browser drops the focus to the page. A keyboard user
starts again from the top. This was reproduced in Chromium, Firefox and WebKit with the slot
`toggle` and the shipped parts.

- When the panel closes while focus is inside it, focus moves to the trigger of the same
  collapsible, in the update that closes it. A themed panel does not wait for its closing
  transition.
- It does not matter who closed the panel: the slot `toggle`, a controlled `open`, or an
  accordion that opened another item.
- The browser may scroll the trigger into view. After a long panel that is what the user
  needs.
- Focus that is anywhere else is never moved. An app that focuses something itself after the
  update keeps its choice.
- If there is no trigger, or it is disabled, nothing changes.
- **Two approved parts are built on this panel.** `GhostReasoning` still never closes over focus
  by itself, and `GhostToolCall` never moves focus for a new state. When the app closes one of
  them from code while focus is in its content, focus now moves to its button instead of being
  lost. ["The component never moves focus"](/specs/reasoning#focus-behavior) and
  [T8, "nothing else moves focus"](/specs/tool-call#focus-behavior) have this exception.
- Where focus is counts from before the update, so a panel whose content is under `v-if` and
  disappears with the close is covered too.
- A focused element in a portal, such as a menu opened from the panel, is not inside the
  panel and is left alone.

### `lazy` {#collapsible-lazy}

| Part                      | Prop   | Type      | Default | Contract                                                                            |
| ------------------------- | ------ | --------- | ------- | ----------------------------------------------------------------------------------- |
| `GhostCollapsibleContent` | `lazy` | `boolean` | `false` | Creates the panel's slot content when the panel is first opened, and then keeps it. |

The rules are those of [`lazy` on `GhostTabsContent`](/specs/tabs#tabs-lazy): the panel
element, its `id` and its relationships are always rendered, content is created once and in
the update that opens the panel, and the server renders it only for a panel that starts open.
The opening transition runs with the content already in place.

Use it for long lists of rows with heavy details. Leave it off for text that search engines
should read, such as an FAQ, because closed content is then missing from the server's HTML.
To destroy content on close, put `v-if="open"` on it with the root's slot prop. A themed
panel then empties at the start of its closing transition.

### Not now {#collapsible-not-now}

| Request                       | Why not, and what to use                                                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| A prop that unmounts on close | `v-if` on the content does it with the slot prop that exists.                                       |
| Loading and error states      | Fetching belongs to the app. It can start on `update:open` and show its own state inside the panel. |

### Tests {#panel-content-tests}

| Must hold                                                                     | Broken if                                                                          | Evidence                                                                                                            |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Closing from inside moves focus to the trigger                                | `document.activeElement` is `body` after "Show less"                               | Browser test in all three engines: themed and headless, motion on and off, controlled and not, content under `v-if` |
| Focus elsewhere stays                                                         | An app's own focus call, or a field outside, loses focus                           | Vue test: focus outside, focus moved after `nextTick`, disabled trigger, no trigger                                 |
| Lazy content is created on first open and kept                                | It mounts early, twice, or loses typed text                                        | Vue test that counts mounts                                                                                         |
| `aria-controls` always names an element                                       | The closed lazy panel is missing                                                   | Vue test and axe                                                                                                    |
| Server and client agree                                                       | Hydration mismatch for an open or a closed lazy panel                              | SSR test                                                                                                            |
| `GhostReasoning` and `GhostToolCall` move focus only when the app closes them | Finishing an answer or a new tool state moves focus, or closing from code loses it | Existing tests, unchanged, and one new case for each                                                                |

### Compatibility and size {#panel-content-compatibility}

A patch Changeset for the fix and a minor one for `lazy`, on `@ghostvue/vue` and
`@ghostvue/themes`. The fix changes focus only where it was lost before. Estimate: about
80 B gzip for the fix and 50 B for `lazy`, in `GhostCollapsibleContent` and the parts built
on it.

## Default disclosure mark (approved) {#default-mark-amendment}

> [!IMPORTANT]
> **Approved 2026-12-31 for 0.12.0** by @zprue743 in
> [PR #1457](https://github.com/zprue743/ghostvue/pull/1457), and implemented.
> Where the text above differs, this section replaces it.

A themed trigger is a bordered row of text. Nothing shows that it opens something. The accordion had the
same gap and got a [default mark](/specs/accordion). This gives the themed
`GhostCollapsibleTrigger` the same one, and narrows the non-goal "chevron icons" in
[Non-goals](#non-goals) to headless `@ghostvue/vue`.

- The chevron of the accordion at the end edge, painted in CSS. It points down when closed and turns when open. With
  reduced motion it changes without turning.
- **Replace.** A direct child with `data-part="expand-indicator"` removes the default mark.
- A trigger whose `as` renders another themed control, such as `GhostButton`, gets no mark.
- **One edge.** When the panel is open, framed, and the next sibling of its trigger, the two share one border:
  no rounded corners and no double line where they meet. Any other layout looks as it does today.
- The mark has no text and no role. `aria-expanded` still tells the state.

| Must hold                                                                   | Would break it                          | Evidence                                    |
| --------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------- |
| A trigger with its own mark shows one mark                                  | Two chevrons                            | Browser test with a direct child            |
| Reasoning, tool call and other parts built on the collapsible keep one mark | A second chevron in the tool call       | Their screenshots, unchanged                |
| The name of the trigger is the same                                         | A character in `content` joins the name | Browser test by role and name               |
| The mark shows in forced colors and does not turn with reduced motion       | A background that forced colors drop    | Screenshots, browser test of the transition |
| A `plain` panel gets no edge                                                | Plain panels are framed again           | Existing screenshot of the variant          |

**Compatibility.** Minor for `@ghostvue/themes`. An app that draws its own mark sees two until it adds the attribute.
