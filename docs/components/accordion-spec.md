---
schemaVersion: 1.0.0
component: GhostAccordion
components:
  - GhostAccordion
  - GhostAccordionItem
  - GhostAccordionTrigger
  - GhostAccordionContent
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the disclosure and navigation family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-accordion.manifest.json
  - packages/vue/manifests/ghost-accordion-item.manifest.json
  - packages/vue/manifests/ghost-accordion-trigger.manifest.json
  - packages/vue/manifests/ghost-accordion-content.manifest.json
  - packages/themes/manifests/ghost-accordion.manifest.json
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
    applicable: false
    reason: 'No dedicated section: items are consumer-authored slot children with no data-driven collection or virtualization, and the spec sets no budget beyond ordinary rendering.'
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions:
  - question: 'A disabled item whose trigger renders a non-button element (`as="div"`) loses its tabindex but stays in the arrow-key sequence, so ArrowDown / ArrowUp / Home / End cannot move focus past it and the root `focus()` does nothing when it is first. Fix: skip `aria-disabled` triggers that have no tabindex. The locked open trigger must stay in the sequence.'
    blocking: false
    reviewer: zprue743
  - question: 'The themed `GhostAccordion` and `GhostAccordionContent` wrappers do not forward `element` / `focus` / `blur`, although the themed manifest lists `element`. Forward them like the themed trigger does, or correct the manifest.'
    blocking: false
    reviewer: zprue743
---

# GhostAccordion specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the disclosure and navigation family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The [default disclosure mark amendment](#default-disclosure-mark-amendment)
was approved separately.

## Purpose and user problems

`GhostAccordion` coordinates multiple in-flow disclosure panels so only one (or
a chosen set) stays expanded at a time. Settings sections, FAQ lists, and filter
groups need APG-correct accordion headers, predictable single vs multiple
expansion, and arrow-key movement between section triggers without reimplementing
`useControllableState` or duplicating `GhostCollapsible` open/close logic.

The component composes `GhostCollapsible`, `useControllableState`, and
`useGhostId`, so applications get controlled/uncontrolled expansion values, heading-wrapped
triggers, and SSR-stable relationships.

## Non-goals

