---
schemaVersion: 1.0.0
component: GhostCommandPalette
components:
  - GhostCommandPalette
  - GhostCommandPaletteTrigger
  - GhostCommandPaletteOverlay
  - GhostCommandPaletteContent
  - GhostCommandPaletteTitle
  - GhostCommandPaletteInput
  - GhostCommandPaletteList
  - GhostCommandPaletteItem
  - GhostCommandPaletteGroup
  - GhostCommandPaletteLabel
  - GhostCommandPaletteEmpty
  - GhostCommandPaletteSeparator
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: '@zprue743 approved resolved decisions in chat on 2026-11-22; recorded in PR #270. On 2026-12-25 zprue743 approved the pages, shortcuts and long lists amendment, in the text merged with this record, after an independent review whose blocking findings were applied. Design approval only; not merge approval of any implementation. On 2026-12-30 zprue743 approved the best match amendment, as written in PR #1437: https://github.com/zprue743/ghostvue/pull/1437. Design approval only; not merge approval of any implementation.'
manifests:
  - packages/vue/manifests/ghost-command-palette.manifest.json
  - packages/vue/manifests/ghost-command-palette-trigger.manifest.json
  - packages/vue/manifests/ghost-command-palette-overlay.manifest.json
  - packages/vue/manifests/ghost-command-palette-content.manifest.json
  - packages/vue/manifests/ghost-command-palette-title.manifest.json
  - packages/vue/manifests/ghost-command-palette-input.manifest.json
  - packages/vue/manifests/ghost-command-palette-list.manifest.json
  - packages/vue/manifests/ghost-command-palette-item.manifest.json
  - packages/vue/manifests/ghost-command-palette-group.manifest.json
  - packages/vue/manifests/ghost-command-palette-label.manifest.json
  - packages/vue/manifests/ghost-command-palette-empty.manifest.json
  - packages/vue/manifests/ghost-command-palette-separator.manifest.json
  - packages/themes/manifests/ghost-command-palette.manifest.json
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

# GhostCommandPalette specification

