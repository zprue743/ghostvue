---
schemaVersion: 1.0.0
component: GhostTag
components:
  - GhostTag
  - GhostTagGroup
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting the choices listed under "Open architectural questions", after an independent review whose recommended changes were applied. The approved text merged in PR #1088: https://github.com/zprue743/ghostvue/pull/1088. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-tag.manifest.json
  - packages/vue/manifests/ghost-tag-group.manifest.json
  - packages/themes/manifests/ghost-tag.manifest.json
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

# GhostTag specification

**Status:** Approved for 0.9.0 on 2026-12-25 and implemented. The manual
screen reader checks are open.

**Related:** [GhostBadge](/specs/badge), [GhostTagsInput](/specs/tags-input),
[GhostToggleGroup](/specs/toggle-group) and [GhostLink](/specs/link).

## Purpose and user problems

`GhostTag` is a short label with an optional remove button, for applied filters
(`Status: Open ×`), selected recipients and assigned topics. The application
owns the collection. The tag asks for removal, names its own button and, inside
a `GhostTagGroup`, keeps keyboard focus in the list when a tag goes away.

The existing components leave this gap:

- `GhostBadge` is not interactive by contract, and its spec rules out a remove
  button.
- `GhostTagsInput` has removable tags, but only for strings typed into its own
  field.
- Applications therefore write a badge with a button inside. That usually loses
  focus to the page when the tag disappears, or leaves every button named
  "Remove".

## Non-goals

- **Selection.** Tags that turn on and off are a `GhostToggleGroup` or
  `GhostCheckboxGroup`.
- **Text entry, suggestions and paste.** That is `GhostTagsInput`, which does
  not change.
- **Status labels.** A label that nobody removes and that only shows a state
  stays a `GhostBadge`. A tag without `removable` exists so that one filter bar
  can mix fixed and removable tags.
- **Owning the collection.** There is no model, undo, overflow count or drag
  reordering.

## Public API

### Parts and exports

- `GhostTag`: one label and its optional remove button.
- `GhostTagGroup`: a named list of tags that recovers focus after removal.
- Types `GhostTagProps`, `GhostTagMessages`, `GhostTagExposed`,
  `GhostTagGroupProps` and `GhostTagGroupExposed`.

`@ghostvue/vue` exports the headless parts and `@ghostvue/themes` exports themed
wrappers with the same names.

```vue
<GhostTagGroup aria-label="Active filters">
  <GhostTag
    v-for="filter in filters"
    :key="filter.id"
    removable
    @remove="removeFilter(filter.id)"
  >
    {{ filter.label }}
  </GhostTag>
</GhostTagGroup>
```

### Props and configuration

#### `GhostTag`

| Prop        | Type                        | Default | Contract                                                                                                                                             |
| ----------- | --------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `removable` | `boolean`                   | `false` | Renders the remove button.                                                                                                                           |
| `disabled`  | `boolean`                   | `false` | The remove button gets `aria-disabled="true"`, stays focusable and ignores activation. Marks the tag `data-disabled`. No effect without `removable`. |
| `messages`  | `Partial<GhostTagMessages>` | English | Text overrides.                                                                                                                                      |

```ts
interface GhostTagMessages {
  /** Complete accessible name of the remove button. Without it, the name is "Remove" plus the tag's text. */
  removeLabel: string
}
```

The themed `GhostTag` adds the visual props of `GhostBadge` with the same
values: `variant` (default `soft`), `tone` (default `neutral`) and `size`
(`'sm' | 'md'`, default `md`).

#### `GhostTagGroup`

No declared props. It needs `aria-label` or `aria-labelledby`, and logs a
development warning on mount when it has neither.

### v-model contracts

None. The parent renders one tag per item and removes the item from its own
collection.

### Events, callbacks, slots, and exposed methods

- `GhostTag` emits `remove` with no payload, once per activation of the button.
  The tag never hides itself. If the parent keeps the item, nothing changes and
  focus stays on the button.
- Default slot of `GhostTag`: the label. It may contain text, a decorative icon,
  and at most one native link or button of the application's own, for example to
  edit the filter.
- `removeIcon` slot of `GhostTag`: replaces the default mark. The component
  hides it from assistive technology.
- Default slot of `GhostTagGroup`: tags.
- Exposed: `GhostTag` gives `element` and `focus()`, which focuses the remove
  button and does nothing without one. `GhostTagGroup` gives `element`.

## State model

A tag is static, removable, or removable and disabled. It has no pending state.
An application that waits for a server keeps the tag rendered, and disables it
if a second request would be wrong. The button keeps focus while it is disabled,
so focus recovery still works when the tag is removed later.

Repeated keydown events from a held key never emit `remove`. Otherwise one held
key could empty the group as focus moves from tag to tag.

### Loading, empty, disabled, read-only, and error states

A group with no tags stays rendered, so it can hold focus after the last
removal. A read-only list is tags without `removable`. There is no error state.

