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
specStatus: approved
approval:
  evidence: "zprue743 approved the specification on 2026-12-17, together with the rest of the menus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. On 2026-12-24 the long menus amendment was approved on behalf of zprue743, under the maintainer's delegation of pull request decisions for 0.8.0, in PR #1034: https://github.com/zprue743/ghostvue/pull/1034. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only."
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
  - packages/themes/manifests/ghost-dropdown-menu-item.manifest.json
  - packages/themes/manifests/ghost-dropdown-menu-content.manifest.json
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
  - question: 'Enter on a checkbox item toggles it and keeps the menu open. The APG keeps the menu open only for Space (optional) and has Enter activate and close. Keep both keys open (current, shared with context menus and menubars), or close on Enter?'
    blocking: false
  - question: 'The package entry exports GhostDropdownMenuContext and GhostDropdownMenuRadioGroupContext, which describe internal part wiring whose injection keys are not exported. Remove or mark them internal before the manifests declare beta, or accept them as supported types?'
    blocking: false
---

# GhostDropdownMenu specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the menus family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

The approved [nested-menu contract](/specs/submenu) covers child menus opened from this host.

> **Amendment (approved 2026-12-24):** menus longer than the room beside
> their trigger are specified in the [Long menus amendment](#long-menus-amendment).

> **Approved on 2026-12-26 for 0.9.0, implemented:** marks for checked items and submenus,
> and danger items, in all three menus. See
> [Additions for 0.9.0](#additions-0-9-0).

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
  `focusLastMenuItem` (shared menu keyboard utilities; the selector they use is
  internal since 0.12.0)
- Types: props, exposed handles, placement/flip/shift options,
  `UseGhostDropdownMenuOptions`, and `UseGhostDropdownMenuReturn`. The exported
  `GhostDropdownMenuContext` and `GhostDropdownMenuRadioGroupContext` types
  describe internal part wiring and are not a supported contract (see the open
  questions).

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

A consumer `onClick` or `onKeydown` listener runs before the trigger's own
handling, and `event.preventDefault()` in it cancels the toggle or open. A
disabled trigger does not call either listener.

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

The themed `GhostDropdownMenuContent` defaults to `offset` `6` and
`placement="bottom-start"`. The defaults here are the headless ones. See [Popup
position](../standards/public-api.md#convention-popup-position).

#### `GhostDropdownMenuItem`

| Prop       | Type                           | Default | Contract                            |
| ---------- | ------------------------------ | ------- | ----------------------------------- |
| `as`       | `GhostDropdownMenuItemElement` | `'div'` | Item element.                       |
| `disabled` | `boolean`                      | `false` | Skipped in roving; not activatable. |

Emits `select` with the activating `Event` when activated. Keyboard activation
goes through a synthetic click, so the event is always the `click`
`MouseEvent`. The menu closes after activation unless the consumer calls
`event.preventDefault()` on that event (or on `click` for checkbox toggles). A
router link given as `as` cancels the click to navigate itself. That does not
count, so its menu closes too.

A consumer `onClick` listener runs before `select`. Preventing the click keeps
the menu open, but `select` is still emitted. A disabled item cancels the click
and calls neither the consumer `onClick` nor `select`.

#### `GhostDropdownMenuCheckboxItem`

| Prop             | Type                                   | Default     | Contract                                                   |
| ---------------- | -------------------------------------- | ----------- | ---------------------------------------------------------- |
| `as`             | `GhostDropdownMenuCheckboxItemElement` | `'div'`     | Item element.                                              |
| `checked`        | `boolean`                              | `undefined` | Controlled checked state (`v-model:checked`).              |
| `modelValue`     | `boolean`                              | `undefined` | Same state as `checked` (plain `v-model`). `checked` wins. |
| `defaultChecked` | `boolean`                              | `false`     | Uncontrolled initial checked.                              |
| `disabled`       | `boolean`                              | `false`     | Skipped in roving.                                         |

Toggles on click or `Space` / `Enter` without closing the menu. Each toggle
emits `update:checked` and `update:modelValue` with the same value, so
`v-model:checked` and plain `v-model` both work, matching `GhostCheckbox` and
`GhostSwitch`. The item is controlled when either prop is defined; when both
are, `checked` decides the rendered state. It has no `select` event: a consumer
`onClick` listener that calls `event.preventDefault()` cancels the toggle.

#### `GhostDropdownMenuRadioGroup` / `GhostDropdownMenuRadioItem`

| Part        | Prop / emit        | Contract                                                        |
| ----------- | ------------------ | --------------------------------------------------------------- |
| Radio group | `modelValue`       | `string`. Controlled selected value (`v-model`).                |
| Radio group | `defaultValue`     | `string`. Uncontrolled initial value.                           |
| Radio group | `disabled`         | Disables all items when `true`.                                 |
| Radio item  | `value` (required) | `string`. Value reported on selection.                          |
| Radio item  | `disabled`         | Skipped in roving.                                              |
| Radio item  | emits `select`     | Emits `(value, event)`; closes unless `event.preventDefault()`. |

Both parts accept `as` (default `'div'`). Activating a radio item sets the
group value first and then emits `select`, so preventing `select` (or the
click) keeps the menu open with the new value already selected. The group emits
`update:modelValue` only when the value changes.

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
- Trigger, content, item, checkbox item, and radio item expose
  `{ element: HTMLElement | null, focus(options?), blur() }`. Group, radio
  group, label, and separator expose nothing.
- `useGhostDropdownMenu({ open, defaultOpen, onOpenChange, idNamespace })`
  returns `{ isOpen, open, close, toggle, triggerId, contentId }` for a custom
  root. It owns open state and IDs only; positioning, dismissal, and focus live
  in the parts.

## State model

- Binary open/closed on the root; content renders while open and, after closing,
  while its own [exit motion](/specs/presence#menu-list-exits) runs.
- `data-state="open" | "closed"` on trigger and content. Content is `closed` only
  during its exit.
- `data-placement` on content from `useFloating`.
- First-paint guard: `visibility: hidden` until `isPositioned`.
- `focusLastOnOpen` flag set when opened via `ArrowUp` on the trigger.

## Consumer data

The menu holds no domain collections. Checkbox and radio state are consumer-owned
via `v-model` props; the primitives emit updates only.

## Accessibility contract

WAI-ARIA APG **Menu Button** pattern. Child menus follow the
[nested-menu contract](/specs/submenu).

### Semantics

- Trigger: `aria-haspopup="menu"`, `aria-expanded`, `aria-controls` while open,
  `id`, `data-part="trigger"`. A native `<button>` host gets `type="button"`.
  Any other tag gets `role="button"` and `tabindex="0"` unless the consumer
  passes its own `role` or `tabindex`. A component host receives `disabled` and
  keeps its own semantics. A consumer `role` or `tabindex` is forwarded on every
  host, including a native `<button>` and a component host, so a trigger can
  leave the tab order inside a widget that manages focus itself.
- Content: `role="menu"`, `tabindex="-1"`, `id`, `data-part="content"`.
  `aria-labelledby` points at the trigger unless the consumer passes
  `aria-label` or `aria-labelledby`. A consumer `aria-labelledby` replaces the
  default; it is not appended to it. Content rendered without a
  `GhostDropdownMenuTrigger` has no default name. The default follows the APG
  menu button examples, so the menu takes the trigger's text or `aria-label`.
  A trigger that is itself named only through `aria-labelledby` does not pass
  that name on (accessible-name computation does not follow a second
  `aria-labelledby`), so label the content directly in that case.
- Items: `role="menuitem"`, `"menuitemcheckbox"`, or `"menuitemradio"`. The
  current item has `tabindex="0"` and every other item `tabindex="-1"`.
  `aria-disabled` when disabled, `aria-checked` on checkbox/radio items.
- Group and radio group: `role="group"`. Consumers name them with `aria-label`
  or `aria-labelledby`; a label part is not associated automatically. A disabled
  radio group also has `aria-disabled="true"`.
- Label: `data-part="label"` with deterministic `id` from `useGhostId` (not a
  menu item).
- Separator: `data-part="separator"` via `useGhostSeparator`.

### Keyboard interaction

| Key                     | Where          | Behavior                                                                |
| ----------------------- | -------------- | ----------------------------------------------------------------------- |
| `Enter` / `Space`       | Trigger        | Toggle open.                                                            |
| `ArrowDown` / `ArrowUp` | Closed trigger | Open; focus first / last item.                                          |
| `ArrowDown` / `ArrowUp` | Open menu      | Roving focus among enabled items; wraps at either end.                  |
| `Home` / `End`          | Open menu      | First / last enabled item.                                              |
| Printable key           | Open menu      | Typeahead among item labels.                                            |
| `Enter` / `Space`       | Checkbox item  | Toggle checked; menu stays open.                                        |
| `Enter` / `Space`       | Item / radio   | Activate (radio closes menu).                                           |
| `Escape`                | Open menu      | Close; restore focus to trigger.                                        |
| `Tab` / `Shift+Tab`     | Open menu      | Closes the menu and moves focus to the stop after / before the trigger. |

`Tab` is measured from the trigger, so a portaled menu's place in the document
does not matter. When the trigger is the last (or first) stop, focus continues
from the trigger as if the menu had not been open.

A native `<button>` trigger toggles through its own click. Other hosts handle
`Enter` and `Space` on `keydown`, except `Enter` on an `<a href>`, which keeps
the link's native activation (its click still toggles the menu).

Two item behaviors differ from the APG menu pattern, and both are deliberate:

- The APG lets `Space` check a radio item without closing the menu, and marks
  that behavior optional. Here `Enter`, `Space`, and a click all select the
  value and close the menu; a consumer keeps it open by preventing the `select`
  event.
- The APG has `Enter` activate an item and close the menu, and keeps the menu
  open only for `Space` on a checkbox item. Here both keys toggle a checkbox
  item and leave the menu open (see the open questions).

`Enter` and `Space` do not activate an ordinary or radio item while `Ctrl`,
`Alt`, or `Meta` is held, and typeahead ignores keys pressed with those modifiers.
Arrow keys, `Home`, and `End` pressed with them in an open menu are left to the
browser. On a closed trigger, `ArrowDown` and `ArrowUp` pressed with `Ctrl` or
`Meta` are too; with `Alt` they open the menu.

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
- The trigger is exempt from outside-pointer dismissal, so a press on it while
  the menu is open closes the menu through the trigger's own toggle.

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
  spacing, focus ring tokens, and `forced-colors` overrides. A hovered item is
  tinted with the text color at `--ghost-state-layer-hover`, as in Tabs, because
  `--ghost-elevation-2-bg` and the panel are both white in light mode.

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
- **Not covered yet:** no test passes a consumer `aria-labelledby` to the
  content. The unit test covers the default name and the `aria-label` override.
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

The shared [submenu specification](/specs/submenu) resolves child menus. Two
points stay open. Neither blocks approval of this contract, and the maintainer
decides each one:

- **Checkbox item on `Enter`.** `Enter` toggles a checkbox item and keeps the
  menu open, which differs from the APG. Keeping it means several options can
  be toggled with either key, in all three menu families. Closing on `Enter`
  would match the APG and change keyboard behavior for existing consumers.
- **Exported context types.** `GhostDropdownMenuContext` and
  `GhostDropdownMenuRadioGroupContext` are exported although the injection keys
  that would make them usable are not. Decide whether they are supported types
  before the manifests declare `beta`, because beta removals need migration
  notes.

## Long menus amendment (approved) {#long-menus-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-24** on behalf of @zprue743, under the maintainer's
> delegation of pull request decisions for 0.8.0, in
> [PR #1034](https://github.com/zprue743/ghostvue/pull/1034). It covers
> `GhostDropdownMenuContent`, `GhostContextMenuContent`,
> `GhostMenubarContent` and `GhostSubmenuContent` in `@ghostvue/vue` and
> `@ghostvue/themes`. It follows the select's
> [List size and position amendment](/specs/select#list-size-and-position-amendment).

### Problem

A themed menu with 50 items at 1000 x 700 was 1806px tall, ran off the window
and did not scroll. Keyboard focus moved to items nobody could see. A theme
could not simply scroll every menu, because a scrolling surface cuts off the
submenus rendered inside it, which is the default for `GhostSubmenuContent`.

### Contract {#long-menus-contract}

- **Available height.** While a menu is open and positioned, its content carries
  `--ghost-menu-available-height` in its inline style: the pixels it has on the
  side it opened on. A submenu opens beside its trigger and may shift, so it has
  the whole window height. The value follows scroll and resize.
- **Overflow.** The content also carries `data-overflow`: `vertical` when its
  items need more room than that, else `none`. An open submenu does not count
  toward its parent's height. Both hooks are public API. The headless parts set
  no size themselves.
- **Side.** `flip` still chooses the side: the preferred side if the menu fits
  there, else the other side if it fits there, else the side with more room.
- **Themed size.** The recipes cap a menu with `data-overflow="vertical"` at the
  available height less 8px, so it does not look cut off at the window edge, and
  scroll it. Every other menu renders as before.
- **Keyboard.** Arrow keys, `Home`, `End`, typeahead, focus on open and focus
  return from a submenu scroll the menu by the least that shows the item and its
  focus ring. The recipe states the ring's room as `scroll-padding-block`. A
  pointer press never scrolls the menu.
- **Resize.** A focused item that was visible stays visible. A menu the user
  scrolled away from it stays where it is.
- **Inline submenus.** A submenu inside a menu that scrolls is positioned
  `fixed`, so its parent does not cut it off. Its place in the document, name
  and focus order do not change. An app that puts `transform`, `filter`,
  `backdrop-filter` or `contain` on a scrolling menu still needs `portal` on
  the submenu, because those make the menu contain fixed boxes too.
- **The page** never scrolls for any of this.

### Accessibility

A sighted keyboard user can see the focused item in a long menu (WCAG 2.2
[2.4.7 Focus Visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)
and
[2.4.11 Focus Not Obscured](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)).
Roles, names, keys and focus order do not change.

### Implementation acceptance cases {#long-menus-acceptance-cases}

Browser cases use 50 items (`tests/e2e/menu-overflow.spec.ts`).

1. **Fits.** In all three hosts, with the trigger near the top and near the
   bottom of the window, the menu is inside the window on its side and scrolls.
2. **Keyboard.** The arrow keys, `Home`, `End`, typeahead and opening from the
   end keep the focused item and its ring visible. The page does not scroll.
3. **Resize.** Cases 1 and 2 hold after the window shrinks and grows while the
   menu is open. A menu the user scrolled away stays put.
4. **Submenus.** A long inline child of a long menu is whole, inside the window
   and reachable by pointer in all three hosts. Closing it shows its trigger
   again. A portaled child also fits.
5. **Short parent.** A short menu with a long child has `data-overflow="none"`
   and does not clip the child.
6. **Headless.** App CSS can cap a menu and its submenu without a theme.

### Compatibility

- `@ghostvue/vue`, minor. One inline custom property and one attribute on open
  content. Markup, props, events and types do not change.
- `@ghostvue/themes`, minor. Only a menu taller than its room looks different.

## Additions for 0.9.0 {#additions-0-9-0}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-26 for 0.9.0**, as written in
> [PR #1214](https://github.com/zprue743/ghostvue/pull/1214). **Implemented.** It covers `GhostDropdownMenu`, `GhostContextMenu`, `GhostMenubar` and
> the [submenus](/specs/submenu) inside them. Default marks are a contract
> change under [ADR 0013](../adr/0013-icon-strategy.md) rule 6, and they replace
> "Decorative menu icons" in the [non-goals](#non-goals) for these three marks
> only.

### Default marks {#menu-marks}

**Problem.** In a themed menu a checked item looks exactly like an unchecked one.
Only `aria-checked` tells them apart, so sighted users cannot see which options
are on, and every app has to draw its own mark. A submenu trigger also looks like
a plain item: nothing shows that it opens another menu.

| Item                                  | Mark                                  | Place                             | Replaced by a direct child with |
| ------------------------------------- | ------------------------------------- | --------------------------------- | ------------------------------- |
| Checkbox item, `data-state="checked"` | Check                                 | Inline start, before the label    | `data-part="item-indicator"`    |
| Radio item, `data-state="checked"`    | Dot                                   | Inline start, before the label    | `data-part="item-indicator"`    |
| Submenu trigger                       | Chevron that points to the inline end | Inline end, after everything else | `data-part="expand-indicator"`  |

- **No shift.** Unchecked checkbox and radio items keep the same empty space, so
  a label does not move when its item is toggled.
- **Lining up plain items.** They get no space by default. A direct child with
  `data-part="item-indicator"` is as wide as the mark in any item, so an empty one
  lines a plain item up with its neighbors. The guide shows it.
- **How it is painted.** A pseudo-element with `content: ''`, sized by
  `--ghost-action-icon-size`, filled with `currentColor` and cut with
  `clip-path`, like the
  [select's open mark](/specs/select#default-open-mark-amendment). Disabled
  items and both modes follow without extra tokens.
- **Direction.** The chevron follows the direction of the menu surface. It does not
  turn when a submenu near the window's edge opens on the other side. A portaled
  menu for a right-to-left region of a left-to-right page needs `dir` on its
  content, as its text does.
- **Where it applies.** Items whose nearest menu surface has `data-themed`, which
  the themed wrappers set. Headless menus stay unmarked, also inside a theme host
  or a themed menu.
- **Replace.** The app's own mark goes in a direct child with the attribute
  above and `aria-hidden="true"`. The default mark and its space are then gone
  for that item. An app that shows its mark only while checked keeps the element
  and changes its content.
- **Remove.** The rules have zero specificity in `@layer ghostvue-theme`, so
  `content: none` in any app rule is enough.
- **Accessibility.** The marks add no text, so names and typeahead do not
  change. `aria-checked` and `aria-expanded` still carry the state. In forced
  colors the marks are painted with system colors.

### Danger items {#menu-danger}

Themed `GhostDropdownMenuItem`, `GhostContextMenuItem` and `GhostMenubarItem`
get `tone?: 'neutral' | 'danger'`, default `'neutral'`, for an item that deletes
or cannot be undone.

```vue
<GhostDropdownMenuItem tone="danger" @select="remove">
  Delete invoice
</GhostDropdownMenuItem>
```

- `danger` writes `data-tone="danger"` on the item and colors its text with
  `--ghost-status-danger-fg`, also while it is hovered or focused. `neutral` writes nothing and looks as today.
- The text reaches 4.5:1 on the menu surface at rest, hovered and focused, in
  every theme and mode. `--ghost-text-danger` does not: it is about 3.8:1 on the
  hover tint in dark mode. A disabled danger item looks like any disabled item.
- Color is not the message. The label has to name the action, and forced colors
  show no difference.
- Checkbox items, radio items and submenu triggers do not get the prop.

### Icons, shortcuts and descriptions {#menu-item-content}

These need no new API. Typeahead already skips anything with
`aria-hidden="true"` and compares the start of the remaining text. The guide gets
one example with all three:

```vue
<GhostDropdownMenuItem
  aria-keyshortcuts="Control+D"
  aria-describedby="duplicate-hint"
  @select="duplicate"
>
  <CopyIcon aria-hidden="true" />
  <span>
    <span>Duplicate</span>
    <span id="duplicate-hint" aria-hidden="true">Creates a draft</span>
  </span>
  <span aria-hidden="true">Ctrl D</span>
</GhostDropdownMenuItem>
```

The label comes first among the visible texts, because typeahead starts there.
`aria-hidden` keeps the description out of the name, and `aria-describedby` still
reads it. `aria-labelledby` would do that too, but axe reports the item, because its
visible text is longer than its name (`label-content-name-mismatch`).

### Acceptance cases {#additions-acceptance-cases}

In all three menus and in a submenu, unless noted.

| Invariant                                                                                                                             | Violating example                                       | Evidence                                                                         |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| A checked item paints its mark, an unchecked one does not, and the label's position is the same in both                               | The label jumps sideways when the item is toggled       | Browser test: computed style and boxes before and after `Space`                  |
| A submenu trigger's chevron is at the inline end and points left when the surface is right-to-left                                    | The chevron points right in a right-to-left page        | Browser test: a right-to-left page, and a surface with its own `dir`             |
| A direct child with the attribute removes the default mark                                                                            | Two check marks side by side                            | Browser test; a nested element with the attribute does not count                 |
| Headless menus paint no default mark, inside a theme host and as a submenu of a themed menu; a themed submenu of a headless menu does | An app's own `::before` check is cut by our `clip-path` | Browser test on the headless examples and one mixed menu each way                |
| Names, roles and typeahead are the same with and without marks                                                                        | A text glyph in `content` joins the name                | Browser test: accessible names; axe with checked, danger and disabled items open |
| Marks stay visible in forced colors                                                                                                   | The background is dropped and the mark is gone          | Browser test with forced colors emulated                                         |
| Danger text has 4.5:1 on every state's background                                                                                     | A theme's danger text on the hover tint has 4.2:1       | `pnpm contrast` with the added pairs                                             |
| In the content example, typing `du` finds the item and its name is "Duplicate"                                                        | The name is "Duplicate Creates a draft Ctrl D"          | Browser test on the example                                                      |

Themed examples and showcases that draw the same marks drop their own. One keeps
its artwork to show the replacement. Visual baselines with open menus are
recorded again in the pinned container.

### Size and compatibility {#additions-compatibility}

- `@ghostvue/themes`, minor. About 0.3 kB of compressed CSS in each of the three
  menu recipes, measured on a prototype, so their size limits go up, and under
  0.1 kB for each themed item that takes `tone`. **Themed menus look different:**
  checked items and submenu triggers get a mark, and labels of checkbox and radio
  items move in by one icon. An app that draws its own mark shows two until it adds the attribute or
  removes its mark. An app that paints the same pseudo-element removes that rule.
  The Changeset says so.
- `@ghostvue/vue` does not change.
- **Difference from the shared conventions.** Actions start with
  [`tone="accent"`](../standards/public-api.md#convention-tone-variant); menu items
  start with `neutral`, because they are neutral today and a default must not change
  in place. Owner: the repository maintainers. Review: when the menus are promoted
  to `stable`.

### Not added in 0.9.0 {#not-added-0-9-0}

- **Item content parts** for icon, description, shortcut and trailing content.
  Plain elements [do it today](#menu-item-content).
- **A typeahead text prop.** `aria-hidden` already keeps other text out.
- **`defaultValue` on checkbox items.** `defaultChecked` does this and is the word
  HTML uses. A second name with a rule for which one wins enables nothing new. The
  [conventions](../standards/public-api.md#convention-models) name today's props.
- **An `items` prop.** Slots are typed and take any content. The select and
  combobox contracts [decline it](/specs/select#select-not-added) for the same reason.
- **Searchable menus.** A text field inside `role="menu"` breaks the menu's
  keyboard model. [GhostCommandPalette](/specs/command-palette) searches
  actions, and [GhostCombobox](/specs/combobox) searches values.
