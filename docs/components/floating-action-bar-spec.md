---
schemaVersion: 1.0.0
component: GhostFloatingActionBar
components:
  - GhostFloatingActionBar
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-floating-action-bar.manifest.json
  - packages/themes/manifests/ghost-floating-action-bar.manifest.json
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

# GhostFloatingActionBar specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#floating-action-bar-decisions) as written. Design approval only.

## Purpose and user problems

`GhostFloatingActionBar` shows actions for a selection, such as "3 selected:
Archive, Move, Delete", at the bottom of the view while a long collection
scrolls behind it.

**For a table, `GhostDataTablePreset` already has a place for this.** Its
`#bulkActions` slot, once enabled with `layout-slots`, appears with a selection
and returns focus to the select-all checkbox when the selection is cleared. Put
a [`GhostToolbar`](/specs/toolbar) in it. This component is for everything else
that can be selected (card grids, file lists, trees, boards and headless tables)
and for a bar that has to stay in view. There, apps get three things wrong:
focus is lost when the bar disappears under it, the bar covers the row that has
focus, and a screen reader user never learns that it appeared.

## Non-goals

- **Selection.** The bar does not know what is selected.
- **Running, confirming or undoing an action.**
- **A floating button** for one main action on a page.
- **A keyboard shortcut.** The bar exposes `focus()`, which an app can call from
  its own shortcut.
- **Overflow menus.** An app puts a [`GhostDropdownMenu`](/specs/dropdown-menu)
  in the bar.
- **Dragging, or a choice of position.**

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostFloatingActionBar`. Types: `GhostFloatingActionBarProps`,
`GhostFloatingActionBarMessages`, `GhostFloatingActionBarSlots`,
`GhostFloatingActionBarExposed`.

```vue
<FileGrid v-model:selected="selected" />
<GhostFloatingActionBar :open="selected.length > 0" label="File actions">
  <template #summary>{{ selected.length }} selected</template>
  <GhostButton @click="archive">Archive</GhostButton>
  <GhostButton @click="selected = []">Clear selection</GhostButton>
</GhostFloatingActionBar>
```

### Props and configuration

| Prop          | Type                                       | Default     | Contract                                                                                                        |
| ------------- | ------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------------------------- |
| `open`        | `boolean`                                  | required    | Whether the bar is shown. The app derives it from its selection. The bar never changes it.                      |
| `label`       | `string`                                   | required    | Names the toolbar inside the bar, and is used in the announcement.                                              |
| `returnFocus` | `(() => HTMLElement \| null) \| undefined` | `undefined` | Where focus goes when the bar closes with focus inside. Called once per close, after the update that closed it. |
| `messages`    | `Partial<GhostFloatingActionBarMessages>`  | see below   | The built-in text.                                                                                              |

```ts
export interface GhostFloatingActionBarMessages {
  /** Announced when the bar appears. "File actions available" */
  opened: (label: string) => string
}
```

`label` is a prop because the name belongs to the toolbar, not to the root.
`dir` and `loop` fall to the toolbar's own defaults and are not props.

### v-model contracts

None. There is no `update:open`, because only the app knows how to clear a
selection.

### Events, callbacks, slots, and exposed methods

| Slot      | Purpose                                                                        |
| --------- | ------------------------------------------------------------------------------ |
| `default` | The controls, inside the toolbar.                                              |
| `summary` | Optional text before the toolbar, such as the count. It describes the toolbar. |

No events. Attributes go to the bar, not to the status element. Exposed: `element`,
which is `null` while closed, and `focus(options?)`, which focuses the toolbar's
current stop and does nothing while the bar is closed.

## State model

Closed or open. While closed, only the empty status element is rendered. On
closing, the bar is `inert` at once and unmounts after its exit motion.

### Loading, empty, disabled, read-only, and error states

An app disables controls in the bar while an action runs. It keeps `open` true
until the action has finished, or the bar disappears from under the user.

### Async behavior

None.

## Consumer data

None.

## Accessibility contract

### Semantics and relationships

```html
<div class="ghost-floating-action-bar" data-part="root" data-state="open">
  <span data-part="summary" id="…">3 selected</span>
  <div role="toolbar" aria-label="File actions" aria-describedby="…">…</div>
