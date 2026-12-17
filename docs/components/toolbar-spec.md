---
schemaVersion: 1.0.0
component: GhostToolbar
components:
  - GhostToolbar
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the roving-focus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-toolbar.manifest.json
  - packages/themes/manifests/ghost-toolbar.manifest.json
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: false
    reason: 'No component-owned state: focus position is managed by roving tabindex and is not consumer-owned state (see Consumer data).'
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
  - question: 'A fallthrough aria-label is dropped when the label prop is unset, because the root binds aria-label from the prop even when it is undefined. Intended: a fallthrough aria-label names the toolbar. Code fix pending; until then name the toolbar with label or aria-labelledby.'
    blocking: false
    reviewer: zprue743
  - question: 'Arrow, Home and End are ignored on every native input, including checkboxes, so a native checkbox in a toolbar (GhostCheckbox) can be reached with arrows but not left with them. Intended: only text-entry fields, selects and contenteditable keep those keys. Code fix pending in useRovingFocus.'
    blocking: false
    reviewer: zprue743
---

# GhostToolbar specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the roving-focus family, after an independent review of the reconciliation (2026-12-16) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

## Purpose and user problems

`GhostToolbar` groups related controls — buttons, toggles, and future menu
triggers — into a single tab stop with arrow-key movement among items. Table
action bars, rich-text formatting rows, and chart controls need one
`role="toolbar"` container, APG-correct roving tabindex, and predictable
horizontal or vertical arrow behavior without reimplementing focus queries or
disabled skipping.

The component composes `useRovingFocus` and the shared tabbable helpers so
consumers place `GhostButton`, `GhostSwitch`, and `GhostSeparator` in the
default slot and get correct semantics and keyboard behavior.

## Non-goals

- It is not a menubar. Top-level application menus, cascading submenus, and
  `aria-haspopup` menu-button behavior belong in `GhostDropdownMenu` and related
  primitives.
- It is not a tab list. `GhostTabs` owns selection, `tab` / `tabpanel`
  relationships, and activation modes.
- It does not register global shortcut chords. Hotkey managers stay
  consumer-owned; `GhostKbd` is display-only.
- It does not implement `aria-activedescendant` command surfaces. Items are
  ordinary focusable descendants located by roving tabindex.
- It does not coordinate multiple toolbars with F6. Moving between sibling
  toolbars on a page is a later composite if needed.
- The unstyled component ships no layout styles. Flex alignment, wrapping, and
  density belong to the consumer or the themed wrapper.

## Public API

### Props and configuration

Headless `@ghostvue/vue` `GhostToolbar` / `useGhostToolbar`:

