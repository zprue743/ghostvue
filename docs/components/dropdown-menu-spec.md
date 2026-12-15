---
schemaVersion: 1.0.0
component: GhostDropdownMenu
components:
  - GhostDropdownMenu
  - GhostDropdownMenuTrigger
  - GhostDropdownMenuContent
  - GhostDropdownMenuItem
  - GhostDropdownMenuGroup
  - GhostDropdownMenuLabel
  - GhostDropdownMenuSeparator
  - GhostDropdownMenuCheckboxItem
  - GhostDropdownMenuRadioGroup
  - GhostDropdownMenuRadioItem
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: pending-review
manifests:
  - packages/vue/manifests/ghost-dropdown-menu.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-trigger.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-content.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-item.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-group.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-label.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-separator.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-checkbox-item.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-radio-group.manifest.json
  - packages/vue/manifests/ghost-dropdown-menu-radio-item.manifest.json
  - packages/themes/manifests/ghost-dropdown-menu.manifest.json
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

# GhostDropdownMenu specification

**Status:** Pending review. Reconciled with the shipped behavior on 2026-12-15.

The approved [nested-menu contract](/specs/submenu) covers child menus opened from this host.

## Purpose and user problems

`GhostDropdownMenu` exposes a floating **menu button** surface anchored to a
trigger. It composes `@ghostvue/vue` overlay primitives (`useDismissableLayer`,
`useFloating`, `GhostPortal`, `useFocusScope`, `useControllableState`, and
`useGhostId`) with `useGhostMenuCollection` so applications get correct menu
ARIA, roving item focus, typeahead, collision-safe positioning, portaling,
Escape/outside dismissal, and focus restoration without reimplementing menu
keyboard behavior or Floating UI wiring.

## Non-goals

- Modal dialog behavior (`aria-modal="true"`, scroll lock, or focus trapping).
- Non-modal disclosure dialog semantics (`aria-haspopup="dialog"`). Those belong
  to `GhostPopover`.
