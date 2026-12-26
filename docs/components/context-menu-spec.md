---
schemaVersion: 1.0.0
component: GhostContextMenu
components:
  - GhostContextMenu
  - GhostContextMenuTrigger
  - GhostContextMenuContent
  - GhostContextMenuItem
  - GhostContextMenuGroup
  - GhostContextMenuLabel
  - GhostContextMenuSeparator
  - GhostContextMenuCheckboxItem
  - GhostContextMenuRadioGroup
  - GhostContextMenuRadioItem
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the menus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-context-menu.manifest.json
  - packages/vue/manifests/ghost-context-menu-trigger.manifest.json
  - packages/vue/manifests/ghost-context-menu-content.manifest.json
  - packages/vue/manifests/ghost-context-menu-item.manifest.json
  - packages/vue/manifests/ghost-context-menu-group.manifest.json
  - packages/vue/manifests/ghost-context-menu-label.manifest.json
  - packages/vue/manifests/ghost-context-menu-separator.manifest.json
  - packages/vue/manifests/ghost-context-menu-checkbox-item.manifest.json
  - packages/vue/manifests/ghost-context-menu-radio-group.manifest.json
  - packages/vue/manifests/ghost-context-menu-radio-item.manifest.json
  - packages/themes/manifests/ghost-context-menu.manifest.json
  - packages/themes/manifests/ghost-context-menu-item.manifest.json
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
    applicable: false
    reason: 'No dedicated section: menu items are consumer-authored slot children with no data-driven collection or virtualization; positioning reuses useFloating.'
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions:
  - question: 'The default trigger is a focusable span with no role that carries aria-haspopup="menu" (and aria-disabled when disabled). ARIA 1.2 deprecates both attributes on a generic element. Keep them, drop them from the default host, or give the trigger a role? Decide with the assistive-technology review required for stable.'
    blocking: false
  - question: 'The package entry exports GhostContextMenuContext and GhostContextMenuRadioGroupContext, which describe internal part wiring whose injection keys are not exported. Remove or mark them internal before the manifests declare beta, or accept them as supported types?'
    blocking: false
---

# GhostContextMenu specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the menus family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890). The composite trigger
amendment was approved separately.

The approved [nested-menu contract](/specs/submenu) covers child menus opened from this host.

