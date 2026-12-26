---
schemaVersion: 1.0.0
component: GhostAvatarGroup
components:
  - GhostAvatarGroup
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-avatar-group.manifest.json
  - packages/themes/manifests/ghost-avatar-group.manifest.json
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

# GhostAvatarGroup specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#avatar-group-decisions) as written. Design approval only.

## Purpose and user problems

`GhostAvatarGroup` shows the people on something, such as a project, a document
or an event, as a short row of avatars and a count of the rest: four faces and
"+3".

Writing that by hand usually goes wrong in the same places. The avatars
announce initials ("A L, G H") instead of names, "+3" has no meaning on its own,
the count is off by one, and faces swap places when someone joins.

## Non-goals

- **Avatar shapes and presence dots.** They belong to a single
  [avatar](/specs/avatar), and this contract does not add them.
- **Showing the hidden people.** The `overflow` slot can hold a popover or a
  link. The group does not open one itself.
- **Choosing who comes first, or sorting.** The app's order is the order.
- **Measuring the available width.** `max` is a number the app chooses.
- **Selecting people.**

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostAvatarGroup`, generic over the item type. Types: `GhostAvatarGroupItem`,
`GhostAvatarGroupProps`, `GhostAvatarGroupMessages`, `GhostAvatarGroupSlots`,
`GhostAvatarGroupExposed`.

```vue
<GhostAvatarGroup aria-label="Project members" :items="members" :max="4" />
```

### Props and configuration

```ts
export interface GhostAvatarGroupItem {
  /** Stable and unique in the group. */
  readonly id: string
  /** Full name. It is what assistive technology reads. */
  readonly name: string
  /** Image URL, as on `GhostAvatar`. */
  readonly src?: string
}
```

| Prop       | Type                                | Default                              | Contract                                                                                                                                            |
| ---------- | ----------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`    | `readonly TItem[]`                  | required                             | The people, in display order. Extra fields reach the slots.                                                                                         |
| `max`      | `number`                            | omitted (all)                        | The most avatars to show. The count comes in addition. Rounded down; a negative or non-finite number counts as omitted, with a development warning. |
| `total`    | `number`                            | `items.length`                       | The real size of the group when the app has loaded only some of it. Ignored when it is below `items.length` or not finite.                          |
| `messages` | `Partial<GhostAvatarGroupMessages>` | ``{ overflow: (n) => `${n} more` }`` | `overflow` is what assistive technology reads for the count.                                                                                        |

The list needs a name: a native `aria-label`, or `aria-labelledby` when a visible
heading names it. Without one, development warns.

The themed component adds `size` (`'sm' | 'md' | 'lg'`, default `'md'`), applied
to the default avatars and to the count. An avatar in the `item` slot takes its own
`size`.

The numbers are always:

- shown avatars = the smaller of `max` and `items.length`, taken from the start;
- hidden count = `total` (or `items.length`) minus the shown avatars;
- the count is rendered only when the hidden count is above `0`.

So five people with `max` set to `4` show four avatars and "+1". `max` of `0`
shows only the count.

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

| Slot       | Slot props                                                              | Default                                                                                                                                               |
| ---------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `item`     | `{ item: TItem, index: number }`                                        | An avatar hidden from assistive technology, with the full name in visually hidden text. The slot replaces both, so it supplies the name.              |
| `overflow` | `{ hiddenItems: readonly TItem[], hiddenCount: number, label: string }` | `+{hiddenCount}` hidden from assistive technology, with `label` in visually hidden text. The slot is also how to write the visible count another way. |

`hiddenItems` can be shorter than `hiddenCount` when `total` is used. There are
no events. The component exposes `element`.

## State model

A pure function of the props. Items are keyed by `id`, so inserting or removing
a person keeps the image state of everyone who stays among the shown, and their
images do not load again. Duplicate ids warn in development.

### Loading, empty, disabled, read-only, and error states

