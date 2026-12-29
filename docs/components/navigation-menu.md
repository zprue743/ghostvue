# GhostNavigationMenu

`GhostNavigationMenu` is a row of site links in which some items open a panel with
more links, as in the header of a product or documentation site. Import it from
`@ghostvue/themes` for the default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostNavigationMenu aria-label="Main">
  <GhostNavigationMenuList>
    <GhostNavigationMenuItem value="products">
      <GhostNavigationMenuTrigger>Products</GhostNavigationMenuTrigger>
      <GhostNavigationMenuContent>
        <ul>
          <li><RouterLink to="/billing">Billing</RouterLink></li>
        </ul>
      </GhostNavigationMenuContent>
    </GhostNavigationMenuItem>
    <GhostNavigationMenuItem>
      <RouterLink to="/pricing">Pricing</RouterLink>
    </GhostNavigationMenuItem>
  </GhostNavigationMenuList>
</GhostNavigationMenu>
```

## Navigation menu or menubar? {#navigation-menu-or-menubar}

| You have                                     | Use                                                                         |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| Links to pages, in a site header             | `GhostNavigationMenu`                                                       |
| Commands, such as Copy or Export             | [`GhostMenubar`](./menubar.md) or [`GhostDropdownMenu`](./dropdown-menu.md) |
| The sections of an app, in a bar at the side | [`GhostNavigationShell`](./navigation-shell.md)                             |

The items of a menubar have menu roles. A screen reader then stops reading them as
links, and `Tab` leaves the menu. Here, links stay links.

## Site header {#basic-use}

<GhostExample id="navigation-menu/site-header" />

An item holds a plain link, or a trigger followed by its content. An item with a
trigger needs a unique `value`. `v-model` holds the value of the open item, and
`undefined` when none is open. You need it only to open or close panels yourself.

- **Hover** opens a panel after `openDelay`, and it closes `closeDelay` after the
  pointer has left. On its way to the panel, the pointer can cross the next trigger.
  Set `:open-on-hover="false"` to open by click only.
- **A click** opens a panel that stays open. After hover has opened one, the first
  click keeps it open and the next one closes it.
- **Following a link** closes the panel. `:close-on-navigate="false"` turns this off.

The links are your own, such as `RouterLink`, which also sets `aria-current` on the
current page. A plain list of links right in the panel gets the look you see here.
Anything else in a panel is yours to style.

Closed panels are not in the server's HTML, so every link in a panel must be
reachable on another page too, such as an overview of all products.

## Panel across the whole menu {#full-width}

<GhostExample id="navigation-menu/full-width" />

A panel opens under its trigger and is as wide as its content. With
`data-width="full"` on the content, it is as wide as the menu, so make the menu as
wide as the page.

A panel stays inside the window and scrolls when it is taller than the space below.
With almost no space there, such as in a bar at the bottom, it opens above.
It is not in a portal, because its place after the trigger is what makes `Tab` and
the reading order right. A header with `overflow: hidden` therefore cuts it off.

## Narrow screens {#narrow-screens}

<GhostExample id="navigation-menu/narrow-screen" />

The menu does not change its layout by itself. For a narrow screen, render it with
`orientation="vertical"` in a [`GhostDrawer`](./drawer.md). Panels then open in
place, by click only, and stay open until their trigger, another item, `Escape` or a
link closes them.

Show one of the two menus with a media query and `display: none`, which works in the
server's HTML too:

```vue
<GhostNavigationMenu aria-label="Main" class="wide-only">…</GhostNavigationMenu>
<div class="narrow-only">
  <GhostDrawer>…</GhostDrawer>
</div>
```

## Import styles {#themed-use}

<!-- @generated docs-api:themes/ghost-navigation-menu begin -->

<!-- Source: packages/themes/manifests/ghost-navigation-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostNavigationMenu` API, which it forwards.

<!-- @generated docs-api:themes/ghost-navigation-menu end -->

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css` and `@ghostvue/themes/recipes/navigation-menu.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