> **Amendment (approved 2026-12-24):** menus longer than the room on their
> side are specified in the shared
> [Long menus amendment](/specs/dropdown-menu#long-menus-amendment).

> **Approved on 2026-12-26 for 0.9.0, not built yet:** marks for checked items and submenus,
> and danger items.
> See [Additions for 0.9.0](/specs/dropdown-menu#additions-0-9-0) in the
> dropdown menu specification.

## Purpose and user problems

`GhostContextMenu` exposes a **context menu** (right-click, long-press, and keyboard
context-menu shortcuts) anchored at the pointer. It reuses the same item model,
`useGhostMenuCollection` keyboard behavior, overlay dismissal, and focus restoration
patterns as `GhostDropdownMenu`, but positions the surface with `useFloating` against
a **virtual reference** at the event coordinates instead of a menu-button anchor.

Primary use cases include DataTable row actions and any surface where a right-click
or long-press should reveal actions without a visible menu button.

## Non-goals

- Menu **button** toggle semantics (`GhostDropdownMenu`).
- Modal dialog, popover, tooltip, or native `<select>` behavior.
- Opening when the trigger is `disabled` (the browser's own context menu shows)
  or when the consumer's `contextmenu` listener already called
  `event.preventDefault()` (neither menu shows).
- Decorative icons, swipe navigation, or custom animation contracts beyond
  `data-state`.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostContextMenu` (root state and context provider; renderless)
- `GhostContextMenuTrigger` (context target; not a menu button)
- `GhostContextMenuContent` (positioned, dismissable floating `role="menu"`)
- `GhostContextMenuItem` (`role="menuitem"`)
- `GhostContextMenuGroup` (logical grouping container)
- `GhostContextMenuLabel` (non-focusable section label)
- `GhostContextMenuSeparator` (horizontal rule between sections)
- `GhostContextMenuCheckboxItem` (`role="menuitemcheckbox"`)
- `GhostContextMenuRadioGroup` / `GhostContextMenuRadioItem` (`menuitemradio` set)
- `useGhostContextMenu` (composable for open state, IDs, and pointer anchor)
- Shared menu utilities remain `useGhostMenuCollection`, `getMenuItems`,
  `focusFirstMenuItem`, `focusLastMenuItem` from the existing module.

Themed exports from `@ghostvue/themes`: all parts above plus `ghost-context-menu.css`
via `default.css`.

### Props and configuration

#### `GhostContextMenu` (root)

| Prop          | Type                   | Default     | Contract                                           |
| ------------- | ---------------------- | ----------- | -------------------------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state. Omit for uncontrolled mode. |
| `defaultOpen` | `boolean`              | `false`     | Initial open state in uncontrolled mode.           |

#### `GhostContextMenuTrigger`

| Prop             | Type                             | Default  | Contract                                                             |
| ---------------- | -------------------------------- | -------- | -------------------------------------------------------------------- |
| `as`             | `GhostContextMenuTriggerElement` | `'span'` | Host element wrapping the context target.                            |
| `disabled`       | `boolean`                        | `false`  | Suppresses open gestures and keyboard shortcuts.                     |
| `longPressDelay` | `number`                         | `500`    | Milliseconds before a long-press opens the menu (touch/pen only).    |
| `focusTarget`    | `'self' \| 'descendant'`         | `'self'` | See the [composite trigger amendment](#composite-trigger-amendment). |

Opens on `contextmenu` (right-click), long-press (pointer hold without scroll),
`Shift+F10`, and the `ContextMenu` key when focus is on the trigger or inside
it. Consumer `onContextmenu`, `onKeydown`, and `onPointerdown` listeners run
first, and `event.preventDefault()` in one of them cancels that way of opening. Does not open on primary click
or tap. Calls `preventDefault()` on `contextmenu` only when it requests an open:
not while `disabled`, and not when the consumer's `onContextmenu` already
prevented the event. A controlled owner that refuses the request still gets no
native menu, because the refusal is known only after the event.

#### `GhostContextMenuContent`

Same floating and portal props as `GhostDropdownMenuContent` (`placement`, `offset`,
`flip`, `shift`, `strategy`, `portal`, `portalTo`). Default `placement` is
`bottom-start` relative to the virtual pointer anchor, and default `strategy` is
`'fixed'` because the anchor is in viewport coordinates.

#### Items, checkbox, radio, label, separator, group

Behavior matches `GhostDropdownMenu` counterparts (roles, `v-model` contracts,
`select` emits, disabled skip, checkbox stays open, radio closes unless
`preventDefault()`).

### v-model contracts

- `GhostContextMenu`: `open` + `update:open` (`v-model:open`).
- `GhostContextMenuCheckboxItem`: `checked` + `update:checked`
  (`v-model:checked`), or `modelValue` + `update:modelValue` (`v-model`).
  `checked` wins when both are set.
- `GhostContextMenuRadioGroup`: `modelValue` + `update:modelValue`.

### Events, slots, and exposed methods

- Root default slot: `{ open: boolean, close: () => void }`.
- Trigger, content, item, checkbox item, and radio item expose
  `{ element, focus, blur }`. The other parts expose nothing.
- `useGhostContextMenu({ open, defaultOpen, onOpenChange })` returns
  `{ isOpen, open, close, openAtPointer(x, y), pointerPosition,
virtualReference, triggerId, contentId }` for a custom root.

## State model

- Binary open/closed on the root; content renders while open and, after closing,
  while its own [exit motion](/specs/presence#menu-list-exits) runs.
- Pointer coordinates are captured each time open is requested. Invoking the menu
  again while it is open closes any child menu, moves the menu to the new point,
  and focuses its first enabled item.
- A second right-click is two steps: the secondary press dismisses the open menu
  as an outside press, and the `contextmenu` event that follows opens it again.
  `update:open` therefore reports `false` and then `true`. A controlled owner
  that ignores the `false` keeps the menu mounted and still gets the new point.
- `data-state` on trigger and content matches dropdown conventions.
- First-paint guard: `visibility: hidden` until `useFloating` resolves `isPositioned`.

## Accessibility contract

WAI-ARIA APG **Menu** pattern (context menu variant):

### Semantics

- Trigger: `id`, `tabindex="0"` (a consumer `tabindex` replaces it),
  `aria-haspopup="menu"`, `aria-controls` while open, `data-part="trigger"`. It
  has no role of its own and no `aria-expanded`: it is not a menu button, and
  its default `span` host does not support the attribute. A disabled trigger
  keeps its tab stop and has `aria-disabled="true"`. Whether a roleless host
  should carry `aria-haspopup` and `aria-disabled` is an open question.
- Content: `role="menu"`, `tabindex="-1"`, `data-part="content"`. Consumers name it
  with `aria-label`. The trigger is not used as a default name because it can wrap
  a whole row or region.
- Items: same roles and `data-part` hooks as `GhostDropdownMenu`.

### Keyboard interaction

| Key                     | Where     | Behavior                                                 |
| ----------------------- | --------- | -------------------------------------------------------- |
| `ContextMenu`           | Trigger   | Open at the center of the trigger's rect.                |
| `Shift+F10`             | Trigger   | Open at the center of the trigger's rect.                |
| `Escape`                | Open menu | Close; restore focus to trigger.                         |
| Arrow/Home/End/typeable | Open menu | Same as `useGhostMenuCollection` (shared with dropdown). |
| `Tab` / `Shift+Tab`     | Open menu | Close; move to the stop after / before the trigger.      |

Both opening keys also work while focus is on an element inside the trigger.
The menu still anchors to the trigger's rect, focus moves to the trigger, and
focus returns to the trigger on close, not to the inner element. Use
`focusTarget="descendant"` when focus must return to the inner element.

Item activation and its two differences from the APG (radio items close on
`Space`; checkbox items stay open on `Enter`) are specified once in the
[dropdown menu specification](/specs/dropdown-menu).

### Focus behavior

- On open after positioned: `focusFirstMenuItem` on content (no “focus last” on
  context open).
- On close (Escape, outside press without a focusable target, item/radio select):
  focus returns to the trigger, unless a `select` handler already moved it to
  another live control.
- A pointer or keyboard open moves focus to the trigger first, so the trigger is
  the element focus returns to.
- The trigger is not exempt from outside-pointer dismissal: a primary press on it
  closes the menu, and a secondary press reopens the menu at the new point. This
  matches a platform context menu, where a click on the content the menu belongs
  to dismisses it. The trigger is a region, not a toggle button, so exempting it
  would leave no way to dismiss the menu by clicking the row it was opened for.
  The pressed trigger (or the focusable element pressed inside it) takes focus.

## Rendering and customization

- Root: renderless provider.
- Content: class `ghost-context-menu-content`, `data-part="content"`. Consumer
  `class` and `style` merge with the library class and floating position styles.
- Themed CSS mirrors dropdown menu tokens on `.ghost-context-menu-content`.

## Environment behavior

### SSR and hydration

Closed menus render trigger only (`v-if` content). `useGhostId` supplies SSR-safe IDs.
Integration: `tests/integration/ssr-hydration.test.ts` closed fixture.

### Mobile and touch

Long-press opens only when the pointer stays within a small movement threshold and
the delay elapses; `pointercancel`, `pointerup`, and scroll-like movement cancel the
timer. Native `contextmenu` may still fire on long-press on some platforms. After
a long-press opens the menu, that one echo is suppressed; the next press starts a
new gesture and is handled normally.

## Composition

- `useGhostContextMenu` for open state, IDs, and virtual reference coordinates.
- `useFloating` with a virtual `ReferenceElement`.
- `useDismissableLayer`, `useFocusScope`, `GhostPortal` (same overlay stack as dropdown).
- The internal menu root shared with dropdown menus and menubars for item
  keyboard behavior, dismissal, and nested levels.

## Test plan

- **Unit (`packages/vue/src/GhostContextMenu.test.ts`):** controlled/uncontrolled
  open; right-click opens at coordinates; long-press timing and cancel on move/up;
  no open on quick tap; `contextmenu` default not prevented when disabled; keyboard
  open; menu collection behavior; focus restore; native context menu not prevented
  when menu does not open.
- **SSR (`tests/integration/ssr-hydration.test.ts`):** closed menu hydration fixture.
- **Theme CSS (`tests/integration/ghost-context-menu-theme-css.test.ts`):** token-only
  stylesheet.
- **E2E (`tests/e2e/context-menu.spec.ts`):** axe, open via contextmenu, item
  activation, Escape, disabled item, repositioning, nested menus, touch. The
  disabled trigger is covered by the unit tests.
- **E2E (`tests/e2e/ghost-context-menu-keyboard.spec.ts`):** every documented key with
  real focus, where `Tab` and `Shift+Tab` land, a second right-click, and a primary
  press on the trigger.
- **Visual:** `context-menu/basic` and `context-menu/themed` via Docker baselines.

## Documentation plan

- `docs/components/context-menu.md` with headless and themed examples (including
  DataTable-style row target).
- Executable examples under `examples/context-menu/`.

## Compatibility and release impact

- Additive minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
- Additive changes to `use-ghost-menu-collection.ts` only if required (must not alter
  dropdown behavior).

## Open architectural questions

The shared [submenu specification](/specs/submenu) resolves layering, focus, and dismissal.
Two points stay open. Neither blocks approval of this contract, and the
maintainer decides each one:

- **Popup attributes on the default trigger.** The default `span` trigger has
  no role but carries `aria-haspopup="menu"`, and `aria-disabled="true"` when
  disabled. ARIA 1.2 deprecates both on a generic element, the same reason this
  spec gives for omitting `aria-expanded`. Keeping them preserves the current
  markup and the automated checks pass. Dropping them from the default host
  leaves the tab stop announced by its content only, as in
  `focusTarget="descendant"`. Giving the trigger a role changes how every
  wrapped region is announced. Decide with the assistive-technology review that
  `stable` requires.
- **Exported types.** `GhostContextMenuContext` and
  `GhostContextMenuRadioGroupContext` are exported although the injection keys
  that would make them usable are not. Decide before the manifests declare
  `beta`.

## Composite trigger amendment {#composite-trigger-amendment}

> [!IMPORTANT]
> **Approved on 2026-12-01 by zprue743 with the
> [GhostListbox specification](/specs/listbox#approval).** This amendment
> adds one prop to `GhostContextMenuTrigger` so a context menu can serve a
> composite widget whose items hold focus, such as a listbox, tree, or grid.
> The default keeps the behavior above unchanged.

### Problem

Today the trigger is itself the focus target. It renders `tabindex="0"` and
`aria-haspopup="menu"`, moves focus to itself when a pointer opens the menu,
anchors keyboard opening to its own rect, and restores focus to itself on
close. Wrapped around a listbox, that adds an extra `Tab` stop, puts
`aria-haspopup` on an element that does not support it, takes focus away
from the option the user right-clicked, and returns focus to the wrapper
instead of the row.

### Proposed public API

| Prop          | Type                     | Default  | Contract                                                                                      |
| ------------- | ------------------------ | -------- | --------------------------------------------------------------------------------------------- |
| `focusTarget` | `'self' \| 'descendant'` | `'self'` | `'self'` is the behavior specified above. `'descendant'` makes the trigger a passive wrapper. |

With `focusTarget="descendant"`:

- **Markup.** The wrapper renders no default `tabindex` (a consumer
  `tabindex` still passes through) and no `aria-haspopup`, `aria-controls`,
  or `aria-expanded`. It keeps `data-part="trigger"` and `data-state`.
- **Before-open handshake.** A composite inside the wrapper (such as
  `GhostListbox`) registers a resolver with the nearest `descendant`-mode
  trigger through an internal injection. On every open path, after the
  existing `disabled` and `defaultPrevented` checks and immediately before
  opening, the trigger calls the resolver with the source (`pointer`,
  `long-press`, or `keyboard`) and the originating element: the `contextmenu`
  target, the element under the recorded `pointerdown` for long-press, or
  `document.activeElement` for `Shift+F10` / `ContextMenu`. The resolver may
  change focus and state (the listbox applies its selection rule here) and
  returns the **restore target** element, or `null` to veto. On a veto the
  menu does not open and the event is not default-prevented. The resolver
  and injection are not public API.
- **Without a registered composite**, a gesture opens only when, after the
  event has reached the wrapper, `document.activeElement` is an element
  inside the wrapper other than the wrapper itself and it is the event's
  target or contains it (for long-press, the recorded `pointerdown` target).
  That element is the restore target. Otherwise the menu does not open and
  the browser default is not suppressed.
- **Long-press report.** When a long-press opens the menu, the trigger tells
  the registered composite, so it can ignore the `click` that may follow
  when the finger lifts.
- **Pointer opening** (`contextmenu`, long-press) anchors at the pointer, as
  today, and does not move focus to the wrapper.
- **Keyboard opening** (`Shift+F10`, `ContextMenu`) anchors at the center of
  the restore target's rect instead of the wrapper's.
- **While open.** The wrapper is not exempt from outside-pointer dismissal in
  this mode. A pointer down anywhere inside the wrapper closes the menu under the base outside-pointer rule: no restore when the pointer target is or is inside a focusable element, otherwise restore to the restore target. The gesture then proceeds normally (a primary
  click selects the row it lands on). A secondary click reopens the menu
  through the handshake with a new restore target.
- **Close.** Every place this spec says "restore focus to the trigger" reads
  "restore focus to the restore target" in this mode, including `Escape`,
  item selection, and `Tab` with submenus. If the restore target is still
  connected, focusable, and not disabled, focus returns to it. If it was
  removed (for example by a Delete item) or became disabled while the menu was
  open (`aria-disabled="true"` on it or an ancestor), the trigger waits for the DOM update
  (`nextTick`) and then asks the registered composite to focus its current
  tab stop. Without a registered composite it focuses the first element
  inside the wrapper with `tabindex="0"` after that update, else leaves focus
  where the browser puts it. `Tab` from the open menu still closes without
  restoring focus, as today.
- **`disabled`** works as today, and the handshake is not called.

### Compatibility

Additive. Every existing usage keeps `focusTarget="self"`, and the existing
unit and e2e tests must pass unchanged. The listbox build adds tests for the
`descendant` mode: no tab stop and no `aria-haspopup` on the wrapper; the
handshake runs on right-click, long-press, and keyboard opening and not when
the trigger is disabled or the event is default-prevented; a veto opens
nothing and leaves the browser default; the long-press report; opening on a
focused descendant and not otherwise without a composite; keyboard
anchoring; a pointer down inside the wrapper closes the open menu; focus
restore; and the deferred restore through the composite when the restore
target was removed.
Changeset: covered by the GhostListbox minor Changeset for `@ghostvue/vue`.
