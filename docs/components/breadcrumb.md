# GhostBreadcrumb

`GhostBreadcrumb` implements the WAI-ARIA APG breadcrumb pattern with compound
list, item, link, page, separator, and ellipsis parts. Import the parts from
`@ghostvue/themes` for the default trail styling. For unstyled markup with your
own CSS, see [Advanced: headless composition](#advanced-headless-composition).

## Show where a page sits {#workspace-breadcrumb-trail}

<GhostExample id="breadcrumb/workspace-trail" />

A release page header leads with a `GhostBreadcrumb` trail from
`@ghostvue/themes`. Each ancestor is a `GhostBreadcrumbLink`, an ordinary
`<a href>` that the browser or your router follows, so readers can Tab to a
parent and press Enter to go there. The current release is a
`GhostBreadcrumbPage`, which sets `aria-current="page"` and is not a link.
`aria-label="Project location"` names the navigation landmark, so screen reader
users can tell it from the site navigation.

Three middle folders sit behind a `GhostBreadcrumbEllipsis` labelled "Show
parent folders". Press Enter or Space on it to open a menu of those links, then
Tab through them; Escape closes the menu and returns focus to the ellipsis.

## Collapsed middle segments

<GhostExample id="breadcrumb/collapsed" />

`GhostBreadcrumbEllipsis` composes `GhostPopover` so middle segments stay
reachable by keyboard and assistive technologies. Put collapsed links in the
ellipsis default slot and give the ellipsis a `label` that says what it hides.
Attributes such as `class` and `style` land on the ellipsis host element. The
popover content is portaled to `body`; the themed part marks both the trigger
and that content with `data-themed`, so the menu gets the elevated popover
surface without a `.ghost-theme` ancestor.

Place each `GhostBreadcrumbSeparator` inside the same `GhostBreadcrumbItem` as
the preceding link or ellipsis, so separators never become invalid direct
children of the `ol`.

Following a link in the list closes it and returns focus to the ellipsis. A
click that opens a new tab leaves the list open.

## Fit a trail to its space {#narrow-trail}

<GhostExample id="breadcrumb/narrow-trail" />

Render the middle folders twice, as items of the trail and as links in the
ellipsis, and let a container query show one of the two:

```css
.trail {
  container-type: inline-size;
  flex: 1;
}
@container (width > 30rem) {
  .collapsed {
    display: none;
  }
}
@container (width <= 30rem) {
  .middle {
    display: none;
  }
}
```

- `display: none` also removes an item from the accessibility tree and the tab
  order, so each ancestor is offered once at any width.
- Keep the current page in an item of its own that no rule hides.
- Nothing is measured in the browser, so a server-rendered trail does not jump.
- Choose the width that fits your trail. For names that users write, also limit
  the link, as `.name` does in the example, with `max-inline-size` and
  `text-overflow: ellipsis`. Screen readers still read the full name.
- A size container takes no width from its content. In a flex header the trail
  needs `flex: 1`, or it has no width.
- If the space grows while the list is open, the list stays open until it is
  closed.

## Router links {#router-links}

Set `resolveLink` on a [config provider](./config-provider.md) once and every
`GhostBreadcrumbLink` with a plain `href` goes through your router, like
`GhostLink`, also inside the ellipsis:

```vue
<GhostConfigProvider :resolve-link="resolveLink">
  <GhostBreadcrumbLink href="/reports">Reports</GhostBreadcrumbLink>
</GhostConfigProvider>
```

A link with its own `as`, a `download` or a `target` other than `_self` is left
alone, so `as="a"` keeps one link native. An ancestor is never marked as the
current page, even where the router would do so because it ignores the query. Set
`aria-current` on the link yourself if you need it.

Without a config provider, pass the router's component to each link:

```vue
<GhostBreadcrumbLink
  :as="RouterLink"
  to="/reports"
>Reports</GhostBreadcrumbLink>
```

## Custom separators

Use the separator slot for non-default glyphs:

```vue
<GhostBreadcrumbSeparator aria-hidden="true">/</GhostBreadcrumbSeparator>
```

Decorative separators are always `aria-hidden="true"`.

## Accessibility

Follow the [breadcrumb specification](/specs/breadcrumb#accessibility-contract)
for landmark naming, current-page semantics, and ellipsis keyboard support.

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, the same parts from
`@ghostvue/vue` render the landmark, ordered list, links, current page and
separators with no visual styling.

### Basic trail {#basic-trail}

<GhostExample id="breadcrumb/basic" />

Ancestor segments use `GhostBreadcrumbLink`. The current page uses
`GhostBreadcrumbPage`, which sets `aria-current="page"`. The headless parts add
no list reset or inline layout. The example's own CSS lays the trail out on one
wrapping line and styles the parts through their `data-part` hooks (`list`,
`item`, `link`, `separator`, `page`), with system-color fallbacks so it stays
readable without a theme.

### Your own markup with `useGhostBreadcrumb` {#use-ghost-breadcrumb}

`useGhostBreadcrumb` from `@ghostvue/vue` returns `rootProps` for a `<nav>` that
you render yourself: the name of the landmark, and the hooks that styles select
on. `ariaLabel` replaces the name "Breadcrumb". You add the list, and
`aria-current="page"` on the current page:

```vue
<script setup lang="ts">
import { useGhostBreadcrumb } from '@ghostvue/vue'

const { rootProps } = useGhostBreadcrumb({ ariaLabel: 'Project path' })
</script>

<template>
  <nav v-bind="rootProps">
    <ol>
      <li><a href="/projects">Projects</a></li>
      <li><span aria-current="page">Website</span></li>
    </ol>
  </nav>
</template>
```

### Styling hooks

<!-- @generated docs-api:styling/ghost-breadcrumb begin -->

<!-- Source: styling in packages/vue/manifests/ghost-breadcrumb.manifest.json, packages/vue/manifests/ghost-breadcrumb-ellipsis.manifest.json, packages/vue/manifests/ghost-breadcrumb-item.manifest.json, packages/vue/manifests/ghost-breadcrumb-link.manifest.json, packages/vue/manifests/ghost-breadcrumb-list.manifest.json, packages/vue/manifests/ghost-breadcrumb-page.manifest.json, packages/vue/manifests/ghost-breadcrumb-separator.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                  | Hook                    | Description                                     |
| -------------------------- | ----------------------- | ----------------------------------------------- |
| `GhostBreadcrumb`          | `data-part="root"`      | Navigation landmark with data-ghost-breadcrumb. |
| `GhostBreadcrumbEllipsis`  | `data-part="ellipsis"`  | Collapsed segment disclosure trigger.           |
| `GhostBreadcrumbItem`      | `data-part="item"`      | Breadcrumb list item.                           |
| `GhostBreadcrumbLink`      | `data-part="link"`      | Ancestor segment control.                       |
| `GhostBreadcrumbList`      | `data-part="list"`      | Ordered trail list marked data-part="list".     |
| `GhostBreadcrumbPage`      | `data-part="page"`      | Current page text.                              |
| `GhostBreadcrumbSeparator` | `data-part="separator"` | Decorative separator glyph.                     |

The components on this page also set `[aria-current]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-breadcrumb end -->

## API

See the [specification](/specs/breadcrumb). Generated manifests live under
`packages/vue/manifests/ghost-breadcrumb*.manifest.json`.

<!-- @generated docs-api:vue/ghost-breadcrumb begin -->

<!-- Source: packages/vue/manifests/ghost-breadcrumb.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop        | Type                               | Default | Description                                                                                                                                  |
| ----------- | ---------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `ariaLabel` | `string`                           | —       | Accessible name for the breadcrumb navigation. Wins over `messages.label`. Falls back to 'Breadcrumb'.                                       |
| `as`        | `GhostBreadcrumbElement`           | `"nav"` | Tag name or component rendered for the navigation landmark.                                                                                  |
| `messages`  | `Partial<GhostBreadcrumbMessages>` | —       | Built-in names of the breadcrumb and its parts. Members you leave out come from the nearest `GhostConfigProvider`, then keep their defaults. |

| Slot      | Slot props | Description                                                                                                      |
| --------- | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `default` | —          | Breadcrumb trail content, typically one `GhostBreadcrumbList` of items, rendered inside the navigation landmark. |

<!-- @generated docs-api:vue/ghost-breadcrumb end -->

<!-- @generated docs-api:themes/ghost-breadcrumb begin -->

<!-- Source: packages/themes/manifests/ghost-breadcrumb.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostBreadcrumb` API, which it forwards.

<!-- @generated docs-api:themes/ghost-breadcrumb end -->

| Part                       | Element | Key semantics                    |
| -------------------------- | ------- | -------------------------------- |
| `GhostBreadcrumb`          | `nav`   | `aria-label`                     |
| `GhostBreadcrumbList`      | `ol`    | ordered trail                    |
| `GhostBreadcrumbItem`      | `li`    | wraps segment + separator        |
| `GhostBreadcrumbLink`      | `a`     | ancestor hyperlink               |
| `GhostBreadcrumbPage`      | `span`  | `aria-current="page"`            |
| `GhostBreadcrumbSeparator` | `span`  | `aria-hidden`                    |
| `GhostBreadcrumbEllipsis`  | button  | popover with collapsed ancestors |

`messages` on the root translates the name of the landmark (`label`) and of the
button behind the collapsed segments (`ellipsis`).

`GhostBreadcrumbLink` takes a router link component through `as`, typed like
[`GhostLink`](/components/link#router-composition): `:as="RouterLink"` checks
`to` under `strictTemplates`.