</div>
<span data-part="status" role="status"></span>
```

- The status element is always rendered, is visually hidden, and announces
  `messages.opened` when the bar goes from closed to open. It does not repeat for
  each further selected item, and stays silent when the page loads with the bar
  open. An app that wants the count announced does that with its selection.

### Keyboard interaction

The toolbar's keys, unchanged: one Tab stop, arrow keys between controls, `Home`
and `End`. `Escape` is left alone, because the bar cannot clear a selection and
the key may belong to a dialog around it.

### Focus behavior

- **Opening never moves focus.** The user is still selecting.
- **Reaching it.** The bar is rendered where it is written, not in a portal, so it
  comes after the collection in the Tab order when it is written after it. In a
  collection with many Tab stops, the app adds a shortcut that calls `focus()`.
- **Closing with focus inside** moves focus to the first of these that is connected
  and focusable: `returnFocus()`, the element that had focus before it entered the
  bar, or the nearest focusable element before the bar in the document. If a
  control's own handler has already moved focus elsewhere, it stays there.
- **Focus in a menu or dialog opened from the bar counts as inside.** When that
  overlay closes and returns focus to a button that went away with the bar, the same
  order applies. This is the usual path: Delete, confirm, and the selection is gone.
- **Closing with focus anywhere else** moves nothing.
- **The bar never fully covers the focused element.** While open, it reserves
  its own height as bottom scroll padding on its nearest scroll container, and
  restores the previous value when it closes or unmounts. When the bar appears
  or grows over the focused element, it scrolls that element into view. Together
  this meets WCAG 2.2 SC 2.4.11 for focus that the browser moves. A collection
  that moves focus without scrolling has to reveal its own items, as
  `GhostBoard` does.

### Assistive technology expectations

Selecting the first item announces "File actions available" after the checkbox's
own state.

## Rendering and customization

`data-part="root | summary | toolbar | status"` and `data-state="open | closed"`.
The headless component sets only the scroll padding. The themed recipe uses
`position: sticky` at the bottom of the bar's container, centers the bar, and
uses elevation tokens. Sticky, not fixed, so at the end of the page the bar rests
below the last row instead of on top of it. Controls wrap on narrow screens, the
bar never exceeds the width of its container, and it respects the bottom safe
area. Its motion follows the presence and reduced-motion rules of other overlays.

## Environment behavior

### SSR and hydration

The server renders the bar when `open` is true. Scroll padding is set after mount.

### Mobile and touch

Controls keep their own sizes. With an on-screen keyboard open, a sticky bar stays
in its container and may be off screen.

## Performance

One `ResizeObserver` while open, for the bar's height.

## Composition

`GhostToolbar`, `useGhostPresence` and the visually hidden styles.

## Decisions {#floating-action-bar-decisions}

| Id  | Decision                                              | Alternative not taken                                                                                   |
| --- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| F1  | Build it for collections other than the preset table. | Only a recipe: a toolbar with sticky CSS. It would leave focus recovery and covered rows to each app.   |
| F2  | `open` belongs to the app, with no close event.       | A dismiss button inside the component, which cannot clear the selection.                                |
| F3  | In place and sticky.                                  | A portal with fixed position, which moves the bar to the end of the Tab order and covers the last rows. |
| F4  | Announce once, when it appears.                       | Moving focus to it, or announcing every change.                                                         |

## Test plan

| Invariant                                                   | A violation                                              | Evidence                                                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Closing with focus inside leaves focus on a usable element. | Focus on `<body>` after "Clear selection".               | Browser test for each of the three targets, after a delete confirmed in a dialog, and after a menu action. |
| Opening does not move focus.                                | A lost place while selecting with `Space`.               | Browser test that selects several items by keyboard, then operates the bar.                                |
| The focused element is never fully covered.                 | Selecting the bottom card puts the bar on top of it.     | Browser geometry in three engines: `Space` on the bottom visible item, then every Tab stop.                |
| The scroll container's own style is restored.               | A padding that stays after closing, or a lost app value. | Unit test with an existing inline value, and with two bars in one container.                               |

Also: exit motion with `inert`, the announcement once per opening, SSR, 320 pixel
width, long labels, RTL, and axe open and closed.

## Documentation plan

`docs/components/floating-action-bar.md` with a file grid, a shortcut that calls
`focus()`, and a note that table users start with the preset's `#bulkActions`
slot. The data table page links back.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. The data
table preset does not change. `open` has no `defaultOpen` and no `update:open`,
which differs from the usual pair, because the bar has no state of its own.
Maintainers review that before `stable`. Ships as `experimental`.