## Consumer data

The application owns the items and keys each tag by a stable identity. The
component reads no collection and changes nothing it is given.

## Accessibility contract

### Semantics and relationships

- A tag in a group renders `<li>`, and the group renders `<ul role="list">`. The
  explicit role keeps list semantics in Safari when list styles are removed. A
  tag outside a group renders `<span>`.
- The remove control is a native `<button type="button">`. Its default name
  comes from `aria-label="Remove"` and `aria-labelledby` that references the
  button and then the label. The browser joins them as "Remove Status: Open", so
  the name follows later text changes and is complete in server HTML.
- `messages.removeLabel` replaces that whole name for one tag, which allows any
  word order in translated apps.

### Keyboard interaction

| Focus         | Key                    | Result                                                           |
| ------------- | ---------------------- | ---------------------------------------------------------------- |
| Remove button | `Enter` / `Space`      | Emits `remove` once.                                             |
| Remove button | `Delete` / `Backspace` | Emits `remove` once and prevents the browser default.            |
| Remove button | `Tab` / `Shift+Tab`    | Native order. Every remove button is a stop, also when disabled. |

The group is a list, not a composite widget, so it adds no arrow keys or roving
`tabindex`. A static tag adds no Tab stop.

### Focus behavior

When a tag that contains focus unmounts inside a group, focus moves to the
remove button of the tag now at that position, else the closest previous one,
else the group element (`tabindex="-1"`). Static tags are skipped. The move
happens after Vue's update, also when the removal arrives later from the server,
and only if focus was still in that tag. A reorder that keeps the tag mounted
keeps its focus.

A tag outside a group cannot recover focus. The documentation says to use the
group for every removable set.

### Assistive technology expectations

A screen reader announces the list and its size. After a removal the newly
focused button names the next tag, which confirms the change, so the group adds
no live region. When a removal happens without focus in the tag (a pointer press
in Safari does not focus buttons), an application that wants an announcement
makes its own.

## Rendering and customization

Classes `ghost-tag` and `ghost-tag-group`. Parts `root`, `label`, `remove` and
`remove-icon`. State attribute `data-disabled`. The headless button is empty
unless `removeIcon` is filled. The themed wrapper paints a small cross in CSS
([ADR 0013](../adr/0013-icon-strategy.md)). Long labels wrap; truncation is the
consumer's CSS. The group recipe wraps its tags.

## Environment behavior

### SSR and hydration

The label id comes from `useGhostId`. Server and client render the same markup
and nothing measures layout.

### Mobile and touch

The remove button has a target of at least 24 by 24 CSS pixels at every size.
With a coarse pointer the recipe enlarges the hit area to the control minimum
without changing the tag's height, and neighboring hit areas do not overlap.

## Performance

A tag has no global listeners or observers. The group keeps its mounted tags and
sorts them by document order only when a tag that holds focus is removed.

## Composition

The tag shares the badge color tokens in the themed recipe. It does not wrap
`GhostBadge`, whose root must stay non-interactive. `GhostTagsInput` keeps its
own markup, since its buttons use a roving Tab stop tied to the text input.

## Test plan

| Guarantee                                        | A violation looks like                                              | Evidence                                                |
| ------------------------------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------- |
| The remove button names its tag.                 | Three buttons all named "Remove".                                   | Browser accessible-name check, also after a text change |
| One activation emits once.                       | `Enter` emits from keydown and again from click.                    | Browser: `Enter`, `Space`, `Delete`, click and tap      |
| Holding a key removes one tag.                   | Holding `Enter` empties the group.                                  | Browser: repeated keydown                               |
| Focus stays in the group after removal.          | Focus falls to `body` after the middle, last or only tag.           | Browser: `toBeFocused()` in three engines               |
| The parent decides.                              | The tag hides although the parent kept the item.                    | Vue test with a parent that ignores `remove`            |
| Disabling keeps focus until the removal arrives. | The app disables the tag while it saves, and focus falls to `body`. | Browser: `Enter`, disable, remove later                 |
| A static tag is not a Tab stop.                  | `Tab` stops on a tag with no button.                                | Browser                                                 |

Also cover reorder with a focused tag, a removal that resolves later, axe on
static, removable and disabled examples, SSR hydration, and type fixtures for
the themed props. Review NVDA with Firefox and VoiceOver with Safari before
`stable`.

## Documentation plan

`docs/components/tag.md` with a filter bar, mixed static and removable tags, a
translated remove button name, and a short table that separates tag, badge,
toggle group and tags input.

## Compatibility and release impact

Additive minor Changesets for both packages. Badge and TagsInput do not change.

## Open architectural questions

None blocking. The approval of 2026-12-25 covers these choices:

1. A small `GhostTagGroup` ships with the tag, because a single tag cannot
   recover focus after it is gone.
2. Selectable chips stay with the toggle and checkbox groups.
3. Remove buttons are ordinary Tab stops, not a roving set.