**Status:** Approved for [GHO-104](https://linear.app/ghost-vue/issue/GHO-104).
**Approved direction (@zprue743, 2026-11-17, Option A):** compose existing
`GhostDialog` with `useGhostCombobox` to deliver grouped command results, keyboard
highlight selection, and empty/loading presentation following the WAI-ARIA APG
[Combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/)
pattern. Consumers own filtering, async result updates, command execution, and
shortcut registration. The palette emits the selected command's stable identity
and requests close on selection, subject to controlled-state ownership. Examples
may demonstrate Cmd/Ctrl+K without installing a global listener. No global
command registry and no built-in fuzzy search.

**Dependencies:** [GhostDialog specification](/specs/dialog) (GHO-28),
[GhostCombobox specification](/specs/combobox) (GHO-32), and
[ADR 0012: Modal overlays](../adr/0012-modal-overlays.md).

> **Amendment (approved 2026-12-25):** patterns for nested pages, a shortcut and
> long lists, with no new API. See
> [Pages, shortcuts and long lists](#pages-and-shortcuts-amendment).

> **Amendment (approved 2026-12-30 for 0.12.0, implemented):** an opt-in prop that lets Enter run the best match. See
> [Enter runs the best match](#highlight-first-amendment).

## Purpose and user problems

`GhostCommandPalette` is a **modal command surface** for power-user workflows:
jumping to pages, running editor actions, switching themes, or invoking app
verbs from a single searchable list. Users open the palette (commonly via a
button or a documented keyboard chord such as Cmd/Ctrl+K), type to narrow
results, move through grouped commands with arrow keys, and activate a command
with Enter or pointer selection.

Applications need predictable overlay behavior (modal focus trap, scroll lock,
background isolation, focus restoration) without reimplementing combobox
semantics, live-region announcements, or stale async guards. The palette is a
**composition component**: it coordinates a `GhostDialog` modal shell with
`useGhostCombobox` combobox state behind a dedicated `GhostCommandPalette*` part
tree. v1 ships **only** that part tree — no documented hand-assembly recipe for
wiring `GhostDialog` and `GhostCombobox` without the palette root.

## Non-goals

- A global command or shortcut registry, default Cmd/Ctrl+K listener, or
  framework-wide keybinding engine.
- Built-in fuzzy search, internal filtering, query highlighting, or ranking.
- Executing commands inside the component (consumers handle `command` events).
- Persisted selection / form submit integration (`name`, hidden mirrors, or
  `modelValue` commit semantics like `GhostCombobox`).
- Multi-select or toggle commands.
- Creatable options, free-text values, or tag editing.
- Replacing `GhostDropdownMenu` action menus or `GhostCombobox` form fields.
- Virtualization implementation or bundled virtualizer dependency.
- Changing `GhostDialog` or `GhostCombobox` public contracts (including
  `GhostComboboxContent` floating behavior). The palette reuses documented
  dialog parts and `useGhostCombobox`; it does **not** mount
  `GhostComboboxContent` or call `useFloating` for the command list.

## Public API

### Parts and exports

Headless exports from `@ghostvue/vue`:

- `GhostCommandPalette` — renderless root providing `useGhostDialog` and
  `useGhostCombobox` context, coordinating dialog open state, search/loading,
  command selection, and polite announcements
- `GhostCommandPaletteTrigger` — optional control that opens the palette
  (wraps dialog trigger semantics)
- `GhostCommandPaletteOverlay` — modal backdrop while `open` and `modal=true`
- `GhostCommandPaletteContent` — modal dialog surface hosting the combobox
  (`role="dialog"`, `aria-modal="true"`)
- `GhostCommandPaletteTitle` — accessible dialog name (`h2`, linked via
  `aria-labelledby`)
- `GhostCommandPaletteInput` — combobox query field (`role="combobox"`)
- `GhostCommandPaletteList` — palette-owned listbox surface inside the dialog
  (always expanded while the dialog is open; no portal, no `useFloating`, and
  no dependency on `GhostComboboxContent`)
- `GhostCommandPaletteItem` — one selectable command (`role="option"`)
- `GhostCommandPaletteGroup` — optional `role="group"` wrapper for related
  commands
- `GhostCommandPaletteLabel` — group label (`id` for `aria-labelledby` on the
  group)
- `GhostCommandPaletteEmpty` — visible when the palette is open, not loading,
  and zero command items are registered
- `GhostCommandPaletteSeparator` — visual group divider (`role="none"`), built
  on `useGhostSeparator`; not a focus target
- `useGhostCommandPalette` — composable exposing reactive open/search/loading
  state, `close()`, `open()`, and `focusInput()`
- `useGhostCommandPaletteAsyncSearch` — thin re-export or alias of
  `useGhostComboboxAsyncSearch` documenting stale-response protection for async
  command lists (same `begin` / `isLatest` contract tied to root `search` events)
- Types: `GhostCommandPaletteProps`, `GhostCommandPaletteSlotProps`,
  `GhostCommandPaletteCommandPayload`, part prop/exposed/context types for each
  part listed above (including `GhostCommandPaletteSeparator`),
  `UseGhostCommandPaletteOptions`,
  `UseGhostCommandPaletteReturn`, `GhostCommandPaletteContext`,
  `UseGhostCommandPaletteAsyncSearchReturn`

Themed exports from `@ghostvue/themes`:

- The same part names with default modal shell, input, list, group, item, and
  empty styles via `--ghost-*` tokens (mirrors dialog + combobox theming
  patterns)

### Command identity and group semantics

Each `GhostCommandPaletteItem` **must** declare a stable string **`id`** that
uniquely identifies the command within the palette instance for the current
render (collisions are a development warning). The `id` is the command's
**public identity**: it is the only value emitted on selection. Optional
`textValue` supplies plain-text copy for announcements and the closed-state
label when applicable; when omitted, the item's default slot text content is
used.

`GhostCommandPaletteGroup` wraps related items. Groups are **presentational and
semantic only**: the component does not filter or sort by group. Each group
should include a `GhostCommandPaletteLabel` with a stable `id` so
`aria-labelledby` links the group to its name. Groups do not nest in v1. Item
order in the DOM is highlight traversal order (same contract as
`GhostComboboxOption`).

### Props and configuration

#### `GhostCommandPalette` (root)

| Prop            | Type                    | Default          | Contract                                                                                                              |
| --------------- | ----------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------- |
| `open`          | `boolean \| undefined`  | `undefined`      | Controlled dialog open state. Omit for uncontrolled.                                                                  |
| `defaultOpen`   | `boolean`               | `false`          | Initial open in uncontrolled mode.                                                                                    |
| `search`        | `string \| undefined`   | `undefined`      | Controlled query text. Omit for uncontrolled search.                                                                  |
| `defaultSearch` | `string`                | `''`             | Initial query when `search` is omitted.                                                                               |
| `loading`       | `boolean`               | `false`          | Shows loading presentation; announces via polite live region; sets `aria-busy` on the listbox.                        |
| `modal`         | `boolean`               | `true`           | Passed through to dialog: focus trap, scroll lock, inert siblings, overlay.                                           |
| `disabled`      | `boolean`               | `false`          | Prevents opening and disables input/items/trigger.                                                                    |
| `closeOnSelect` | `boolean`               | `true`           | When `true`, requests dialog close after a successful command selection (see Selection versus close timing).          |
| `closeOnEscape` | `boolean`               | `true`           | Whether `Escape` closes the dialog (combobox list close is subsumed by dialog close).                                 |
| `messages`      | `GhostComboboxMessages` | English defaults | Overrides loading, empty, and results-count polite strings (same type as `GhostCombobox`; English defaults built in). |

`search` updates on input `input` events (every keystroke). Root increments an
internal `searchRequestId` on each change and emits `search` with payload
`{ query: string, requestId: number }` (same monotonic contract as
`GhostCombobox`).

#### `GhostCommandPaletteTrigger`

Same contract as `GhostDialogTrigger` (`as`, `disabled`).

#### `GhostCommandPaletteOverlay` / `GhostCommandPaletteContent`

Same portal, modal, dismissal, and focus-target contracts as
`GhostDialogOverlay` / `GhostDialogContent`, with these palette-specific
defaults:

- `GhostCommandPaletteContent` sets `initialFocus` to resolve the command
  input when not overridden.
- `GhostCommandPaletteContent` default `closeOnOutsideClick` is `true` for
  `role="dialog"`.
- `GhostCommandPaletteList` renders in normal document flow inside content.
  Because `GhostComboboxContent` always anchors with `useFloating`, the palette
  list is a **separate part** that reads the same `useGhostCombobox` context and
  renders listbox semantics without importing or wrapping `GhostComboboxContent`.

Optional `returnFocus` / `initialFocus` on content follow
[`GhostDialogContent`](/specs/dialog) (GHO-209): resolvers run at activation and
close, supporting shortcut openers that are not the visible trigger.

#### `GhostCommandPaletteTitle`

Same as `GhostDialogTitle` (`as` default `'h2'`). **Required accessible name:**
modal palettes must expose a name via `GhostCommandPaletteTitle` or consumer
`aria-label` / `aria-labelledby` on content (reuse dialog **GHOST002** dev warning
when missing). There is no hidden default title; docs show a visually hidden
`Title` for icon-only chrome.

#### `GhostCommandPaletteInput`

Same presentation props as `GhostComboboxInput` (`as`, `disabled`, placeholder
via root or prop). Keyboard handling lives in **`GhostComboboxInput.vue`**
(`handleKeydown`), not in `useGhostCombobox` (which exposes `moveActive`,
`select`, and related APIs only).

`GhostCommandPaletteInput` **copies** that keydown handler so Arrow keys, `Home`,
`End`, `Escape`, and IME composition guards stay aligned with the combobox input.
**It does not import `GhostComboboxInput`** (palette avoids mounting combobox
chrome parts). `Enter` must **not** call `context.select()`: it reads
`activeOptionValue` and invokes palette `activateCommand(id)` instead.

Palette `activateCommand` emits `command`, optionally requests dialog close, and
never calls `select()`, never assigns combobox `modelValue`, and never replaces
the search query with the item's `textValue` (so consumers do not get spurious
`update:search` / `search` emissions or stale selected state on the next open).

#### `GhostCommandPaletteList`

Hosts the listbox (`role="listbox"`, `aria-labelledby` → input id,
`aria-busy` when loading). Static layout inside the dialog only: no
`placement`, `offset`, `flip`, `shift`, `strategy`, `portal`, or `portalTo`
props and no positioned `left`/`top` styles. Accepts consumer `class` / `style`
merge for scrollable max-height styling.

#### `GhostCommandPaletteItem`

| Prop        | Type      | Default     | Contract                                                                                      |
| ----------- | --------- | ----------- | --------------------------------------------------------------------------------------------- |
| `id`        | `string`  | (required)  | Stable command identity; registry `value` for highlight; emitted on `command`.                |
| `disabled`  | `boolean` | `false`     | Excluded from keyboard highlight and activation; `aria-disabled` / `data-state="disabled"`.   |
| `textValue` | `string`  | `undefined` | Plain label for AT and announcements; falls back to flattened default slot text when omitted. |

Primary pointer activation on an enabled item calls the same `activateCommand(id)`
path as `Enter` on a highlighted item (never `select()`).

#### `GhostCommandPaletteGroup` / `GhostCommandPaletteLabel`

Same group/label contract as `GhostComboboxGroup` / `GhostComboboxLabel`.

#### `GhostCommandPaletteSeparator`

Built on `useGhostSeparator`. Renders a visual divider between groups or items
with `role="none"` (presentational only; no keyboard target). Accepts consumer
`class` / `style` merge. `data-part="separator"`.

#### `GhostCommandPaletteEmpty`

Renders when the dialog is open, `loading` is `false`, and registered item
count is zero. No ARIA role (plain message); root live region announces the
empty result when appropriate.

### v-model contracts

| Role   | Prop     | Emit            | Uncontrolled initial |
| ------ | -------- | --------------- | -------------------- |
| Open   | `open`   | `update:open`   | `defaultOpen`        |
| Search | `search` | `update:search` | `defaultSearch`      |

There is **no** selection `modelValue`. Command choice is an event, not persisted
widget state. The palette does **not** call `useGhostCombobox`'s `select()` on
activation; combobox selection state must remain unset so reopening shows an
empty query (subject to consumer-controlled `search`) with no option marked
selected.

Open and search use `useControllableState`. Switching controlled ↔ uncontrolled
after setup is unsupported ([GHOST001](../warnings.md#ghost001)).

### Command activation (not `select()`)

`GhostComboboxInput` wires `Enter` to `context.select(active)`; `select()` in
`use-ghost-combobox.ts` commits `modelValue`, copies the option label into the
search field, and closes the list. That behavior is correct for form comboboxes
but wrong for a command palette: activation would emit `update:search` /
`search` (triggering consumer refetches) and leave a committed selection visible
on the next open.

Palette activation uses a dedicated **`activateCommand(id)`** path on the palette
root (invoked from `GhostCommandPaletteInput` on `Enter` and from
`GhostCommandPaletteItem` on pointer activation):

1. No-op when `disabled`, item disabled, or missing id.
2. Emit `command` with `{ id }` synchronously.
3. Do **not** call `select()`, do **not** mutate combobox selection / `modelValue`.
4. Do **not** write the item's `textValue` into `search` (query text stays as
   typed until close cleanup or explicit consumer control).
5. When `closeOnSelect` is `true`, continue with dialog close and search reset
   per [Selection versus close timing](#selection-versus-close-timing-and-controlled-rejection).

Highlight APIs (`moveActive`, `setActiveOptionByValue`, registry keyed by item
`id`) still use `useGhostCombobox`; only the commit primitive differs.

### Events, slots, and exposed methods

- `update:open` — `[open: boolean]` when the dialog should open or close.
- `update:search` — `[search: string]` on query changes.
- `search` — `{ query: string, requestId: number }` after each query change
  (alongside `update:search`).
- `command` — `GhostCommandPaletteCommandPayload`:

```ts
interface GhostCommandPaletteCommandPayload {
  /** Stable command identity from the selected item's `id` prop. */
  id: string
}
```

Emitted **synchronously** when the user activates an enabled item (Enter with
highlight on that item, or primary pointer activation). Not emitted for disabled
items or when the palette is `disabled`. The event is **not cancelable**
(fire-and-forget). Consumers run side effects here.

- Default slot receives `{ open, search, loading, close, focusInput }`.
- Each part exposes `{ element: HTMLElement | null, focus(options?: FocusOptions): void, blur(): void }`.
- Root / `useGhostCommandPalette`: `open()`, `close()`, `focusInput()`.

Slots on items and groups allow icons, shortcuts (`GhostKbd`), and secondary
description text; these are consumer markup, not parsed by the palette.

### Selection versus close timing and controlled rejection

On successful command activation:

1. Emit `command` with the item's `id` (step 1 always runs).
2. When `closeOnSelect` is `true`, request dialog close: emit `update:open`
   with `false` (uncontrolled internal state updates when not controlled).
3. Reset transient **search** to `defaultSearch` (`''` by default) as part of
   close cleanup (emit `update:search` and `search` with a new `requestId` when
   the query actually changes).
4. Dialog focus restoration runs via `GhostDialogContent` / `useFocusScope`
   (`returnFocus` resolver or saved opener).

When the parent **controls** `open` and rejects close (keeps `open === true`
after step 2):

- The `command` event has already fired; consumers must treat execution as
  idempotent if needed.
- Focus remains on the combobox input unless the consumer moves it.
- Search reset on close is **skipped** while the dialog stays open (the query
  stays as typed so the user can pick another command).

When the parent controls `search` and rejects a search reset during close, the
parent's `search` wins (same pattern as combobox controlled rejection).

`closeOnSelect: false` supports multi-invocation sessions (for example,
preview-then-confirm flows): search text **stays** after `command` and clears only
when the palette actually closes. Escape and explicit `close()` still dismiss.

## State model

| Surface | `data-part` | Notable state                                                 |
| ------- | ----------- | ------------------------------------------------------------- |
| Trigger | `trigger`   | `data-state="open" \| "closed"`                               |
| Overlay | `overlay`   | `data-state="open"` while mounted                             |
| Content | `content`   | `data-state="open"`; dialog role                              |
| Input   | `input`     | `data-state="open"` while dialog open                         |
| List    | `list`      | `data-part="list"`; hosts listbox                             |
| Item    | `item`      | `data-state="disabled"` when disabled; highlight via combobox |
| Empty   | `empty`     | visible per empty contract                                    |

- Dialog states: `'closed'` and `'open'`, matching `GhostDialog`: logical close
  releases focus, scroll lock, and background `inert` at once, and content and
  overlay unmount after their CSS exit motion
  ([presence spec](/specs/presence#state-model)).
- While the dialog is **open**, the internal combobox list is **held open**
  (`open === true` on the composed combobox). Closing the dialog tears down the
  list.
- Highlight: `aria-activedescendant` on the input references the active item;
  keyboard moves among **enabled** registered items in DOM order.

### Loading, empty, disabled, and overlapping states

| State             | Precedence / behavior                                                                                                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Disabled          | Blocks open, search, and selection; `aria-disabled` on input and trigger.                                                                                              |
| Loading           | Hides `GhostCommandPaletteEmpty`; polite "Loading results" announcement; listbox `aria-busy="true"`.                                                                   |
| Empty             | Open + `!loading` + zero registered items → show `GhostCommandPaletteEmpty`.                                                                                           |
| Loading ∧ results | When `loading` is `true` **and** items remain mounted, keep showing items (stale results) while announcing loading; consumer may clear items concurrently (see async). |

Disabled items remain visible but cannot be highlighted or activated.

### Async behavior

The palette does not await fetches. Consumers:

1. Listen to `search` / `update:search`.
2. Set `loading` while fetching.
3. Call `begin(payload.requestId)` from `useGhostCommandPaletteAsyncSearch`,
   then update command children only when `isLatest(payload.requestId)` is true.

Stale responses must not replace newer results, clear `loading`, or mount items
for an outdated query. Documentation and examples must include an
out-of-order response test (fast-then-slow race) mirroring
`GhostCombobox` async examples.

When options unregister during async replacement, highlight and announcements
update without emitting `command` or changing prior emissions.

## Consumer data

Commands are **compound children**, not object-array props. Consumers:

- Render `GhostCommandPaletteItem` nodes (possibly inside groups) for each
  command surfaced for the current query.
- Own filtering: mount/unmount or `v-if` items based on `search` and app logic.
- Own execution in the `command` handler (navigation, mutations, toasts).
- Own shortcut registration: global or local `keydown` listeners call `open()`;
  the palette does not register listeners.

Optional consumer convention (not enforced): keep a static command catalog in
application code keyed by the same `id` strings passed to items.

The component does not mutate consumer-owned catalogs or filter strings.

## Accessibility contract

### Semantics and relationships

- `GhostCommandPaletteTrigger`: `type="button"` when `as="button"`,
  `aria-haspopup="dialog"`, `aria-expanded`, `aria-controls` → content id.
- `GhostCommandPaletteContent`: `role="dialog"`, `aria-modal="true"` when
  `modal=true`, labelled by `GhostCommandPaletteTitle` or consumer
  `aria-label` / `aria-labelledby`.
- `GhostCommandPaletteInput`: `role="combobox"`, `aria-autocomplete="list"`,
  `aria-expanded="true"` while dialog open, `aria-controls` → listbox id,
  `aria-activedescendant` when highlight present.
- Listbox: `role="listbox"`, `aria-labelledby` → input id, `aria-busy` when
  loading. When open, not loading, and zero items, drop listbox role and show
  empty message as plain text (combobox pattern).
- Items: `role="option"`, not `aria-selected` persistently (no committed
  selection); disabled items use `aria-disabled="true"`.
- Groups: `role="group"` + `aria-labelledby` → label id.
- Polite live region on root announces loading transitions and result counts
  when not loading (count = registered **enabled** items, matching combobox).

Development: reuse `GHOST002` when dialog content lacks an accessible name.

### Keyboard interaction

Palette input keeps focus; the list does not take roving tabindex (APG combobox).
Input key handling is implemented in **`GhostCommandPaletteInput`** (copied from
`GhostComboboxInput.vue`); `useGhostCombobox` supplies highlight movement only.

| Key                     | Where (focus on input, dialog open) | Behavior                                                                            |
| ----------------------- | ----------------------------------- | ----------------------------------------------------------------------------------- |
| `ArrowDown` / `ArrowUp` | Input                               | `moveActive`; updates `aria-activedescendant` among enabled items.                  |
| `Enter`                 | Input                               | `activateCommand(highlighted id)` → `command` + optional close; **not** `select()`. |
| `Escape`                | Input / dialog                      | Dialog `closeOnEscape` closes palette; clears highlight; no `command`.              |
| Printable keys          | Input                               | Updates search; consumer updates items.                                             |
| `Home` / `End`          | Input                               | First / last enabled item highlight.                                                |
| `Tab` / `Shift+Tab`     | Inside dialog                       | Loops within modal dialog when `modal=true`.                                        |

IME composition guard matches `GhostComboboxInput` (`isComposing`, `keyCode` 229):
arrow keys, `Home`/`End`, `Enter`, and `Escape` do not move highlight or activate
until composition completes. Arrow keys and `Home`/`End` pressed with Alt,
Control, or Command, and `Home`/`End` pressed with Shift, are left to the
browser.

Documented **application** shortcut (for example Mod+K) is implemented in
examples via an explicit listener that calls `open()`; the palette does not
intercept keys while closed.

### Focus behavior

**Entry:** Opening moves focus to the command input via dialog `initialFocus`
(after `focusReady` / portal placement per dialog spec).

**While open:** Focus stays on the input for typing and list navigation
(`aria-activedescendant`). Pointer activation on items does not move persistent
focus to the list (mousedown prevention on non-focusable list chrome matches
combobox).

**Exit:** On close (selection with `closeOnSelect`, Escape, outside click,
`close()`), `useFocusScope` restores focus per `returnFocus` or the element that
was focused before open (including shortcut openers without a trigger).

**Cross-overlay:** Nested portaled overlays inside a modal palette follow
[ADR 0012](../adr/0012-modal-overlays.md) and the dialog e2e contract: a
portaled `GhostPopover` opened from a palette item owns `Tab` while focus is
outside the dialog root; inline (`portal=false`) popovers keep Tab bounded
inside the modal dialog.

**Combobox focus departure (GHO-166):** When focus leaves the combobox input
(and associated trigger/list widget) while the dialog stays open: **`modal=true`**
(the default) does **not** close the dialog (nested portaled overlays per
[ADR 0012](../adr/0012-modal-overlays.md) may take focus while the modal shell
stays open). **`modal=false`** closes the palette, following the combobox
focus-departure contract in [GHO-166](https://linear.app/ghost-vue/issue/GHO-166).
Closing the dialog always clears search (when close succeeds) and restores focus.

### Assistive technology expectations

- Opening announces dialog name (title).
- Result count announces when the item set stabilizes and `loading` is false.
- Loading announces on transition to `loading=true`.
- Empty state announces when the registry is empty and not loading.
- Activating a command does not require a separate "selected" announcement;
  consumers may announce action outcomes after `command`.

## Rendering and customization

Stable `data-part` hooks: `trigger`, `overlay`, `content`, `title`, `input`,
`list`, `item`, `group`, `label`, `separator`, `empty`. `data-state` mirrors
dialog/combobox where applicable.

Themed classes: `.ghost-command-palette-content`, `.ghost-command-palette-input`,
`.ghost-command-palette-list`, `.ghost-command-palette-item`, etc., using
`--ghost-*` tokens (scrim/elevation from dialog; list/input from combobox).

Consumer `class` / `style` merge on all parts. Highlighted item styling uses
focus-ring token inset on the active item (same rationale as themed combobox).

List region should support `overflow: auto` with a documented max-height token
for long command sets.

## Environment behavior

### SSR and hydration

`useGhostId` for dialog and combobox ids. Closed palette: SSR outputs trigger
only (dialog/combobox subtrees unmounted). `defaultOpen: true` is supported with
`expectSsrHydration` coverage for initially open palette (input + inline list).

### Mobile and touch

Modal layout; virtual keyboard edits the input; list scrolls inside content.
Outside tap dismisses when `closeOnOutsideClick` is enabled.

## Performance

No global listeners when closed. Filtering is O(n) consumer render cost. Item
registry bookkeeping matches combobox (insertion-ordered map, O(1) per item
update). Large command sets should use consumer-driven virtualization with stable
`id` values and mounted-slice highlight rules (documented pattern and example
only; **no** `virtualized` prop on the palette root). No internal fuzzy search.

## Composition

Internal implementation **composes** (does not fork):

- `GhostDialog` / `useGhostDialog` — overlay, content, focus trap, scroll lock,
  inert, dismissal (`GhostCommandPalette*` dialog parts delegate here)
- `useGhostCombobox` at the palette root — search, highlight, item registry,
  `aria-activedescendant`, polite live region, `searchRequestId` (without
  mounting `GhostCombobox` / `GhostComboboxContent` and **without** calling
  `select()` on activation)
- Palette-owned parts (`GhostCommandPaletteInput`, `GhostCommandPaletteList`,
  `GhostCommandPaletteItem`, group/label/empty) consume that context. Input
  keyboard behavior is **copied** from `GhostComboboxInput.vue`. The list part
  renders listbox markup in-flow without `useFloating` or `GhostComboboxContent`.
- `useControllableState`, `useGhostId`
- `useGhostComboboxAsyncSearch` (exposed as palette async helper)
- Palette root `activateCommand(id)` — emits `command`; never `select()`;

Palette root synchronizes dialog `open` with list availability while the dialog is
open. Item `id` values register as combobox option values for highlight only.

No `useRovingFocus` on the list. No new overlay primitives. No **public**
changes to `GhostCombobox` or `GhostComboboxContent` (palette does not mount
them; copying input keydown does not change combobox exports). No documented
manual Dialog + Combobox recipe — consumers use `GhostCommandPalette*`.

## Test plan

- **Vue unit:** `v-model:open` and `v-model:search`; monotonic `search.requestId`;
  `useGhostCommandPaletteAsyncSearch` stale discard; highlight + Enter/Escape;
  Enter / pointer activation never calls `select()`; search text unchanged on
  `command`; no combobox selection after close/reopen; disabled items skip
  `command`; `command` payload `id`; `closeOnSelect` true/false;
  loading hides empty; empty visibility; controlled `open` rejection after
  `command` keeps palette open without duplicate `command` on same activation;
  controlled `search` rejection on close; search reset when close succeeds;
  dialog `disabled` / `modal=false` passthrough; item registry order after
  filter/reorder; cleanup on unmount; collision warning for duplicate `id`;
  `GhostCommandPaletteSeparator` exposes `role="none"` and is not tab-focusable;
  root `messages` overrides change loading/empty/results announcements;
  **C4** `modal=true` stays open when focus leaves the combobox input;
  `modal=false` closes per GHO-166; **GHOST002** dev warning when dialog content
  lacks an accessible name
- **SSR:** `expectSsrHydration` for closed and `defaultOpen` palettes
- **E2E + axe:** keyboard-only activation path, `aria-activedescendant` sync,
  grouped labels, loading/empty announcements, focus trap and restore (trigger
  and programmatic opener), overlay/Escape dismiss, async example race,
  cross-overlay Tab with nested portaled popover inside modal palette, IME guard
  smoke (reuse combobox IME spec patterns where applicable)
- **Visual:** `command-palette/themed` via `pnpm test:visual:docker` after
  implementation
- **Types:** consumer compile fixture importing all exported types

## Documentation plan

After implementation (not in this spec-only PR):

- `docs/components/command-palette.md` API reference with `<GhostExample />`
  entries under `examples/command-palette/`:
  - `basic` — static grouped commands
  - `async` — `useGhostCommandPaletteAsyncSearch` + stale-response demo
  - `shortcut` — Mod+K listener calling `open()` without global registry
  - `themed` — token styling
  - keyboard hints — consumer markup **after** `GhostCommandPaletteList` using
    `GhostKbd` (no footer slot on the palette root)
- Playground section; manifests via `pnpm manifests:write`; roadmap row update to
  reference approved spec; sidebar via `apps/docs/.vitepress/docs-nav.ts` if
  needed; spec route `/specs/command-palette` from this file

## Compatibility and release impact

Additive **minor** Changesets for `@ghostvue/vue` and `@ghostvue/themes` when
implemented. No breaking changes to Dialog or Combobox.

## Resolved decisions

1. **C1 — Dedicated parts:** Ship only the `GhostCommandPalette*` tree; no
   documented hand-assembly recipe. **Reason:** One supported integration path.
   _Approved by @zprue743, Nov 22, 2026._
2. **C2 — Accessible name:** Title or `aria-label` / `aria-labelledby` required;
   reuse dialog GHOST002; no hidden default title; docs show visually hidden
   `Title` for icon-only designs. **Reason:** Matches dialog naming discipline.
   _Approved by @zprue743, Nov 22, 2026._
3. **C3 — Search when staying open:** Whenever the palette stays open after
   `command` (parent keeps `open === true`, or `closeOnSelect=false`), search
   text is kept; it clears only when the palette actually closes. **Reason:**
   Multi-pick sessions without losing the query. _Approved by @zprue743, Nov 22, 2026._
4. **C4 — Focus leaving input:** `modal=true` does not close on combobox focus
   departure; `modal=false` closes per GHO-166; nested popovers may take focus in
   modal mode. **Reason:** Modal shell vs non-modal combobox semantics. _Approved
   by @zprue743, Nov 22, 2026._
5. **C5 — Separator:** Add `GhostCommandPaletteSeparator` (`role="none"`, built
   on `useGhostSeparator`). **Reason:** Visual grouping without fake semantics.
   _Approved by @zprue743, Nov 22, 2026._
6. **C6 — Footer:** No footer slot; document consumer markup after `List` with
   `GhostKbd` in one example. **Reason:** Keeps the root API small. _Approved by
   @zprue743, Nov 22, 2026._
7. **C7 — `command` event:** Not cancelable. **Reason:** Simpler activation
   contract. _Approved by @zprue743, Nov 22, 2026._
8. **C8 — `messages`:** Root `messages` prop uses `GhostComboboxMessages` with
   English defaults. **Reason:** Consistent i18n override pattern (GHO-43).
   _Approved by @zprue743, Nov 22, 2026._
9. **C9 — Virtualization:** Documentation and example only; no `virtualized`
   prop. **Reason:** Consumer owns list slicing. _Approved by @zprue743, Nov 22, 2026._
10. **C10 — `command` payload:** `{ id }` only; `textValue` is for AT/labels, not
    the event. **Reason:** Handlers key off stable ids. _Approved by @zprue743, Nov
    22, 2026._

## Pages, shortcuts and long lists (approved) {#pages-and-shortcuts-amendment}

> [!IMPORTANT]
> **Approved by @zprue743 on 2026-12-25 for 0.9.0.** It adds no API. It
> records patterns for the docs and what `GhostCommandPalette` will not do in 0.9.0.

Nested pages, a shortcut and long lists work with the parts that ship. What is missing
is a worked example of each, because the details are easy to get wrong.

### Nested pages {#palette-pages}

The app keeps the page and renders its items. Choosing an item either moves to a page or
runs a command.

```vue
<script setup lang="ts">
const open = ref(false)
const query = ref('')
const page = ref<'home' | 'theme'>('home')

function goTo(next: 'home' | 'theme') {
  page.value = next
  query.value = ''
}

function onCommand({ id }: GhostCommandPaletteCommandPayload) {
  if (id === 'theme') return goTo('theme')
  run(id) // the app's own function
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  // 229 is how WebKit reports the key that ends an IME composition.
  if (event.isComposing || event.keyCode === 229) return
  if (event.key !== 'Backspace' || event.repeat) return
  if (query.value !== '' || page.value === 'home') return
  event.preventDefault()
  goTo('home')
}

watch(open, (isOpen) => {
  if (isOpen) page.value = 'home'
})

const messages = {
  results: (count: number) =>
    page.value === 'home'
      ? `${count} results`
      : `Choose a theme, ${count} results`,
}
</script>

<template>
  <GhostCommandPalette
    v-model:open="open"
    v-model:search="query"
    :close-on-select="false"
    :messages="messages"
    @command="onCommand"
  >
    <!-- the usual parts: title, breadcrumb, input with @keydown="onKeydown", list -->
  </GhostCommandPalette>
</template>
```

- **`:close-on-select="false"`**, and the app closes the palette after a real command.
- **Backspace** goes back one page only when the text was already empty. A held key does
  not: it would delete the text and then leave the page.
- **Escape** closes the palette from every page. That does not change.
- **Breadcrumb.** A [`GhostBreadcrumb`](/specs/breadcrumb) or a Back button goes between
  the title and the input. It calls the default slot's `focusInput()` after changing the
  page, because the pressed button may be gone. Backspace alone is not enough: touch
  users and people who do not know it need the button.
- **Focus** stays in the input when a page changes from the list. Give items on
  different pages different ids, so no item of the new page starts highlighted.
- **The page's name.** The default announcement gives only a count, and two pages with
  the same count sound the same. Put the page in `messages.results`, as above, and keep
  the breadcrumb visible. A changed `placeholder` is not enough, because screen readers
  may not read it while focus stays in the input.
- **Opening again** starts at the first page. The app resets the page when `open`
  becomes `true`.

| Must hold                                                                           | Would break it                                      | Evidence                                                                                     |
| ----------------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Entering a page empties the text, keeps focus in the input and shows only its items | Focus on `body`, or the old text filtering the page | Playwright on the example                                                                    |
| Backspace deletes the last letter first. The next press goes back                   | One press does both                                 | Playwright on the example                                                                    |
| Holding Backspace stops at the empty text                                           | The user lands on the first page                    | Vue test with `repeat`                                                                       |
| A breadcrumb press by pointer and by keyboard returns focus to the input            | Focus on `body`, and arrow keys do nothing          | Playwright on the example                                                                    |
| Closing on a nested page returns focus to where it was before opening               | Focus on `body`                                     | Playwright on the example                                                                    |
| Entering a page announces its name, also when both pages have as many items         | The same "3 results available" twice, or nothing    | Vue test of the live region, and a manual NVDA and VoiceOver check recorded with the example |

### Shortcut {#palette-shortcut}

The palette still adds no listener. When [`useGhostHotkeys`](/plans/hotkeys) ships, the
example uses it instead of its own listener:

```ts
useGhostHotkeys([
  {
    keys: ['mod', 'j'],
    handler: () => palette.value?.open(),
    allowInEditable: true,
  },
])
```

The hotkeys contract, not this one, decides which handler answers when two views use the
same keys. An open modal palette blocks the shortcuts behind it, so a second press does
not open a second palette. It has shipped, and the example uses it. The example
binds Mod+J because the docs search owns Mod+K.

| Must hold                                                                    | Would break it                            | Evidence                           |
| ---------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------- |
| With two palettes on a page, the shortcut opens one                          | Both open                                 | Playwright, with the hotkeys build |
| The shortcut opens from a text field, and Escape returns focus to that field | The shortcut is ignored, or focus is lost | Playwright on the example          |

### Long lists {#palette-long-lists}

[C9](#resolved-decisions) stays: no `virtualized` prop. The [Performance](#performance)
section recommends a virtualizer in the app. The docs would stop doing so, because
`End`, wrapping and the announced count cover only the mounted items, as in the
[combobox](/specs/combobox#virtualized-wording). Cap each group instead, and put the
count in its `GhostCommandPaletteLabel`, such as "Files, 8 of 50". The label names the
group, so a screen reader hears it too, which it would not with loose text after the
items. An app that wants a "Show all" row uses an item that opens a page. The existing
example caps one list of 2,000 commands at 50 and puts the count in a paragraph. It
would be rewritten with two groups and the count in their labels.

| Must hold                                                        | Would break it                             | Evidence                            |
| ---------------------------------------------------------------- | ------------------------------------------ | ----------------------------------- |
| Every command can be reached by typing                           | A command past the cap has no route        | Playwright on the rewritten example |
| Arrow keys move through grouped, capped items in the order shown | The count is a stop, or a group is skipped | Playwright on the rewritten example |

### Not added {#palette-not-added}

- **An `items` prop.** Groups, icons, shortcuts and descriptions are markup today. A
  prop would need a slot for each of them.
- **Fuzzy search and ranking.** Still a non-goal. A ranking library is one line in the
  app's computed list, and the order of a product's commands is the product's choice.
- **Page and breadcrumb parts.** The state is one `ref`. Parts would fix one shape of
  navigation and one animation for every app.
- **Rendering only a window of a long list.** A palette with more results than a person
  reads needs a better query, not more rows.

### Compatibility {#pages-and-shortcuts-compatibility}

None. No product code changes. Roles, names, keys and focus stay as specified above. The
sentence under [Performance](#performance) that recommends a virtualizer in the app is
replaced by [Long lists](#palette-long-lists), and so is the example that
[C9](#resolved-decisions) mentions.

## Enter runs the best match (approved) {#highlight-first-amendment}

> [!IMPORTANT]
> **Approved 2026-12-30 for 0.12.0** by @zprue743 in
> [PR #1437](https://github.com/zprue743/ghostvue/pull/1437), with decisions C11 and C12.
> Implemented in [PR #1447](https://github.com/zprue743/ghostvue/pull/1447).

**User task.** Someone types `sett`, sees Settings as the only result, and presses Enter.

**Problem.** Nothing happens. Typing highlights nothing, and Enter runs only a highlighted
item, so an arrow key is needed first. An app that highlights the match itself has to
handle input methods, loading and items that the pointer has already highlighted.

### Contract {#highlight-first-contract}

| Part                  | Prop             | Type      | Default | Contract                                                                 |
| --------------------- | ---------------- | --------- | ------- | ------------------------------------------------------------------------ |
| `GhostCommandPalette` | `highlightFirst` | `boolean` | `false` | Highlights the first enabled item for a query, so that Enter can run it. |

`useGhostCommandPalette` takes the same option, and the themed palette passes the prop on.
With `highlightFirst`:

- **When.** After the query or the items change, the first enabled item in DOM order is
  highlighted, once the new items are rendered. Only for a query with a character other than a
  space. An empty query highlights nothing, so Enter runs nothing right after opening or after
  moving to a [nested page](#palette-pages).
- **The person's own choice stays.** Arrow keys, `Home`, `End` and a moving pointer take
  the highlight. When only the items change, it stays on that item, if the item is
  still there and enabled, and goes to the first one if not. Typing starts again at the first item.
  A pointer that rests on the list while items change under it is not a choice.
- **While `loading` is true** nothing is highlighted by the palette, and typing removes the
  highlight. The first item is highlighted when loading ends. Arrow keys still work on items that
  stay on screen, as today.
- **Results of an older query.** The palette cannot know which query the items belong to.
  An app that searches on a server sets `loading` in its `search` handler, before any
  delay of its own, and not when the request starts. The guide says so.
- **Input methods.** Enter that ends a composition runs nothing, as today.
- **After a command** with `closeOnSelect` off, the highlight stays where it is.

Nothing else changes: `command`, its payload, the keys, and the default without the prop.

**Accessibility.** The input keeps focus and points to the item with `aria-activedescendant`.
The item has `aria-selected="true"`, as with an arrow key. The number of results is
announced as today, so a screen reader can read the item and the count after each pause in typing.

### Evidence {#highlight-first-evidence}

| Must hold                                                                     | Would break it                                  | Evidence                                        |
| ----------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| A query with one result and Enter emits `command` once, with its `id`         | Enter does nothing, or runs twice               | Vue test, and Playwright on an example          |
| Enter pressed before the items of the new query are rendered runs nothing old | The first item of the last query runs           | Vue test: input and Enter in one task           |
| Nothing is highlighted while `loading` is true, or with an empty query        | A stale result runs                             | Vue test, with answers that arrive out of order |
| A highlight moved by key or pointer survives new items for the same query     | The highlight jumps back to the first item      | Vue test for both                               |
| A disabled first item is skipped, and a list of disabled items has none       | Enter stops at an item it cannot run            | Vue test                                        |
| Enter that ends a composition runs nothing                                    | A command runs while someone writes Japanese    | Vue test with `isComposing` and `keyCode` 229   |
| Without the prop nothing changes                                              | A highlight after typing in an app that updated | The existing tests, unchanged                   |

Not tried yet. Planned with NVDA and VoiceOver, before `stable`: the item and the count are both heard
after typing.

### Compatibility {#highlight-first-compatibility}

Minor for `@ghostvue/vue` and `@ghostvue/themes`: one optional prop.

### Decisions for review {#highlight-first-decisions}

1. **C11: Off by default.** Alternative: on for everyone. It is what people expect of a palette,
   but Enter would then run a command in apps where it did nothing.
2. **C12: Nothing is highlighted without a query.** Alternative: highlight the first item on
   opening too. Then Enter pressed twice by accident opens the palette from its button and runs a command.