- Standalone disclosure without accordion coordination (`GhostCollapsible`).
- Floating overlays, focus trapping, or modal semantics.
- Built-in chevron icons in headless `@ghostvue/vue`, drag-and-drop reorder,
  or lazy panel loading. The themed trigger's default mark is specified in the
  approved [disclosure mark amendment](#default-disclosure-mark-amendment).
- A separate styling-hooks ADR contract.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostAccordion` (root state and optional header keydown delegation)
- `GhostAccordionItem` (per-panel `GhostCollapsible` wiring)
- `GhostAccordionTrigger` (heading-wrapped disclosure trigger)
- `GhostAccordionContent` (in-flow panel)
- `useGhostAccordion` (composable for expansion state: returns `modelValue`,
  `type`, `collapsible`, `isItemOpen(value)`, and `setItemOpen(value, open)`)
- Types: `GhostAccordionProps`, `GhostAccordionItemProps`,
  `GhostAccordionTriggerProps`, `GhostAccordionContentProps`,
  `GhostAccordionType`, `GhostAccordionValue`, `GhostAccordionHeadingLevel`,
  `GhostAccordionTriggerElement`, `GhostAccordionContentElement`,
  `GhostAccordionExposed`, `GhostAccordionTriggerExposed`,
  `GhostAccordionContentExposed`, `UseGhostAccordionOptions`, and
  `UseGhostAccordionReturn`

Themed exports from `@ghostvue/themes`:

- `GhostAccordion`, `GhostAccordionItem`, `GhostAccordionTrigger`,
  `GhostAccordionContent` (plus re-exported types and styles via `default.css`)

### Props and configuration

#### `GhostAccordion` (root)

| Prop           | Type                              | Default     | Contract                                                                    |
| -------------- | --------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `type`         | `'single' \| 'multiple'`          | `'single'`  | Single allows at most one open item; multiple allows many.                  |
| `collapsible`  | `boolean`                         | `false`     | When `type` is `single`, allows closing the open item so none are expanded. |
| `modelValue`   | `string \| string[] \| undefined` | `undefined` | Controlled expansion. Omit for uncontrolled. Shape depends on `type`.       |
| `defaultValue` | `string \| string[] \| undefined` | `undefined` | Initial expansion in uncontrolled mode.                                     |
| `headingLevel` | `1 \| 2 \| 3 \| 4 \| 5 \| 6`      | `3`         | Heading element wrapping each trigger (`h1`–`h6`).                          |
| `disabled`     | `boolean`                         | `false`     | Disables toggling on all items (root-level disable).                        |

#### `GhostAccordionItem`

| Prop       | Type      | Default  | Contract                                          |
| ---------- | --------- | -------- | ------------------------------------------------- |
| `value`    | `string`  | required | Stable id for this panel.                         |
| `disabled` | `boolean` | `false`  | Prevents toggling; combines with root `disabled`. |

`value` must be unique within the accordion and must not change after mount:
the trigger reads it once, so a later change is not tracked.

#### `GhostAccordionTrigger`

| Prop | Type                           | Default    | Contract                                |
| ---- | ------------------------------ | ---------- | --------------------------------------- |
| `as` | `GhostAccordionTriggerElement` | `'button'` | Forwarded to `GhostCollapsibleTrigger`. |

#### `GhostAccordionContent`

| Prop               | Type                           | Default | Contract                                |
| ------------------ | ------------------------------ | ------- | --------------------------------------- |
| `as`               | `GhostAccordionContentElement` | `'div'` | Forwarded to `GhostCollapsibleContent`. |
| `disableAnimation` | `boolean`                      | `false` | Forwarded to `GhostCollapsibleContent`. |

Native attributes fall through to the accordion root `div`, the item `div`,
the trigger control (not its heading wrapper), and the content panel. The
trigger and content follow the `GhostCollapsible` part rules for the
attributes they own (see the
[collapsible specification](/specs/collapsible#props-and-configuration)).

### v-model contracts

`GhostAccordion` owns `modelValue` via `useControllableState`:

- **`type="single"`:** `modelValue` is `string | undefined`. `undefined` means no
  panel is open (only when `collapsible` is `true`, or initially uncontrolled with
  no `defaultValue`).
- **`type="multiple"`:** `modelValue` is `string[]`. An empty array means none open.
  Each change emits a new array; the consumer's array is never mutated.
- A value whose shape does not match `type` is read leniently, not rejected:
  in `multiple` mode a string counts as a one-item array, and in `single`
  mode an array opens nothing.

Emits `update:modelValue` on every expansion change. A controlled parent that
ignores the event keeps the previous expansion. Items wire `GhostCollapsible`
in controlled mode from the root value. Activating the open item in `single`
mode without `collapsible` emits nothing.

### Events, callbacks, slots, and exposed methods

- `GhostAccordion` emits `update:modelValue` with
  `[value: string | string[] | undefined]`. `undefined` is emitted when the
  open item closes in `single` mode with `collapsible`.
- Default slots on all parts are presentational and take no slot props.
- `GhostAccordionTrigger` and `GhostAccordionContent` expose
  `{ element, focus, blur }` via the underlying collapsible parts.
- `GhostAccordion` exposes `{ element, focus, blur }`. `element` is the root
  `div`; `focus(options?)` focuses the first direct trigger that is not
  natively disabled; `blur()` blurs the root element only, so it does not
  remove focus from a trigger.
- Themed wrappers: the themed `GhostAccordionTrigger` forwards
  `{ element, focus, blur }`. The themed `GhostAccordion` root and
  `GhostAccordionContent` do not forward exposed members yet (see
  [Open architectural questions](#open-architectural-questions)); use the
  headless parts when a template ref needs them.

## State model

- Each item is open or closed. Root value coordinates which item(s) are open.
- `GhostAccordionItem` renders `GhostCollapsible` with controlled `:open` derived
  from the root and forwards `update:open` to the root coordinator.
- `data-state="open" | "closed"` comes from `GhostCollapsible` parts.
- `data-ghost-accordion-value` is set on items for testing.

### Disabled behavior

Root or item `disabled` prevents toggling on that item’s collapsible. A
`<button>` trigger gets native `disabled`; a trigger rendered as another
element gets `aria-disabled="true"` and loses its `tabindex`. A disabled item
keeps its current open or closed state, and the root value can still open or
close it.

## Consumer data

`GhostAccordion` holds no domain collections and never mutates consumer props.

## Accessibility contract

Follows
[WAI-ARIA APG Accordion](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/):

### Semantics and relationships

- Each `GhostAccordionTrigger` sits inside a heading (`h1`–`h6` per
  `headingLevel`) and uses `GhostCollapsibleTrigger` disclosure semantics
  (`aria-expanded`, `aria-controls`, `type="button"`).
- Panels use `GhostCollapsibleContent` (`hidden` when collapsed,
  `aria-labelledby` to trigger when unlabeled).

### Keyboard interaction

- **Enter / Space** on a trigger: toggle its panel (via `GhostCollapsibleTrigger`).
- **ArrowDown / ArrowUp:** move focus to the next / previous direct item
  trigger, wrapping at either end (no `tabindex` mutation; triggers of nested
  accordions are excluded). Natively disabled triggers are skipped; a trigger
  that only carries `aria-disabled` (the locked open item in non-collapsible
  `single` mode) stays in the sequence.
- Known defect: a disabled trigger rendered as a non-button element also
  carries only `aria-disabled`, so it stays in the sequence although it
  cannot take focus, and the arrow keys stop in front of it. The intended
  behavior is to skip it. Keep the default `<button>` trigger on items that
  can be disabled until this is fixed (see
  [Open architectural questions](#open-architectural-questions)).
- **Home / End:** focus the first / last direct trigger, with the same
  skipping rule.
- The root handles these keys only when the event target is one of its own
  direct triggers, so arrows inside panel content are untouched.
- Every header trigger remains in the sequential tab order.
- In `type="single"` without `collapsible`, the open trigger sets
  `aria-disabled="true"` (APG). It stays focusable, and activating it changes
  nothing.

### Focus behavior

Headers stay in document tab order; arrow keys optionally move among direct
triggers only. Focus does not move into panel content on expand.

## Rendering and customization

- `class="ghost-accordion"`, `data-part="root"`, and `data-ghost-accordion` on
  the root; `class="ghost-accordion-item"` and `data-part="item"` on items;
  `class="ghost-accordion-header"` on the heading wrapper.
- `data-part="header"` on the heading wrapper; trigger/content use collapsible
  `data-part` values (`trigger`, `content`) and classes
  (`ghost-collapsible-trigger`, `ghost-collapsible-content`).
- The header keys find triggers through
  `root > [data-part="item"] > [data-part="header"] > [data-part="trigger"]`,
  so these four hooks and their direct nesting are part of the behavior. Do
  not wrap an item, header, or trigger in another element.
- Themed CSS stacks items and reuses collapsible trigger/content surface styles.
  It applies only under `.ghost-theme` / `.ghost-themed-scope` or to the
  `data-themed` marker that all four `@ghostvue/themes` wrappers (root, item,
  trigger, content) add to their own element.
  The behavior hooks above never opt an accordion into the theme, so a headless
  accordion stays unstyled when `default.css` is loaded.

## Environment behavior

### SSR and hydration

Deterministic ids from `useGhostId` inside each `GhostCollapsible`. Optional
header keydown listeners attach on the client in `onMounted`.

## Composition

Reuses `GhostCollapsible` / `GhostCollapsibleTrigger` / `GhostCollapsibleContent`
without copying open state, `hidden`, or disclosure keyboard activation.

## Test plan

- Unit: single/multiple modes, collapsible single, controlled/uncontrolled value,
  disabled items, coordination when opening one closes another.
- Unit: `useGhostAccordion` value transitions.
- Browser: basic and themed examples, axe clean, `ArrowDown` / `ArrowUp` /
  `Home` / `End` between triggers and nested-accordion isolation
  (`ghost-accordion.spec.ts`), and `Enter` / `Space` toggling in
  single and multiple mode with focus kept on the trigger
  (`ghost-accordion-keyboard.spec.ts`). The manifest maps every declared key
  to these tests. The themed default mark is covered by
  `ghost-accordion-mark.spec.ts`.
- Integration: themed wrappers (`tests/integration/ghost-accordion-themed.test.ts`).
- Playground: `AccordionReference` section with unique copy.
- Type: checked through `pnpm typecheck` and the typed examples. There is no
  dedicated consumer type fixture for the accordion yet.
- Not yet covered: a disabled item with a non-button trigger in the arrow-key
  sequence, and exposed members on the themed root and content wrappers.

## Documentation plan

- `docs/components/accordion.md` with basic, single-collapsible, multiple, themed
  examples via `<GhostExample />`.

## Compatibility and release impact

New exports in `@ghostvue/vue` and `@ghostvue/themes`. Minor version Changeset.

## Open architectural questions

No open design question. Two known implementation gaps are recorded in the
frontmatter as non-blocking:

- **Disabled non-button trigger in the arrow-key sequence.** The contract is
  that a trigger that cannot take focus is skipped. Shipped code skips only
  natively disabled buttons, so a disabled trigger with a non-button `as`
  stops `ArrowDown` / `ArrowUp` in front of it and makes the root `focus()`
  a no-op when it is the first trigger.
- **Themed exposed members.** The themed `GhostAccordion` root and
  `GhostAccordionContent` should forward `{ element, focus, blur }` like the
  themed trigger. Until they do, the themed manifest's `element` entry for
  the root is not true.

## Default disclosure mark amendment (approved) {#default-disclosure-mark-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-16.** The amendment text merged in
> [PR #754](https://github.com/zprue743/ghostvue/pull/754) is accepted as
> written, and the approval is recorded in
> [PR #882](https://github.com/zprue743/ghostvue/pull/882). This
> amendment adds a default disclosure mark to the themed
> `GhostAccordionTrigger` in `@ghostvue/themes`, under
> [ADR 0013](../adr/0013-icon-strategy.md) rules 2 and 3. Rule 6 makes a new
> default mark a contract change, which this approval covers. Approval
> narrowed the [Non-goals](#non-goals) entry "Built-in chevron icons" to
> headless `@ghostvue/vue`. Until the implementation ships, the themed
> trigger renders no mark. This is design approval only: it assigns no
> implementation release and is not merge approval of any implementation.
> The [data table expand mark](/specs/data-table#default-expand-mark-amendment)
> was approved alongside it and uses the same technique.

**Implementation status.** The mark shipped in
[PR #888](https://github.com/zprue743/ghostvue/pull/888) with a
`@ghostvue/themes` minor Changeset, so the themed trigger now renders it.
The 2026-12-17 spec review compared this amendment with the shipped
`packages/themes/src/ghost-accordion.css`, the themed manifest, the usage
page, `examples/accordion/billing-faq.vue`, and
`tests/e2e/ghost-accordion-mark.spec.ts`. They match the contract below. The
one place the shipped rule is more precise than the approved wording is the
forced-colors disabled selector, noted in that bullet.

### Why a default mark

Consumer feedback: a themed accordion trigger looks like a bordered row of
text, not a control that opens a panel. Nothing shows that it expands or
whether it is open. Today every consumer has to add their own chevron to make
a themed accordion look finished. ADR 0013 rule 2 allows a themed wrapper to
ship a small, replaceable default when the component looks broken without
one. The [Non-goals](#non-goals) entry "Built-in chevron icons" now applies
only to headless `@ghostvue/vue`.

### Contract

- **Where it applies.** The themed trigger only, keyed to the trigger's own
  opt-in: `.ghost-accordion-header > .ghost-collapsible-trigger[data-themed]`.
  The themed `GhostAccordionTrigger` wrapper always sets `data-themed` on the
  trigger, so the mark follows the trigger component, not the item: a
  headless trigger inside a themed item gets no mark, and a themed trigger
  inside a headless item does. Unlike the existing header rule, the mark
  does not also match under `.ghost-theme` or `.ghost-themed-scope`: child
  combinators stop a match across a component boundary but not a nested
  headless accordion that recreates the same header and trigger structure,
  so only the trigger's own marker keeps a headless accordion inside a theme
  host or themed panel unmarked. The direct-child header path keeps the mark
  off a themed `GhostCollapsibleTrigger` used outside an accordion. Headless
  accordions are unchanged even when `default.css` is loaded.
- **How it is painted.** The trigger's `::after` with `content: ''`, so it
  adds no text. It is an `--ghost-action-icon-size` square (`1.1em`; the token
  is `action.icon.size` in `packages/themes/tokens/semantic.json`) filled with
  `background: currentColor` and cut to a chevron with `clip-path: polygon()`.
  It uses the same chevron shape as the data table's descending sort mark.
  The sort mark is the precedent for a clip-path mark that has no text. It
  uses no SVG, no new token, and no per-component color: the trigger's text
  color, disabled color, and theme mode all apply.
- **Placement.** `flex: none` and `margin-inline-start: auto` inside the
  existing `inline-flex` trigger, so the mark sits at the inline end of the
  row in both LTR and RTL. It stays inside the button, so the hit target and
  focus ring do not change.
- **State.** The mark points down when `data-state="closed"` and turns 180°
  to point up when `data-state="open"`. `data-state` and `aria-expanded`
  always change together on the trigger. CSS reads `data-state`, like the
  collapsible panel rules. Up and down do not mirror, so RTL needs no
  override. In non-collapsible `type="single"` mode, the open trigger has
  `aria-disabled="true"` and shows the open mark.
- **Motion.** The 180° turn transitions `rotate` with
  `--ghost-motion-duration-fast` and `--ghost-motion-easing-standard` only
  under `@media (prefers-reduced-motion: no-preference)`. With reduced motion
  the mark changes at once. `GhostAccordionContent`'s `disableAnimation` does
  not affect the mark.
- **Forced colors.** Forced colors replace backgrounds, so a background
  painted mark would disappear. Under `@media (forced-colors: active)` the
  `::after` sets `forced-color-adjust: none` and paints in `ButtonText`, or
  `GrayText` when the trigger is disabled: `:disabled` for a native button,
  or `[aria-disabled='true']` when `as` renders a non-button element, which
  `GhostCollapsibleTrigger` marks with `aria-disabled` instead of `disabled`.
  This matches the sort mark and the trigger's existing forced-colors
  disabled color. As shipped, the `aria-disabled` branch is
  `[aria-disabled='true']:not(button, [tabindex])`: the locked open trigger
  in non-collapsible `type="single"` mode also carries `aria-disabled`, but
  it is a button or keeps its `tabindex`, so it keeps `ButtonText` as the
  State bullet requires. A disabled non-button trigger that is given an
  explicit `tabindex` by the consumer therefore also keeps `ButtonText`.

### Replacing or removing the mark

The trigger already renders its default slot inside the button, so a consumer
does not need a new slot or prop.

- **Replace.** A decorative direct child of the trigger marked
  `data-part="expand-indicator"` turns the default off for that trigger:
  `:not(:has(> [data-part='expand-indicator']))`. This is the same pattern as
  `data-part="sort-indicator"` on data table sort buttons and
  `data-part="loading-indicator"` on `GhostButton`. The consumer marks its
  own artwork `aria-hidden="true"` (and `focusable="false"` on SVG), as ADR
  0013 rule 5 requires. The name is specific, so a leading `data-part="icon"`
  in the trigger label does not turn the default off.
- **Remove.** The rule has zero specificity in `@layer ghostvue-theme`, so any
  consumer rule that sets `content: none` on the trigger's `::after` removes
  it without `!important`. No prop is added for this.

### Accessibility

- The mark is decorative and has no text (`content: ''`). The trigger's
  accessible name still comes only from its slot content. A text glyph in
  `content` is not allowed: generated content counts toward a name from
  content, so a glyph such as `▾` would be read as part of the heading
  button's name.
- `aria-expanded` on the trigger still carries the state for assistive
  technology. The mark is a visual copy of it and is never the only cue (ADR
  0013 rule 5). Roles, heading structure, keyboard, and focus do not change.
- The mark uses the trigger text color (`--ghost-surface-fg`), which already
  passes WCAG 2 AA for text, so it meets the 3:1 non-text contrast minimum in
  every theme and mode.

### Implementation acceptance cases {#default-disclosure-mark-acceptance-cases}

1. **Painted (browser).** A themed trigger's `::after` has computed `content`
   `""`, width and height equal to the resolved `--ghost-action-icon-size`, and
   a background equal to the trigger's `color`.
2. **State (browser).** `Enter`, `Space`, and click on a trigger change the
   mark's computed `rotate` between the closed and open values in step with
   `data-state` and `aria-expanded`. This covers `type="single"` and
   `type="multiple"` and the locked open trigger.
3. **Reduced motion (browser).** With `reducedMotion: 'reduce'` emulated, the
   mark's transition duration is `0s`.
4. **Forced colors (browser).** With `forcedColors: 'active'` emulated, the
   mark is still painted (`forced-color-adjust: none`, `ButtonText`), and a
   disabled item's mark uses `GrayText`, both for the default button trigger
   and for a trigger rendered with a non-button `as` (`aria-disabled="true"`).
5. **Replacement (browser).** A direct child with
   `data-part="expand-indicator"` turns the default off. The same attribute on
   a non-direct descendant, and `data-part="icon"`, do not.
6. **Headless isolation (browser).** A headless `@ghostvue/vue` accordion on a
   page that loads `default.css`, a headless accordion directly under a
   `.ghost-theme` host and under a `.ghost-themed-scope`, and a headless
   accordion nested in a themed accordion's panel all have no painted
   `::after`. With mixed wrappers, a headless trigger inside a themed item
   has no mark and a themed trigger inside a headless item has one.
7. **Name and axe (browser).** Each trigger's accessible name equals its
   label text before and after toggling. Axe reports no violations with items
   open and closed.
8. **Examples and baselines.** `examples/accordion/billing-faq.vue` marks its
   plus/minus SVG `data-part="expand-indicator"` so it does not show two
   marks. The accordion `examples-visual` baselines are updated with
   `pnpm test:visual:docker`.

### Documentation plan

- `docs/components/accordion.md` says the themed trigger shows a chevron by
  default and shows the plus/minus example as the way to replace it with
  `data-part="expand-indicator"`, plus the one-line CSS that removes it.
- The `GhostAccordionTrigger` styling hooks in the themed manifest list the
  `::after` default and the `expand-indicator` opt-out.
- A `@ghostvue/themes` Changeset.

### Compatibility

- `@ghostvue/themes` changes how it renders (minor Changeset). Every themed
  accordion trigger gains the mark. A themed accordion that already places its
  own chevron in the trigger shows two marks until that artwork is marked
  `data-part="expand-indicator"`. The Changeset says this in its migration
  line.
- `@ghostvue/vue` is untouched: no markup, prop, slot, type, or manifest
  change. The themed `GhostCollapsibleTrigger` outside an accordion is not in
  this amendment and stays unmarked.
