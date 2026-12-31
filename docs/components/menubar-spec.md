---
schemaVersion: 1.0.0
component: GhostMenubar
components:
  - GhostMenubar
  - GhostMenubarMenu
  - GhostMenubarTrigger
  - GhostMenubarContent
  - GhostMenubarItem
  - GhostMenubarGroup
  - GhostMenubarLabel
  - GhostMenubarSeparator
  - GhostMenubarCheckboxItem
  - GhostMenubarRadioGroup
  - GhostMenubarRadioItem
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved the specification on 2026-12-17, together with the rest of the menus family, after an independent spec-versus-shipped review of the reconciled text whose recommended changes were all applied; recorded in PR #890: https://github.com/zprue743/ghostvue/pull/890. Non-blocking unresolved questions stay open. Design approval only; not merge approval of any implementation. zprue743 approved the 0.9.0 additions on 2026-12-26, as written in PR #1214: https://github.com/zprue743/ghostvue/pull/1214. Design approval only.'
manifests:
  - packages/vue/manifests/ghost-menubar.manifest.json
  - packages/vue/manifests/ghost-menubar-menu.manifest.json
  - packages/vue/manifests/ghost-menubar-trigger.manifest.json
  - packages/vue/manifests/ghost-menubar-content.manifest.json
  - packages/vue/manifests/ghost-menubar-item.manifest.json
  - packages/vue/manifests/ghost-menubar-group.manifest.json
  - packages/vue/manifests/ghost-menubar-label.manifest.json
  - packages/vue/manifests/ghost-menubar-separator.manifest.json
  - packages/vue/manifests/ghost-menubar-checkbox-item.manifest.json
  - packages/vue/manifests/ghost-menubar-radio-group.manifest.json
  - packages/vue/manifests/ghost-menubar-radio-item.manifest.json
  - packages/themes/manifests/ghost-menubar.manifest.json
  - packages/themes/manifests/ghost-menubar-item.manifest.json
  - packages/themes/manifests/ghost-menubar-content.manifest.json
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
  - question: 'useGhostMenubar is a public export whose return value is the internal coordination context (registerMenu, unregisterMenu, closeAllExcept, getMenubarElement, and the unused focusNextTabStopAfterMenubar), and the entry also exports the internal GhostMenubarContext, GhostMenubarMenuInternalContext, and GhostMenubarMenuRegistration types. Trim or mark these internal before the manifests declare beta, or accept them as supported API?'
    blocking: false
---

# GhostMenubar specification