- Tooltip timing or `aria-describedby` tooltips (`GhostTooltip`).
- Native `<select>` / listbox semantics (`GhostSelect`).
- Decorative menu icons, swipe gestures, or animation hooks beyond `data-state`.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostDropdownMenu` (root state and context provider; renderless)
- `GhostDropdownMenuTrigger` (menu button anchor)
- `GhostDropdownMenuContent` (positioned, dismissable floating `role="menu"`)
- `GhostDropdownMenuItem` (`role="menuitem"`)
- `GhostDropdownMenuGroup` (logical grouping container)
- `GhostDropdownMenuLabel` (non-focusable section label)
- `GhostDropdownMenuSeparator` (horizontal rule between sections)
- `GhostDropdownMenuCheckboxItem` (`role="menuitemcheckbox"`)
- `GhostDropdownMenuRadioGroup` / `GhostDropdownMenuRadioItem` (`menuitemradio`
  set with shared selection)
- `useGhostDropdownMenu` (composable for open state and IDs)
- `useGhostMenuCollection`, `getMenuItems`, `focusFirstMenuItem`,
  `focusLastMenuItem` (shared menu keyboard utilities)
- Types: props, exposed handles, context, placement/flip/shift options, and
  `UseGhostDropdownMenuReturn`

Themed exports from `@ghostvue/themes`:

- All parts above as thin `defineComponent` `h()` wrappers plus
  `ghost-dropdown-menu.css` via `default.css`

### Props and configuration

#### `GhostDropdownMenu` (root)

| Prop          | Type                   | Default     | Contract                                           |
| ------------- | ---------------------- | ----------- | -------------------------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode. |
| `defaultOpen` | `boolean`              | `false`     | Initial open state in uncontrolled mode.           |

#### `GhostDropdownMenuTrigger`

| Prop       | Type                                                      | Default    | Contract                                                                                                    |
| ---------- | --------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- |
| `as`       | `GhostDropdownMenuTriggerElement` (`Component \| string`) | `'button'` | Element tag or component (for example `GhostButton`).                                                       |
| `disabled` | `boolean`                                                 | `false`    | Prevents toggling when `true`. Uses native `disabled` on `<button>` and `aria-disabled` on non-button tags. |

#### `GhostDropdownMenuContent`

| Prop        | Type                                    | Default      | Contract                                     |
| ----------- | --------------------------------------- | ------------ | -------------------------------------------- |
| `as`        | `GhostDropdownMenuContentElement`       | `'div'`      | Menu surface element.                        |
| `placement` | `Placement`                             | `'bottom'`   | Preferred placement relative to the trigger. |
| `offset`    | `OffsetOptions \| boolean \| undefined` | `undefined`  | Distance passed to `useFloating`.            |
| `flip`      | `boolean \| FlipOptions`                | `true`       | Flip when overflowing.                       |
| `shift`     | `boolean \| ShiftOptions`               | `true`       | Shift along cross axis.                      |
| `strategy`  | `Strategy`                              | `'absolute'` | CSS positioning strategy.                    |
| `portal`    | `boolean`                               | `true`       | Teleport via `GhostPortal` when `true`.      |
| `portalTo`  | `GhostPortalTarget`                     | `'body'`     | Teleport target.                             |

#### `GhostDropdownMenuItem`

| Prop       | Type                           | Default | Contract                            |
| ---------- | ------------------------------ | ------- | ----------------------------------- |
| `as`       | `GhostDropdownMenuItemElement` | `'div'` | Item element.                       |
| `disabled` | `boolean`                      | `false` | Skipped in roving; not activatable. |

Emits `select` with the activating `Event` when activated. The menu closes after
activation unless the consumer calls `event.preventDefault()` on that event (or on
`click` for checkbox toggles).

#### `GhostDropdownMenuCheckboxItem`

| Prop             | Type      | Default     | Contract                                                   |
| ---------------- | --------- | ----------- | ---------------------------------------------------------- |
| `checked`        | `boolean` | `undefined` | Controlled checked state (`v-model:checked`).              |
| `modelValue`     | `boolean` | `undefined` | Same state as `checked` (plain `v-model`). `checked` wins. |
| `defaultChecked` | `boolean` | `false`     | Uncontrolled initial checked.                              |
| `disabled`       | `boolean` | `false`     | Skipped in roving.                                         |

Toggles on click or `Space` / `Enter` without closing the menu. Each toggle
emits `update:checked` and `update:modelValue` with the same value, so
`v-model:checked` and plain `v-model` both work, matching `GhostCheckbox` and
`GhostSwitch`. The item is controlled when either prop is defined; when both
are, `checked` decides the rendered state.

#### `GhostDropdownMenuRadioGroup` / `GhostDropdownMenuRadioItem`

| Part        | Prop / emit        | Contract                                                        |
| ----------- | ------------------ | --------------------------------------------------------------- |
| Radio group | `modelValue`       | Controlled selected value (`v-model`).                          |
| Radio group | `defaultValue`     | Uncontrolled initial value.                                     |
| Radio group | `disabled`         | Disables all items when `true`.                                 |
| Radio item  | `value` (required) | Value reported on selection.                                    |
| Radio item  | `disabled`         | Skipped in roving.                                              |
| Radio item  | emits `select`     | Emits `(value, event)`; closes unless `event.preventDefault()`. |

#### Structural parts

`GhostDropdownMenuLabel`, `GhostDropdownMenuSeparator`, and `GhostDropdownMenuGroup`
accept `as` only (separator also `decorative`). They are not menu items and do
not receive roving focus.

### v-model contracts

- `GhostDropdownMenu`: `open` + `update:open` (`v-model:open`).
- `GhostDropdownMenuCheckboxItem`: `checked` + `update:checked`
  (`v-model:checked`), or `modelValue` + `update:modelValue` (`v-model`).
- `GhostDropdownMenuRadioGroup`: `modelValue` + `update:modelValue` (`v-model`).

### Events, slots, and exposed methods

- Root default slot: `{ open: boolean, close: () => void }`.
- Parts expose `{ element: HTMLElement | null, focus(), blur() }` where focusable.

## State model

- Binary open/closed on the root; content mounts with `v-if="open"`.
- `data-state="open" | "closed"` on trigger; `data-state="open"` on content while
  mounted.
- `data-placement` on content from `useFloating`.
- First-paint guard: `visibility: hidden` until `isPositioned`.
- `focusLastOnOpen` flag set when opened via `ArrowUp` on the trigger.

## Consumer data

The menu holds no domain collections. Checkbox and radio state are consumer-owned
via `v-model` props; the primitives emit updates only.

## Accessibility contract

WAI-ARIA APG **Menu Button** pattern (flat menu):

### Semantics

- Trigger: `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` while open,
  `id`, `data-part="trigger"`.
- Content: `role="menu"`, `tabindex="-1"`, `id`, `data-part="content"`.
  `aria-labelledby` points at the trigger unless the consumer passes
  `aria-label` or `aria-labelledby`.
- Items: `role="menuitem"`, `"menuitemcheckbox"`, or `"menuitemradio"`. The
  current item has `tabindex="0"` and every other item `tabindex="-1"`.
  `aria-disabled` when disabled, `aria-checked` on checkbox/radio items.
- Group and radio group: `role="group"`. Consumers name them with `aria-label`
  or `aria-labelledby`; a label part is not associated automatically.
- Label: `data-part="label"` with deterministic `id` from `useGhostId` (not a
  menu item).
- Separator: `data-part="separator"` via `useGhostSeparator`.

### Keyboard interaction

| Key                     | Where          | Behavior                                                                |
| ----------------------- | -------------- | ----------------------------------------------------------------------- |
| `Enter` / `Space`       | Trigger        | Toggle open (non-anchor `as`).                                          |
| `ArrowDown` / `ArrowUp` | Closed trigger | Open; focus first / last item.                                          |
| `ArrowDown` / `ArrowUp` | Open menu      | Roving focus among enabled items.                                       |
| `Home` / `End`          | Open menu      | First / last enabled item.                                              |
| Printable key           | Open menu      | Typeahead among item labels.                                            |
| `Enter` / `Space`       | Checkbox item  | Toggle checked; menu stays open.                                        |
| `Enter` / `Space`       | Item / radio   | Activate (radio closes menu).                                           |
| `Escape`                | Open menu      | Close; restore focus to trigger.                                        |
| `Tab` / `Shift+Tab`     | Open menu      | Closes the menu and moves focus to the stop after / before the trigger. |

`Tab` is measured from the trigger, so a portaled menu's place in the document
does not matter. When the trigger is the last (or first) stop, focus continues
from the trigger as if the menu had not been open.

The APG lets `Space` check a radio item without closing the menu. Here both keys
close it; a consumer keeps it open by preventing the `select` event.

Disabled items are omitted from roving and typeahead. Single-character typeahead
starts searching after the active item to cycle matches; extending a
multi-character query starts at the active item so it stays focused while it
still matches, with repeated-character fallback cycling when no item matches the
repeated prefix.

Keys that belong to an active IME composition (`isComposing`, or the legacy
`keyCode` 229 that WebKit reports for an IME-processed key after
`compositionend`) are not menu commands: they do not run typeahead, move focus,
activate items, or close the menu. This lives in `useGhostMenuCollection` and
`useDismissableLayer`, so context menus and menubar menus share it.

### Focus behavior

- On open after positioned: `focusFirstMenuItem` or `focusLastMenuItem` on content.
- Root menus take focus on every open, including `defaultOpen` and a controlled
  open. A root menu with no enabled items leaves focus where it was.
- On close by Escape or by an outside press without a focusable target: focus the
  trigger.
- On close by item or radio select: `useFocusScope` returns focus to the element
  that had it before the menu opened, normally the trigger. If the `select`
  handler already moved focus to another live control, focus stays there.
- Outside pointer on another focusable control leaves focus on that control.

## Rendering and customization

- Root: renderless provider.
- Content: class `ghost-dropdown-menu-content`, `data-part="content"`. Consumer
  `class` and `style` merge with the library class and floating position styles.
- `data-part` values: `trigger`, `content`, `item`, `checkbox-item`,
  `radio-group`, `radio-item`, `group`, `label`, `separator`.
- `data-state` is `checked` or `unchecked` on a checkbox item, and `checked` or
  absent on a radio item. Disabled items carry `data-disabled`; radio items carry
  `data-value`.
- Themed CSS under `@layer ghostvue-theme` uses `--ghost-elevation-3-*`, radius,
  spacing, interactive hover (`--ghost-elevation-2-bg`), focus ring tokens, and
  `forced-colors` overrides.

## Environment behavior

### SSR and hydration

- `useGhostId` for SSR-safe IDs; closed menus render trigger only (`v-if` content).
- Composables guard browser APIs in `onMounted`.
- Integration: `tests/integration/ssr-hydration.test.ts` closed menu fixture.

### Mobile and touch

- `useDismissableLayer` capture-phase `pointerdown` for touch/mouse/pen.

## Performance

- Floating and dismiss listeners active only while content is mounted and open.

## Composition

- `useGhostDropdownMenu` + overlay stack (same as `GhostPopover` for open/position/
  dismiss).
- One internal menu root, shared with context menus and menubars, owns item
  queries, keyboard, dismissal, and nested levels. The public
  `useGhostMenuCollection` exposes the same keyboard behavior for custom menus.

## Test plan

- **Unit (`packages/vue/src/GhostDropdownMenu.test.ts`):** controlled/uncontrolled
  open; trigger `aria-*`; arrow open focusing first/last; roving, typeahead,
  Home/End; disabled skip; Escape/outside/select close; checkbox toggle without
  close; radio select closes; IME-owned keys (`isComposing`, `keyCode` 229)
  skip typeahead, roving, activation, and Escape.
- **SSR (`packages/vue/src/overlay-ssr.test.ts`, `tests/integration/ssr-hydration.test.ts`):**
  closed and `defaultOpen` server render.
- **Theme CSS (`tests/integration/ghost-dropdown-menu-theme-css.test.ts`):** token-only
  stylesheet.
- **E2E (`tests/e2e/dropdown-menu.spec.ts`):** axe, open/close, menu ARIA, arrows,
  typeahead, Escape, item select, checkbox Space, radio select, outside click,
  disabled skip.
- **E2E (`tests/e2e/ghost-dropdown-menu-keyboard.spec.ts`):** every documented key
  with real focus, including where `Tab` and `Shift+Tab` land, and focus return
  after a press on a non-focusable area.
- **E2E (`tests/e2e/ime-composition.spec.ts`):** WebKit-style `keyCode` 229 keys
  leave focus and open state unchanged; typeahead resumes afterwards.
- **Manual:** Manual IME validation (automation cannot drive a real input method editor):
  with a Japanese, Chinese, or Korean IME on macOS Safari, macOS Chrome, Windows
  Chrome/Edge, and Firefox, compose text, move through candidates with the arrow
  keys, confirm with `Enter`, and cancel with `Escape`; the widget state must not
  change until the composition is committed, and the first keys after commit must
  behave normally.
- **Docs examples (`tests/e2e/docs-dropdown-menu-showcase.spec.ts`,
  `tests/e2e/docs-menu-tooltip-guides.spec.ts`):** the guide's live examples.

## Documentation plan

- `docs/components/dropdown-menu.md` with headless and themed examples.
- `docs/components/dropdown-menu-spec.md` (this document).
- Sidebar and roadmap entries; manifests via `pnpm manifests:write`.

## Compatibility and release impact

- Additive minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
- Reuses existing overlay and menu-collection utilities (no breaking changes).

## Open architectural questions

None. The shared [submenu specification](/specs/submenu) resolves child menus.
