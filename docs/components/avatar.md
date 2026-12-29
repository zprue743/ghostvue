# GhostAvatar

`GhostAvatar` shows a person or entity as a photo, with initials or slot
content as the fallback when the photo is missing or fails to load. Import it
from `@ghostvue/themes` for the default circular treatment. To style your own
avatar, see [Advanced: headless composition](#advanced-headless-composition).

## Team roster

<GhostExample id="avatar/team-roster" />

Each row pairs a themed `GhostAvatar` from `@ghostvue/themes` with the member's
name and a role `GhostBadge`. The four rows cover each fallback case:

- **Ada Lovelace** has a photo that loads, so the avatar swaps to the `<img>`.
- **Grace Hopper** has a photo URL that fails, so the initials stay.
- **Alan Turing** has no photo, so the initials show from the first paint.
- **Release bot** uses the `fallback` slot to show an icon instead of initials.

Rows stack on narrow previews and align on one line from `24rem`, using
a container query on the list.

## Initials

Provide `name` to derive fallback initials: the first letter, number, or emoji of
each of the first two words ("Alan Turing" becomes "AT"), or the first two of a
single word. Punctuation is skipped, so "(John) Smith" becomes "JS" and "Lumen &
Daughter" becomes "LD". An accent, a flag, or a joined emoji stays whole. With no
`src`, the fallback is shown immediately and the root has no `data-state`.

## Loaded image

When `src` is set, the server and the first client paint show the fallback with
`data-state="loading"`. After mount, the component probes the URL. It swaps to
the `<img>` and sets `data-state="loaded"` when the load succeeds, or keeps the
fallback and sets `data-state="error"` when it fails, as for Grace Hopper above.

Set `alt` for the image's accessible name, or rely on `name`. Use `alt=""` when
visible text, a parent link or a heading already names the person. The roster
prints each name beside its avatar, so it marks the whole avatar
`aria-hidden="true"` with `alt=""`. That way neither the photo nor the fallback
initials are read before the name.

## Custom fallback

Use the `fallback` slot when initials are not enough, such as for a service
account or a team. Hide decorative icon content with `aria-hidden="true"` and
keep a real name nearby, as the release bot row does. If no visible name is
nearby, put the name in [visually hidden](./visually-hidden.md) text.

## Presence {#presence}

<GhostExample id="avatar/presence" />

The [`corner` layout](../themes/layout.md#corner) puts a
[badge dot](./badge.md#dots-and-corner-badges) on the avatar. An inset of `15%`
moves it from the corner to the edge of the circle at every size.

The avatar gives the name and the dot gives the state: "Ada Lovelace", then
"Online". The `fallback` slot shows the initials but reads the full name, because
otherwise "AL" would be read while the photo loads or after it fails. If the name
is visible beside the avatar, hide only the avatar from assistive technology, not
the dot.

## Sizes {#themed-use}

<GhostExample id="avatar/themed" />

<!-- @generated docs-api:themes/ghost-avatar begin -->

<!-- Source: packages/themes/manifests/ghost-avatar.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostAvatar` API, which it forwards:

| Prop   | Type                   | Default | Description                                 |
| ------ | ---------------------- | ------- | ------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Square dimensions. Default omits data-size. |

<!-- @generated docs-api:themes/ghost-avatar end -->

Default `md` omits `data-size`.

## Accessibility

The loaded `<img>` uses `alt`. Fallback initials are ordinary text. Do not add
`aria-label` on the root when text or `alt` already names the entity. Wrap the
avatar in a link or button when it should activate something.

## SSR

SSR and hydration render the fallback first when `src` is set, avoiding
mismatches from client-only load state. See [avatar-spec](/specs/avatar).

## When not to use it

- **As a button or link.** Wrap with `GhostButton` or a native `<a>`.
- **For presence or counts by itself.** Add a badge, as in [Presence](#presence).

## Advanced: headless composition

For teams that bring their own design system, the headless `GhostAvatar` from
`@ghostvue/vue` has the same image probe and fallback behavior with no visuals.
These examples render unstyled; size, shape and color are your CSS.

### Headless initials {#headless-initials}

<GhostExample id="avatar/basic" />

### Headless image {#headless-image}

<GhostExample id="avatar/image" />

### Headless fallback slot {#headless-fallback}

<GhostExample id="avatar/fallback" />

### Composable

`useGhostAvatar` returns `rootProps`, `imageProps`, `initials`, `showImage` and
`showFallback` for a host you render yourself. The
[GhostAvatar reference page](/reference/vue/ghost-avatar) renders the
`avatar/composable` example with its source.

`deriveGhostAvatarInitials(name)` is exported for tests and custom hosts.

### Styling

- class `ghost-avatar`
- `data-part`: `root`, `image`, `fallback`
- `data-state`: `loading`, `loaded`, `error` (omitted without `src`)
- themed `data-size`: `sm`, `md`, `lg`

<!-- @generated docs-api:styling/ghost-avatar begin -->

<!-- Source: styling in packages/vue/manifests/ghost-avatar.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component     | Hook                   | Description                                             |
| ------------- | ---------------------- | ------------------------------------------------------- |
| `GhostAvatar` | `data-part="root"`     | Native span or div host when using the default as prop. |
| `GhostAvatar` | `data-part="image"`    | img element when the src load succeeded.                |
| `GhostAvatar` | `data-part="fallback"` | Inner host for initials or fallback slot content.       |
| `GhostAvatar` | `data-state="loading"` | src is set and the client has not finished probing yet. |
| `GhostAvatar` | `data-state="loaded"`  | src loaded and the img is shown.                        |
| `GhostAvatar` | `data-state="error"`   | src failed to load; fallback is shown.                  |

<!-- @generated docs-api:styling/ghost-avatar end -->

## API

<!-- @generated docs-api:vue/ghost-avatar begin -->

<!-- Source: packages/vue/manifests/ghost-avatar.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop   | Type                                   | Default  | Description                                             |
| ------ | -------------------------------------- | -------- | ------------------------------------------------------- |
| `alt`  | `string`                               | —        | `img` accessible name; defaults to `name`.              |
| `as`   | `GhostAvatarElement` `'div' \| 'span'` | `"span"` | Root host.                                              |
| `name` | `string`                               | —        | Initials source and default `alt`.                      |
| `src`  | `string`                               | —        | Image URL. Load is confirmed after mount on the client. |

| Slot       | Slot props | Description                            |
| ---------- | ---------- | -------------------------------------- |
| `fallback` | —          | Shown when the image is not displayed. |

<!-- @generated docs-api:vue/ghost-avatar end -->

Template ref: `element` (`HTMLElement | null`).