**Status:** Approved on 2026-12-17 by @zprue743 with the rest of the menus family, after an independent review of the reconciliation (2026-12-15) whose recommended changes were all applied; recorded in [PR #890](https://github.com/zprue743/ghostvue/pull/890).

The approved [nested-menu contract](/specs/submenu) covers child menus and switching between top-level menus.

> **Amendment (approved 2026-12-24):** menus longer than the room on their
> side are specified in the shared
> [Long menus amendment](/specs/dropdown-menu#long-menus-amendment).

> **Approved on 2026-12-26 for 0.9.0, implemented:** marks for checked items and submenus,
> and danger items.
> See [Additions for 0.9.0](/specs/dropdown-menu#additions-0-9-0) in the
> dropdown menu specification.

## Purpose and user problems

`GhostMenubar` exposes a horizontal **menubar** (`role="menubar"`) of
`GhostMenubarMenu` children. Each menu is anchored to a
top-level `role="menuitem"` trigger. It composes overlay primitives
(`useDismissableLayer`, `useFloating`, `GhostPortal`, `useFocusScope`,
`useControllableState`, `useGhostId`) with `useGhostMenuCollection` and
`useRovingFocus` so applications get WAI-ARIA APG **Menubar** behavior: one tab
stop on the bar, horizontal roving among top-level triggers, opening adjacent
menus when a menu is already open, Down/Enter/Space to open, Escape to close and
restore trigger focus, Home/End on the bar and in menus, and typeahead in open
menus—without reimplementing keyboard wiring.

## Non-goals

- Menu button in isolation (`GhostDropdownMenu` remains the menu-button pattern).
- Modal dialog, popover disclosure, tooltip, or native `<select>` semantics.
- Decorative chrome, swipe gestures, or animation hooks beyond `data-state`.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostMenubar` (`role="menubar"` root; coordinates menus)
- `GhostMenubarMenu` (per-menu open state and context; renderless)
- `GhostMenubarTrigger` (top-level `menuitem` with `aria-haspopup="menu"`)
- `GhostMenubarContent` (positioned dismissable floating `role="menu"`)
- `GhostMenubarItem`, `Group`, `Label`, `Separator`, `CheckboxItem`,
  `RadioGroup`, `RadioItem` (same contracts as dropdown menu items)
- `useGhostMenubar`, `useGhostMenubarMenu` (composables)
- `useGhostMenuCollection`, `getMenuItems`, `focusFirstMenuItem`,
  `focusLastMenuItem`, `useRovingFocus` (shared primitives)
- Types mirroring dropdown placement/options plus menubar-specific props

Themed exports from `@ghostvue/themes`: all parts as thin `defineComponent`
wrappers plus `ghost-menubar.css` via `default.css`.

### Props and configuration

#### `GhostMenubar` (root)

| Prop  | Type                  | Default | Contract                                  |
| ----- | --------------------- | ------- | ----------------------------------------- |
| `as`  | `string \| Component` | `'div'` | Menubar container element.                |
| `dir` | `'ltr' \| 'rtl'`      | omitted | Text direction for horizontal arrow keys. |

`dir` is rendered as the root's `dir` attribute. When it is omitted, the arrow
keys follow the bar's computed direction, so an inherited `dir="rtl"` on an
ancestor mirrors them too. Other attributes, including `aria-label`, `class`,
and `style`, fall through to the root.

#### `GhostMenubarMenu` (menu root)

| Prop          | Type                   | Default     | Contract                           |
| ------------- | ---------------------- | ----------- | ---------------------------------- |
| `open`        | `boolean \| undefined` | `undefined` | Controlled open state.             |
| `defaultOpen` | `boolean`              | `false`     | Initial open in uncontrolled mode. |

#### `GhostMenubarTrigger`

| Prop       | Type                         | Default    | Contract                                        |
| ---------- | ---------------------------- | ---------- | ----------------------------------------------- |
| `as`       | `GhostMenubarTriggerElement` | `'button'` | Host element; `role="menuitem"` on the menubar. |
| `disabled` | `boolean`                    | `false`    | Skips roving; not activatable.                  |

A disabled trigger uses native `disabled` on `<button>` and
`aria-disabled="true"` with no `tabindex` on other tags, so it is not focusable.
A consumer `onClick` or `onKeydown` listener runs before the trigger's own
handling, and `event.preventDefault()` in it cancels that handling. A disabled
trigger does not call either listener.

#### `GhostMenubarContent`

Same floating props as `GhostDropdownMenuContent`; default `placement`
is `'bottom-start'`. Default `portal` is `true`. With the theme, `offset`
defaults to `6`; see [Popup position](../standards/public-api.md#convention-popup-position).

Item, group, label, separator, checkbox, and radio parts match
`GhostDropdownMenu*` contracts (including `v-model` on checkbox/radio group).

### v-model contracts

- `GhostMenubarMenu`: `open` + `update:open` (`v-model:open`).
- Checkbox and radio items: same as dropdown menu. `GhostMenubarCheckboxItem`
  takes `checked` + `update:checked` (`v-model:checked`) or `modelValue` +
  `update:modelValue` (`v-model`); `checked` wins when both are set.

### Events, slots, and exposed methods

- `GhostMenubarMenu` emits `update:open`. Its default slot receives
  `{ open: boolean, close: () => void }`.
- Trigger, content, item, checkbox item, and radio item expose
  `{ element, focus, blur }`. `GhostMenubar` exposes `{ element }`. The other
  parts expose nothing.
- `useGhostMenubarMenu({ open, defaultOpen, onOpenChange })` returns
  `{ isOpen, open, close, toggle, triggerId, contentId }`, the same shape as
  `useGhostDropdownMenu`. `useGhostMenubar` returns the coordination context the
  parts share; whether that is supported API is an open question.

## State model

- At most one `GhostMenubarMenu` is open at a time; opening another closes the rest.
  When several start open, the first one stays open.
- Binary open/closed per menu; content renders while open and, after closing, while
  its own [exit motion](/specs/presence#menu-list-exits) runs. A menu that another
  one replaces goes at once.
- `data-state` on triggers and content; `data-part` hooks on all parts.

## Consumer data

No domain collections on the menubar. Checkbox/radio state is consumer-owned via
`v-model`.

## Accessibility contract

WAI-ARIA APG **Menubar** pattern with a menu per top-level item.

### Semantics

- Menubar root: `role="menubar"`, `data-part="root"`. It has no default name;
  pass `aria-label` or `aria-labelledby`, which matters most when a page has
  more than one menubar.
- Trigger: `id`, `role="menuitem"`, `aria-haspopup="menu"`, `aria-expanded`,
  `aria-controls` while open, `data-part="trigger"`. A native `<button>` host
  gets `type="button"`. One trigger has `tabindex="0"` and the others
  `tabindex="-1"`.
- Content: `role="menu"`, `tabindex="-1"`, `data-part="content"`.
  `aria-labelledby` points at the trigger unless the consumer passes
  `aria-label` or `aria-labelledby`. A consumer `aria-labelledby` replaces the
  default. The top-level item that opens a menu is that menu's label in the APG
  menubar pattern, and the [nested-menu contract](/specs/submenu) names child
  menus the same way.
- Items: `menuitem` / `menuitemcheckbox` / `menuitemradio` as in dropdown menu.

### Keyboard interaction

| Key                             | Where             | Behavior                                                                                    |
| ------------------------------- | ----------------- | ------------------------------------------------------------------------------------------- |
| `Tab`                           | Menubar           | Single tab stop into the bar; Tab moves out.                                                |
| `ArrowLeft` / `Right`           | Menubar (trigger) | Roving focus among triggers (wrap); if a menu is open, close it and open the adjacent menu. |
| `ArrowDown` / `Enter` / `Space` | Closed trigger    | Open menu; focus first item (`ArrowUp` on trigger focuses last item).                       |
| Menu keys                       | Open menu         | Same as `GhostDropdownMenu` via `useGhostMenuCollection`.                                   |
| `Home` / `End`                  | Menubar triggers  | First / last enabled trigger.                                                               |
| `Escape`                        | Open menu         | Close; restore focus to owning trigger.                                                     |
| `ArrowLeft` / `Right`           | Open menu         | Close it and open the previous / next menu, mirrored in RTL.                                |
| `Tab` / `Shift+Tab`             | Open menu         | Close; move to the stop after / before the bar.                                             |

With a single enabled trigger there is no adjacent menu, so `ArrowLeft` and
`ArrowRight` leave the open menu and its focus unchanged. `ArrowLeft`,
`ArrowRight`, `Home`, and `End` pressed with `Ctrl`, `Alt`, or `Meta` are left to
the browser. So are `ArrowDown` and `ArrowUp` pressed with `Ctrl` or `Meta` on a
closed trigger; with `Alt` they open the menu.

Item activation and its two differences from the APG (radio items close on
`Space`; checkbox items stay open on `Enter`) are specified once in the
[dropdown menu specification](/specs/dropdown-menu).

### Focus behavior

- `useRovingFocus` on the menubar root for horizontal trigger roving (one tab stop).
- On menu open: `focusFirstMenuItem` / `focusLastMenuItem` on content after positioned.
- On dismiss by Escape, selection, or an outside press without a focusable target:
  focus returns to the trigger, unless a `select` handler already moved it to
  another live control.

## Rendering and customization

- `GhostMenubarMenu` is renderless; `GhostMenubar` renders the bar container with
  class `ghost-menubar`.
- Content uses class `ghost-menubar-content`; themed tokens mirror dropdown menu.
  Consumer `class` and `style` merge with the library class and floating
  position styles.

## Environment behavior

### SSR and hydration

- `useGhostId` for SSR-safe IDs; closed menus render triggers only.
- Overlay composables guard browser APIs in `onMounted`.
- SSR hydration fixture with `expectSsrHydration`.

### Mobile and touch

- Outside pointer dismissal covers mouse, touch, and pen.
- A press on a trigger toggles its menu. While another menu is open, the press
  switches to the pressed trigger's menu.
- While a menu is open, hovering another trigger switches to its menu and moves
  focus to that menu's first enabled item. The click that follows the hover does
  not close it again.

## Performance

- Floating and dismiss listeners active only while a menu content is mounted and open.

## Composition

- `useGhostMenubarMenu` reuses `useGhostDropdownMenu` with menubar-specific ID
  namespaces.
- `useGhostMenubar` registers menus and enforces a single open menu.
- Roving focus on the menubar root, and the internal menu root shared with dropdown
  and context menus on each content.

## Test plan

- **Unit (`GhostMenubar.test.ts`):** controlled/uncontrolled open; single open menu;
  menubar roving; arrow opens adjacent when open; trigger `aria-*`; menu roving,
  typeahead, Escape; checkbox/radio behavior.
- **SSR:** closed menubar and `overlay-ssr` / `expectSsrHydration` fixture.
- **Theme CSS integration:** token-only stylesheet.
- **E2E (`ghost-menubar.spec.ts`):** axe, horizontal navigation, open adjacent,
  Down open, items, checkbox, radio, Escape.
- **E2E (`ghost-menubar-keyboard.spec.ts`):** every documented key on the bar and in
  menus with real focus, including where `Tab` and `Shift+Tab` land.
- **Cross-browser (`rtl-roving.spec.ts`, `@cross-browser`):** RTL layout order
  and mirrored arrows between closed triggers with real focus in Chromium,
  Firefox, and WebKit. No engine differences found; focus and ARIA assertions are shared.
- **Visual:** Docker baselines for headless and themed examples.

## Documentation plan

- `docs/components/menubar.md` with headless and themed examples.
- Executable examples `menubar/basic`, `menubar/themed`.

## Compatibility and release impact

- Additive minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.

## Open architectural questions

The shared [submenu specification](/specs/submenu) resolves child navigation and top-level switching.
One point stays open. It does not block approval of this contract, and the
maintainer decides it:

- **Composable and context exports.** `useGhostMenubar` is exported, and what
  it returns is the coordination context the parts share: `registerMenu`,
  `unregisterMenu`, `closeAllExcept`, `getMenubarElement`, `triggerTabStop`,
  `hasOpenMenu`, `moveTriggerFocus`, `openAdjacentMenu`, and
  `focusNextTabStopAfterMenubar`, which nothing calls. The entry also exports
  the `GhostMenubarContext`, `GhostMenubarMenuInternalContext`, and
  `GhostMenubarMenuRegistration` types. Accepting them makes that wiring part of
  the beta contract. Trimming them or marking them internal first keeps the
  supported surface to the parts and `useGhostMenubarMenu`.