It follows the
[disclosure navigation example](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)
of the ARIA Authoring Practices.

- The menu is a `<nav>`. When the page has more than one, name each with
  `aria-label`, without the word "navigation", which screen readers add.
- A trigger is a button with `aria-expanded`. It is not a link: put a section's own
  page in its panel.
- `Enter` and `Space` open and close a panel, and `Tab` goes from the trigger through
  the links of its open panel to the next item. Focus alone opens nothing. There are
  no arrow keys, because they would suggest a menu of commands.
- `Escape` closes the panel, also one that hover opened, and brings focus in it back
  to the trigger. A dialog around the menu stays open.
- Moving focus out of an item closes its panel, except when `vertical`.
- When a panel closes with focus in it, focus goes to its trigger. To move focus to
  the heading of a new page, do so after the navigation.

NVDA and VoiceOver checks have not been done yet. See the
[GhostNavigationMenu specification](/specs/navigation-menu) for the complete
contract.

## Advanced: headless composition {#advanced-headless-composition}

The parts from `@ghostvue/vue` have the same behavior and set no position, so place
the panel yourself, for example below an item with `position: relative`.

<GhostExample id="navigation-menu/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-navigation-menu begin -->

<!-- Source: styling in packages/vue/manifests/ghost-navigation-menu.manifest.json, packages/vue/manifests/ghost-navigation-menu-content.manifest.json, packages/vue/manifests/ghost-navigation-menu-item.manifest.json, packages/vue/manifests/ghost-navigation-menu-list.manifest.json, packages/vue/manifests/ghost-navigation-menu-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component                    | Hook                      | Description                                                                      |
| ---------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| `GhostNavigationMenu`        | `data-part="root"`        | The nav element, with class ghost-navigation-menu.                               |
| `GhostNavigationMenu`        | `data-state="horizontal"` | Applied on data-orientation when the items are in a row.                         |
| `GhostNavigationMenu`        | `data-state="vertical"`   | Applied on data-orientation when the items are stacked and panels open in place. |
| `GhostNavigationMenuContent` | `data-part="content"`     | The panel, with class ghost-navigation-menu-content. Rendered while it is open.  |
| `GhostNavigationMenuContent` | `data-state="open"`       | Applied on data-state while the panel is open.                                   |
| `GhostNavigationMenuContent` | `data-state="closed"`     | Applied on data-state while the panel is closed.                                 |
| `GhostNavigationMenuContent` | `data-state="horizontal"` | Applied on data-orientation when the items are in a row.                         |
| `GhostNavigationMenuContent` | `data-state="vertical"`   | Applied on data-orientation when the items are stacked and panels open in place. |
| `GhostNavigationMenuItem`    | `data-part="item"`        | The li element, with class ghost-navigation-menu-item.                           |
| `GhostNavigationMenuItem`    | `data-state="open"`       | Applied on data-state while its panel is open.                                   |
| `GhostNavigationMenuItem`    | `data-state="closed"`     | Applied on data-state while its panel is closed.                                 |
| `GhostNavigationMenuItem`    | `data-state="horizontal"` | Applied on data-orientation when the items are in a row.                         |
| `GhostNavigationMenuItem`    | `data-state="vertical"`   | Applied on data-orientation when the items are stacked and panels open in place. |
| `GhostNavigationMenuList`    | `data-part="list"`        | The ul element, with class ghost-navigation-menu-list.                           |
| `GhostNavigationMenuList`    | `data-state="horizontal"` | Applied on data-orientation when the items are in a row.                         |
| `GhostNavigationMenuList`    | `data-state="vertical"`   | Applied on data-orientation when the items are stacked and panels open in place. |
| `GhostNavigationMenuTrigger` | `data-part="trigger"`     | The button, with class ghost-navigation-menu-trigger.                            |
| `GhostNavigationMenuTrigger` | `data-state="open"`       | Applied on data-state while its panel is open.                                   |
| `GhostNavigationMenuTrigger` | `data-state="closed"`     | Applied on data-state while its panel is closed.                                 |
| `GhostNavigationMenuTrigger` | `data-state="horizontal"` | Applied on data-orientation when the items are in a row.                         |
| `GhostNavigationMenuTrigger` | `data-state="vertical"`   | Applied on data-orientation when the items are stacked and panels open in place. |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-navigation-menu end -->

