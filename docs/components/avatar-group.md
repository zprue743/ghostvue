# GhostAvatarGroup

`GhostAvatarGroup` shows the people on something, such as a project or an event,
as a short row of avatars and a count of the rest. Import it from
`@ghostvue/themes` for the default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostAvatarGroup aria-label="Project members" :items="members" :max="4" />
```

## Project members {#project-members}

<GhostExample id="avatar-group/project-members" />

Each item needs a unique `id` and a full `name`, and can have a photo `src`. The
order is yours: the group shows the first `max` people and counts the others.
`max` counts avatars, so five people with `max` set to `4` show four avatars and
"+1".

Items are matched by `id`. Press **Add Lin**: the others move over, and their
photos don't load again.

With no people the group renders nothing, so show your own empty text.

## Only some people are loaded {#total}

<GhostExample id="avatar-group/event-guests" />

Pass `total` when the server sends the first few people and the size of the
whole list. The count is `total` minus the shown avatars.

`messages.overflow` is what screen readers get for the count. The default is
"125 more"; say what they are when it helps.

## Show everyone {#show-everyone}

<GhostExample id="avatar-group/show-everyone" />

The `overflow` slot replaces the count. Here it is a button that opens a
[popover](./popover.md) with the hidden people. The slot replaces the hidden
label too, so give your control a name.

The slot props are `hiddenItems`, `hiddenCount` and `label`, the default name.
`hiddenItems` holds the loaded people who are not shown. With `total`, that can
be fewer than `hiddenCount`.

## Links to each person {#item-slot}

The `item` slot replaces one avatar and its hidden name. Its slot props are `item`
and `index`, and extra fields on your items keep their type:

```vue
<GhostAvatarGroup :items="authors" aria-label="Authors">
  <template #item="{ item }">
    <RouterLink :to="item.url">
      <GhostAvatar :name="item.name" :src="item.src" aria-hidden="true" />
      <GhostVisuallyHidden>{{ item.name }}</GhostVisuallyHidden>
    </RouterLink>
  </template>
</GhostAvatarGroup>
```

Overlapping avatars leave little room to tap. For touch screens, put one link
around the group or a button beside it, or turn the overlap off.

## Size, overlap and ring {#themed-use}

<!-- @generated docs-api:themes/ghost-avatar-group begin -->

<!-- Source: packages/themes/manifests/ghost-avatar-group.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostAvatarGroup` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                                                               |
| ------ | ---------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Size of the default avatars and of the count. An avatar in the item slot takes its own size. The default omits data-size. |

<!-- @generated docs-api:themes/ghost-avatar-group end -->

An avatar in the `item` slot takes its own `size`.

Two custom properties adjust the look:

```css
.members {
  /* The share of an avatar that its neighbor covers. 0 turns it off. */
  --ghost-avatar-group-overlap: 0.25;
  /* The color behind the group, when it is not the page. */
  --ghost-avatar-group-ring: var(--ghost-elevation-1-bg);
}
```

The default overlap is 0.1, which keeps two initials readable. A larger share
suits a group in which everyone has a photo.

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, `@ghostvue/themes/recipes/avatar.css` and
`@ghostvue/themes/recipes/avatar-group.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- The group is a list. Give it a name with `aria-labelledby` or `aria-label`;
  without one, the development build logs
  [`GHOST212`](../warnings.md#ghost212).
- Every shown person is read by full name, whether the photo loaded, failed or
  was never there. The initials and "+3" are hidden from screen readers.
- Screen readers also announce the number of list entries. That is not the
  number of people, so the count's text stands on its own.
- The group has no keys. Links and buttons in the slots are ordinary tab stops,
  and a focused one is raised above its neighbors.

NVDA and VoiceOver checks have not been done yet. The server and the client
render the same markup; photos appear after mount, as on
[`GhostAvatar`](./avatar.md).

See the [GhostAvatarGroup specification](/specs/avatar-group) for the complete
contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostAvatarGroup` from `@ghostvue/vue` renders the same list with headless
avatars and no styles.

<GhostExample id="avatar-group/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-avatar-group begin -->

<!-- Source: styling in packages/vue/manifests/ghost-avatar-group.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                   | Description                                                   |
| ------------------ | ---------------------- | ------------------------------------------------------------- |
| `GhostAvatarGroup` | `data-part="root"`     | The list. Consumer attributes land here.                      |
| `GhostAvatarGroup` | `data-part="item"`     | List item of one shown person.                                |
| `GhostAvatarGroup` | `data-part="overflow"` | List item of the count, rendered only when someone is hidden. |

<!-- @generated docs-api:styling/ghost-avatar-group end -->

## API

<!-- @generated docs-api:vue/ghost-avatar-group begin -->

<!-- Source: packages/vue/manifests/ghost-avatar-group.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type                                | Default  | Description                                                                                             |
| ---------- | ----------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `items`    | `readonly TItem[]`                  | Required | The people, in display order. Extra fields reach the slots.                                             |
| `max`      | `number`                            | —        | The most avatars to show; the count comes in addition. Rounded down. Omitted, all are shown.            |
| `messages` | `Partial<GhostAvatarGroupMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                               |
| `total`    | `number`                            | —        | The real size of the group when `items` holds only some of it. Ignored when it is below `items.length`. |

| Slot       | Slot props                                                              | Description                                                                                                                          |
| ---------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `item`     | `index: number`, `item: TItem`                                          | One person. Replaces the avatar and its hidden name, so it supplies the name. Nothing around it is hidden from assistive technology. |
| `overflow` | `hiddenCount: number`, `hiddenItems: readonly TItem[]`, `label: string` | The count of hidden people. Replaces the visible count and its hidden label.                                                         |

<!-- @generated docs-api:vue/ghost-avatar-group end -->