With no items and no `total`, nothing is rendered. The app shows its own empty
text. Loading and failed images are handled by each avatar.

### Async behavior

None of its own.

## Consumer data

Read, never changed. The app maps its records to `id`, `name` and `src`.

## Accessibility contract

### Semantics and relationships

```html
<ul class="ghost-avatar-group" role="list" aria-label="Project members">
  <li data-part="item">
    <span class="ghost-avatar" aria-hidden="true">AL</span>
    <span class="ghost-visually-hidden">Ada Lovelace</span>
  </li>
  <li data-part="overflow">
    <span aria-hidden="true">+3</span>
    <span class="ghost-visually-hidden">3 more</span>
  </li>
</ul>
```

- `role="list"` is written out because Safari drops list semantics when the
  list style is removed.
- A name is read whether the image has loaded, failed or was never there.
- With a link or button in the `item` slot, the app's element carries the name.
  The component adds no hidden text or `aria-hidden` around slot content.

### Keyboard interaction

None. Links and buttons in the slots are ordinary Tab stops.

### Focus behavior

None.

### Assistive technology expectations

"Project members, list, 5 items. Ada Lovelace. Grace Hopper. … 3 more." The
list's own count is the number of entries, not of people, so the count text has
to stand on its own.

## Rendering and customization

Class `ghost-avatar-group`; `data-part="root | item | overflow"`; `data-size` on
the themed root. In the themed recipe avatars overlap by a fixed share of their
size, set by `--ghost-avatar-group-overlap`, and each has a ring in the color of
the surface behind it, set by `--ghost-avatar-group-ring`, which defaults to the
page surface. Later avatars paint over earlier ones, mirrored in RTL. A focused
link or button in a slot is raised above its neighbors so its focus ring is not
covered. Forced colors use a border instead of the ring. A long group wraps.

## Environment behavior

### SSR and hydration

The same markup on both sides. Images appear after mount, as on `GhostAvatar`.

### Mobile and touch

Not a target by itself. Overlapping avatars leave little room to tap, so the
guide advises one link around the group, or a button beside it, on touch
screens, or no overlap.

## Performance

Only shown items are rendered. Images of hidden people are not loaded.

## Composition

`GhostAvatar` and the visually hidden styles. The themed group renders themed
avatars.

## Decisions {#avatar-group-decisions}

| Id  | Decision                                                                                 | Alternative not taken                                                                   |
| --- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| A1  | An `items` array.                                                                        | Counting avatars in a slot, which breaks with fragments, `v-if` and wrapper components. |
| A2  | `max` counts avatars, and the count is extra.                                            | Including the count in `max`, which makes "4" mean three faces.                         |
| A3  | Names are always text, so the group does not depend on how an avatar names its fallback. | Relying on `alt`, which is read only after the image loads.                             |
| A4  | A list, so the number of entries is announced.                                           | One image-like element with a joined name, which hides links in the slots.              |

## Test plan

| Invariant                                                                       | A violation                                      | Evidence                                                     |
| ------------------------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| Shown plus hidden equals the total.                                             | Five people, four faces and no count.            | Unit table over `items.length`, `max` and `total`.           |
| Inserting a person keeps every avatar that is still shown mounted and in order. | An image that loads again, or two faces swapped. | Unit test that compares elements before and after insertion. |
| Every shown person is read by full name in every image state.                   | "A L".                                           | Browser accessibility tree with loaded, failed and no image. |
| Slot content is never inside `aria-hidden`.                                     | A focusable link that cannot be read.            | Unit test and axe with links in both slots.                  |

Also: SSR and hydration, duplicate ids, `max` edge cases, item type inference in
slots, RTL overlap, narrow widths and forced colors.

## Documentation plan

`docs/components/avatar-group.md` with a basic group, a server total, and a
popover in the `overflow` slot that lists everyone.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
`GhostAvatar` does not change. Ships as `experimental`.