## API

### GhostNavigationMenu

<!-- @generated docs-api:vue/ghost-navigation-menu begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-menu.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop              | Type                                                          | Default        | Description                                                                                          |
| ----------------- | ------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| `closeDelay`      | `number`                                                      | `300`          | Milliseconds after the pointer has left the trigger and panel before the panel closes.               |
| `closeOnNavigate` | `boolean`                                                     | `true`         | Closes the open panel when the user follows a link in the menu, or goes back or forward in history.  |
| `defaultValue`    | `string`                                                      | —              | The item that is open at first when `modelValue` is omitted.                                         |
| `modelValue`      | `string`                                                      | —              | The `value` of the open item. `undefined` means that none is open.                                   |
| `openDelay`       | `number`                                                      | `100`          | Milliseconds the pointer rests on a trigger before its panel opens, also when another panel is open. |
| `openOnHover`     | `boolean`                                                     | `true`         | Whether a mouse opens panels by hovering. No effect when `vertical`.                                 |
| `orientation`     | `GhostNavigationMenuOrientation` `'horizontal' \| 'vertical'` | `"horizontal"` | `vertical` opens panels in place, below their trigger, by click only.                                |

| Slot      | Slot props | Description                  |
| --------- | ---------- | ---------------------------- |
| `default` | —          | One GhostNavigationMenuList. |

<!-- @generated docs-api:vue/ghost-navigation-menu end -->

### GhostNavigationMenuList

<!-- @generated docs-api:vue/ghost-navigation-menu-list begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-menu-list.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description |
| --------- | ---------- | ----------- |
| `default` | —          | The items.  |

<!-- @generated docs-api:vue/ghost-navigation-menu-list end -->

### GhostNavigationMenuItem

<!-- @generated docs-api:vue/ghost-navigation-menu-item begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-menu-item.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop    | Type     | Default | Description                                                                                     |
| ------- | -------- | ------- | ----------------------------------------------------------------------------------------------- |
| `value` | `string` | —       | Identifies the item in `v-model`. Required when the item has a trigger, and unique in the menu. |

| Slot      | Slot props | Description                                                                         |
| --------- | ---------- | ----------------------------------------------------------------------------------- |
| `default` | —          | A link, or a GhostNavigationMenuTrigger followed by its GhostNavigationMenuContent. |

<!-- @generated docs-api:vue/ghost-navigation-menu-item end -->

### GhostNavigationMenuTrigger

<!-- @generated docs-api:vue/ghost-navigation-menu-trigger begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-menu-trigger.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop       | Type      | Default | Description                                |
| ---------- | --------- | ------- | ------------------------------------------ |
| `disabled` | `boolean` | `false` | Disables the button. An open panel closes. |

| Slot      | Slot props      | Description                                                             |
| --------- | --------------- | ----------------------------------------------------------------------- |
| `default` | `open: boolean` | The name of the section. The slot props tell whether its panel is open. |

<!-- @generated docs-api:vue/ghost-navigation-menu-trigger end -->

### GhostNavigationMenuContent

<!-- @generated docs-api:vue/ghost-navigation-menu-content begin -->

<!-- Source: packages/vue/manifests/ghost-navigation-menu-content.manifest.json. Run pnpm docs:api:write after it changes. -->

| Slot      | Slot props | Description                                                           |
| --------- | ---------- | --------------------------------------------------------------------- |
| `default` | —          | Any markup. Every link in it must be reachable without the panel too. |

<!-- @generated docs-api:vue/ghost-navigation-menu-content end -->
