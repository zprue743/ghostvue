# GhostTag

`GhostTag` is a short label with an optional remove button. Use it for applied
filters, selected recipients or assigned topics. `GhostTagGroup` puts the tags
in a named list and keeps the keyboard user's place when one is removed.

Import both from `@ghostvue/themes` for the default styling. Your app owns the
list: the tag asks for a removal and your code decides.

## Applied filters {#themed-use}

<GhostExample id="tag/filters" />

Give each tag a stable `:key` and remove the item when `remove` fires. The tag
never hides itself.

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

A tag without `removable` is plain text with no Tab stop, so one bar can mix
fixed and removable tags.

Use the group for every set that people can remove from. When a focused tag
goes away, focus moves to the tag that takes its place, else the one before it,
else the list. A tag outside a group cannot do that, and focus would fall back
to the start of the page.

## Wait for the server {#wait-for-the-server}

<GhostExample id="tag/save-first" />

To save before you remove, keep the tag in the list and set `disabled` while the
request runs. The button stays focusable, so the user keeps their place, and
focus still moves on when the tag finally goes. If the server refuses, clear
`disabled` and say why.

## Colors and sizes {#colors-and-sizes}

<GhostExample id="tag/tones" />

The themed tag takes the `variant` and `tone` values of
[GhostBadge](./badge.md), and `size` `sm` or `md`. Color is a hint only, so the
label must say what the tag means.

## Name the remove button {#remove-label}

By default the button is named "Remove" plus the tag's text, for example "Remove
Status: Open". To translate it, or to say something more exact, pass the complete
name for each tag:

```vue
<GhostTag
  removable
  :messages="{ removeLabel: t('filters.remove', { name: filter.label }) }"
>
  {{ filter.label }}
</GhostTag>
```

Include the visible text in your name, so that people who speak commands can say
what they see.

## Tag, badge, toggle group or tags input? {#which-one}

| You need                               | Use                                   |
| -------------------------------------- | ------------------------------------- |
| A label that people can remove         | `GhostTag`                            |
| A status or count that nobody acts on  | [GhostBadge](./badge.md)              |
| Chips that switch on and off           | [GhostToggleGroup](./toggle-group.md) |
| A field where people type new labels   | [GhostTagsInput](./tags-input.md)     |
| A label that only goes to another page | [GhostLink](./link.md)                |

## Keyboard and screen readers {#keyboard-and-screen-readers}

| Key                                       | Result                                            |
| ----------------------------------------- | ------------------------------------------------- |
| `Tab` / `Shift+Tab`                       | Moves between remove buttons, disabled ones too   |
| `Enter`, `Space`, `Delete` or `Backspace` | Emits `remove` once, however long the key is held |

- Give the group `aria-label` or `aria-labelledby`. Without a name, development
  builds log [GHOST190](../warnings.md#ghost190).
- A screen reader announces the list and its size. After a removal it reads the
  newly focused button, which names the next tag.
- Safari does not focus a button when you click it. If your app needs to announce
  a removal by pointer, add your own `role="status"` text, as the second example
  does.
- On touch screens, each remove button has a target of at least 44 by 44 pixels.

NVDA with Firefox and VoiceOver with Safari have not been checked by hand yet.
See the [GhostTag specification](/specs/tag) for the full contract.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="tag/headless" />

`GhostTag` and `GhostTagGroup` from `@ghostvue/vue` have the same behavior and no
styles. The remove button is empty until you fill the `removeIcon` slot or draw a
mark in CSS. Make the button at least 24 by 24 pixels. The label may hold one
link or button of your own.

## Styling hooks

<!-- @generated docs-api:styling/ghost-tag begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tag.manifest.json, packages/vue/manifests/ghost-tag-group.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                       | Description                                                                                                  |
| --------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `GhostTag`      | `data-part="label"`        | The default slot.                                                                                            |
| `GhostTag`      | `data-part="remove"`       | Native remove button. Absent without removable.                                                              |
| `GhostTag`      | `data-part="remove-icon"`  | aria-hidden wrapper around the removeIcon slot. Absent when the slot is empty; the theme then draws a cross. |
| `GhostTag`      | `data-disabled` (presence) | On a removable tag whose button is disabled.                                                                 |
| `GhostTagGroup` | `data-part="root"`         | The ul. Focusable by script, so it can hold focus when no removable tag is left.                             |

The components on this page also set `[aria-disabled]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-tag end -->

## API

<!-- @generated docs-api:vue/ghost-tag begin -->

<!-- Source: packages/vue/manifests/ghost-tag.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                        | Default | Description                                                                                                           |
| ----------- | --------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `disabled`  | `boolean`                   | `false` | The remove button stays focusable, is announced as unavailable and ignores activation. No effect without `removable`. |
| `messages`  | `Partial<GhostTagMessages>` | —       | Text overrides.                                                                                                       |
| `removable` | `boolean`                   | `false` | Renders the remove button.                                                                                            |

| Event    | Payload | Description                                                                                           |
| -------- | ------- | ----------------------------------------------------------------------------------------------------- |
| `remove` | `void`  | The user activated the remove button. Remove the item from your own list; the tag never hides itself. |

| Slot         | Slot props | Description                                                                           |
| ------------ | ---------- | ------------------------------------------------------------------------------------- |
| `default`    | —          | The tag's label: text, a decorative icon, and at most one link or button of your own. |
| `removeIcon` | —          | Replaces the default mark in the remove button. Hidden from assistive technology.     |

<!-- @generated docs-api:vue/ghost-tag end -->

<!-- @generated docs-api:themes/ghost-tag begin -->

<!-- Source: packages/themes/manifests/ghost-tag.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTag` API, which it forwards:

| Prop      | Type                                                          | Default     | Description                                                                      |
| --------- | ------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'ghost'`                   | `"soft"`    | Visual treatment, as in GhostBadge.                                              |
| `tone`    | `'accent' \| 'neutral' \| 'danger' \| 'success' \| 'warning'` | `"neutral"` | Color intent, as in GhostBadge. The label still has to say what it means.        |
| `size`    | `'sm' \| 'md'`                                                | `"md"`      | Text size and height. The remove button is at least 24 by 24 CSS pixels in both. |

<!-- @generated docs-api:themes/ghost-tag end -->