| Prop          | Type                          | Default        | Contract                                                                                                                                                                                                                               |
| ------------- | ----------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `orientation` | `'horizontal' \| 'vertical'`  | `'horizontal'` | Sets `data-orientation`, sets `aria-orientation` when `vertical`, and drives roving arrow keys (left/right vs up/down).                                                                                                                |
| `loop`        | `boolean`                     | `true`         | When `true`, arrow movement wraps from last to first. When `false`, arrows stop at the ends. Home/End ignore it.                                                                                                                       |
| `dir`         | `'ltr' \| 'rtl' \| undefined` | `undefined`    | Optional text direction for horizontal arrow reversal. Consumed as a prop: no `dir` attribute is rendered and layout does not change. When omitted, read from the nearest `dir` attribute or the document.                             |
| `label`       | `string \| undefined`         | `undefined`    | Accessible name via `aria-label`. Prefer `aria-labelledby` fallthrough when a visible heading already names it. Use this prop rather than an `aria-label` attribute (see [Semantics and relationships](#semantics-and-relationships)). |
| `as`          | `GhostToolbarElement`         | `'div'`        | Element tag or component for the toolbar root.                                                                                                                                                                                         |

```ts
type GhostToolbarElement = 'div' | 'section' | 'footer' | 'header'
```

Native container attributes and listeners fall through to the rendered root.
The component owns `role`, `aria-orientation`, and `aria-label` when `label` is
set. Do not redeclare owned `aria-*` as camelCase props.

Named ESM exports: `GhostToolbar`, `useGhostToolbar`, and the types above.
`useGhostToolbar` returns computed `rootProps`, `focus`, and `blur`, and invokes
`useRovingFocus` on the supplied root ref after mount so SSR setup does not
touch `document`.

Themed `@ghostvue/themes` `GhostToolbar` wraps the unstyled component. Same
behavioral props; no extra visual props. Default CSS is a wrapping flex
container with a small gap: a horizontal bar centers its items, and a vertical
bar stretches them and sizes to its widest item. The themed root sits inside a
`display: contents` scope `span`; fallthrough attributes still reach the
toolbar root.

### v-model contracts

None. Focus position is managed by roving tabindex and is not consumer-owned
state.

### Events, callbacks, slots, and exposed methods

The default slot holds toolbar items. Consumers compose `GhostButton`,
`GhostSwitch`, `GhostCheckbox`, and `GhostSeparator`; disabled items use each
child's native `disabled` or `aria-disabled` and are skipped by roving focus.
Every focusable descendant is an item, including the controls of a nested
composite. A native checkbox item currently keeps the arrow keys to itself;
see [Keyboard interaction](#keyboard-interaction).

No component-specific events are declared; native listeners on the root receive
DOM events.

`defineExpose` matches other focusable containers:

| Member    | Type                               | Contract                                                                  |
| --------- | ---------------------------------- | ------------------------------------------------------------------------- |
| `element` | `HTMLElement \| null`              | Root after mount.                                                         |
| `focus`   | `(options?: FocusOptions) => void` | Focuses the current roving tab stop, else the first enabled item.         |
| `blur`    | `() => void`                       | Blurs the focused element when focus is inside the toolbar; else nothing. |

Programmatic `focus()` on the toolbar targets the current roving tab stop, or
the first enabled item when none is selected. The root is not focusable.

### State model

Configuration props (`orientation`, `loop`, `dir`, `label`, `as`) may change at
runtime; roving tabindex resyncs on focus and when focusable descendants change.

### Loading, empty, disabled, read-only, and error states

The toolbar itself has no loading or error states. Child controls keep their
own semantics. An empty slot renders an empty toolbar; consumers should still
provide an accessible name when the bar is meaningful.

## Consumer data

The component accepts no item data. Lists of actions are consumer markup in the
slot.

## Accessibility contract

### Semantics and relationships

Follow the WAI-ARIA APG
[Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/).

| Aspect      | Contract                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role        | `toolbar` on the root.                                                                                                                                                                                                                      |
| Name        | Required from author: `label` prop or `aria-labelledby` fallthrough. A fallthrough `aria-label` is intended to work too, but today it is dropped when `label` is unset (see [Open architectural questions](#open-architectural-questions)). |
| Orientation | `aria-orientation="vertical"` when `orientation` is `vertical`; omitted when horizontal (default). ARIA allows it on `toolbar`. `data-orientation` is always rendered for styling.                                                          |
| Items       | Focusable descendants supplied by the consumer; not owned by this component.                                                                                                                                                                |
| Separators  | Compose `GhostSeparator` with `orientation` matching the bar axis; leave `decorative` at its default `false` for grouping.                                                                                                                  |

### Keyboard interaction

Delegated to `useRovingFocus` inside the toolbar root:

| Key                 | Behavior                                                                   |
| ------------------- | -------------------------------------------------------------------------- |
| `ArrowRight`        | Next enabled item when `orientation` is `horizontal` (flipped in RTL).     |
| `ArrowLeft`         | Previous enabled item when `orientation` is `horizontal` (flipped in RTL). |
| `ArrowDown`         | Next enabled item when `orientation` is `vertical`.                        |
| `ArrowUp`           | Previous enabled item when `orientation` is `vertical`.                    |
| `Home`              | First enabled item.                                                        |
| `End`               | Last enabled item.                                                         |
| `Tab` / `Shift+Tab` | Not intercepted; the toolbar is one Tab stop, entered at the current stop. |

Arrow, Home, and End keys do not move focus when the event target is a text
field inside the toolbar, so the caret keeps those keys. Today the exemption
covers every native `<input>` (of any `type`), `<textarea>`, `<select>`, and
`contenteditable` element. For a checkbox input that is a defect: arrows can
move focus onto it but not off it, and only Tab leaves. The intended exemption
is text-entry inputs, `<textarea>`, `<select>`, and `contenteditable` (see
[Open architectural questions](#open-architectural-questions)). Disabled and
`aria-disabled` items are skipped. Arrows wrap unless `loop` is `false`;
cross-axis arrows are ignored.

Horizontal direction is resolved at keydown from attributes only, in this
order:

1. The `dir` prop, when set.
2. The `dir` attribute of the nearest element that has one, starting at the
   root, when that value is `ltr` or `rtl`. Because the `dir` prop is not
   rendered, set `dir` on a wrapper element to change layout and arrow keys
   together.
3. The document element: `rtl` when it has `dir="rtl"`, otherwise `ltr`.

Only the nearest `dir` attribute is consulted. When it is `auto` or invalid,
resolution goes straight to the document element and skips any `rtl` ancestor
further up. CSS `direction` without a `dir` attribute is not read either.
Reading the computed direction is tracked in
[#743](https://github.com/zprue743/ghostvue/issues/743) and is not part of
this contract.

Arrow, Home, and End combined with Alt, Ctrl, or Meta, and keys that belong to
an IME composition, are not handled so platform shortcuts keep working. Shift
is not treated as a modifier here: Shift+Arrow moves like the plain arrow.

### Focus behavior

Roving tabindex: exactly one enabled item has `tabindex="0"`; siblings use
`-1`. Focusing a sibling (by arrow, pointer, or script) updates the tab stop,
and the stop stays on the last focused item after focus leaves, because the
toolbar has no selection to return to. The initial stop is the first enabled
item. `expose.focus()` focuses the current stop; the root itself is never
focusable or in the tab order.

### Assistive technology expectations

Assistive technology encounters a single named toolbar (a composite widget,
not a landmark). Tab enters the
group at the current roving item; arrow keys move among controls. Separators
between groups are announced when semantic `GhostSeparator` instances are used.

## Rendering and customization

Attribute fallthrough and `as` are the customization API. One root element, no
internal wrappers.

Stable styling hooks (ADR 0004):

- class `ghost-toolbar`
- `data-part="root"`
- `data-ghost-toolbar`
- `data-orientation="horizontal"` or `data-orientation="vertical"`

Recipe CSS under `.ghost-theme` / `.ghost-themed-scope` sets `display: flex`,
`align-items: center`, `gap`, and `flex-direction` from `data-orientation`.

## Environment behavior

### SSR and hydration

`useRovingFocus` attaches listeners in `onMounted`. SSR output is a static
`role="toolbar"` container with slot contents; tabindex sync runs after
hydration.

### Mobile and touch

No pointer-specific behavior. Touch users activate child controls directly.
Target sizing remains each child's responsibility.

## Performance

Expected scale is tens of items per bar, not hundreds. Roving focus scans
focusable descendants on key events, on focus sync, and when its
`MutationObserver` on the root reports a change; no virtualization.

## Composition

- `useRovingFocus` — arrow and Home/End movement, disabled skipping, RTL.
- `getFocusableElements` / `isDisabledElement` from `get-tabbable-elements.ts`.
- `GhostSeparator` — visual and semantic grouping between item clusters.
- Future menu buttons and toggles compose as slot children without API changes.

## Test plan

- Unit: role, `aria-orientation`, `data-orientation`, `label` → `aria-label`,
  fallthrough attrs, exposed `element` / `focus` / `blur`.
- Unit: roving tabindex with multiple buttons, disabled skip, vertical arrows,
  loop false at ends, RTL horizontal flip (via `useRovingFocus` integration in
  `GhostToolbar.test.ts`).
- SSR: listeners not attached during `renderToString`.
- Browser: playground section, axe on toolbar region, arrow moves focus between
  buttons, Tab leaves the bar.
- Keyboard (`ghost-toolbar-keyboard.spec.ts`, `@cross-browser`): horizontal
  arrows with wrapping and disabled skipping, Home/End, the vertical toolbar
  with ignored horizontal arrows, and the single Tab stop that returns to the
  last focused item, asserting real focus. The manifest maps every declared key
  to these tests and the RTL case below.
- Cross-browser (`rtl-roving.spec.ts`, `@cross-browser`): RTL layout order,
  mirrored arrows, Home/End, and a single Tab stop with real focus in Chromium,
  Firefox, and WebKit. No engine differences found; focus and ARIA assertions are shared.
- Examples: axe via `examples.spec.ts` for each registry example in light and dark.
- Type: consumer fixture imports public props.

## Documentation plan

- API table on `docs/components/toolbar.md`.
- Examples: basic horizontal bar, composable, vertical stack, separators,
  themed flex layout.
- Playground section with unique heading and aria-labelledby name.
- Roadmap entry for the toolbar marked shipped.

## Compatibility and release impact

New `@ghostvue/vue` and `@ghostvue/themes` exports. Changeset required for
publishable packages.

## Open architectural questions

The hooks above follow the
[styling hooks contract](../architecture/styling.md#styling-hooks). Two code
defects are open; both are non-blocking and recorded in `unresolvedQuestions`.

- **Fallthrough `aria-label` is dropped.** The root binds `aria-label` from
  the `label` prop after the fallthrough attributes, so
  `<GhostToolbar aria-label="Formatting">` without `label` renders an unnamed
  toolbar. Intended: a fallthrough `aria-label` names the toolbar and `label`
  wins when both are set. The fix is to leave `aria-label` out of the root
  bindings when `label` is `undefined`. Until then, use `label` or
  `aria-labelledby`.
- **Arrow keys on a checkbox item.** `useRovingFocus` leaves Arrow, Home, and
  End alone on every native `<input>`, so a `GhostCheckbox` in a toolbar traps
  arrow navigation (see [Keyboard interaction](#keyboard-interaction)). The
  fix is to limit the exemption to text-entry input types. Native radio
  inputs keep their own arrow behavior and should stay exempt.
