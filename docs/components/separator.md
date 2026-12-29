# GhostSeparator

`GhostSeparator` is a visual and semantic divider for menus, toolbars, and
layouts. Import it from `@ghostvue/themes` for the default hairline treatment.
To draw your own rules, see
[Advanced: headless composition](#advanced-headless-composition).

## Release metadata and action groups

<GhostExample id="separator/release-header" />

The release header uses three themed `GhostSeparator` rules from
`@ghostvue/themes`, and each one makes a different choice:

- **Between version, license and update time:** `orientation="vertical"` with
  `decorative`. The rules are only visual, so assistive technology reads the
  three values as one line of metadata.
- **Between the header and the actions:** the default horizontal rule, a native
  `<hr>` that keeps separator semantics because the header and the actions are
  separate sections.
- **Between the action groups:** a semantic vertical separator
  (`role="separator"`, `aria-orientation="vertical"`), so assistive technology
  hears the review actions and the promote action as separate sets.

## Basic use

The default is a native `<hr>`: implicit `role="separator"`, horizontal
orientation, and no extra ARIA. It is empty; the component has no content slot
because native `hr` cannot have children and `separator` descendants would be
presentational.

## Vertical grouping

Vertical rules have no native element, so the default host is a `div` with
`role="separator"` and `aria-orientation="vertical"`. Place them in a stretching
flex or grid row so they have a block size:

<GhostExample id="separator/themed" />

Inside a [`GhostToolbar`](./toolbar.md#separators), the same rules group the
toolbar's buttons and the toolbar provides arrow-key focus.

## Decorative lines

When the line is only visual and does not group anything for assistive
technology, set `decorative`, as the release header's metadata row does. The
element stays in the layout but has `role="none"` and no `aria-orientation`, so
it is not a separator in the accessibility tree.

Do not mark menu or toolbar grouping separators decorative. Those need
`role="separator"` so grouped items are announced as separate sets.

## Lists and menus

Themed menus such as [`GhostDropdownMenu`](./dropdown-menu.md#items-and-groups)
ship their own separator part. To build a list-shaped menu yourself, see the
[headless list separator](#headless-list).

## Themed use

Importing `GhostSeparator` from `@ghostvue/themes` loads every style it needs.
If you import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/separator.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

There are no extra visual props; color is `--ghost-border-default` and thickness
is `--ghost-border-hairline-width`. The themed separator renders no wrapper: it
marks its own root with `data-themed`, so `as="li"` stays a direct child of its
list and `class` lands on the separator itself.

<!-- @generated docs-api:themes/ghost-separator begin -->

<!-- Source: packages/themes/manifests/ghost-separator.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostSeparator` API, which it forwards.

<!-- @generated docs-api:themes/ghost-separator end -->

## Accessibility and environment behavior

Semantic horizontal `hr` uses native separator semantics. Other semantic hosts
set `role="separator"`; vertical ones also set `aria-orientation="vertical"`.
Decorative instances set `role="none"` and omit `aria-orientation`. The
component is not focusable and adds no keyboard behavior. Window splitters
(focusable, resizable) are out of scope.

SSR markup is deterministic from props. Setup does not read browser globals.

See the [GhostSeparator specification](/specs/separator) for the complete
behavior and compatibility contract.

## Advanced: headless composition

For teams that bring their own design system, the headless `GhostSeparator` from
`@ghostvue/vue` sets the same roles and orientation with no visuals. The
examples below draw the line only where they bring their own CSS.

### Headless horizontal rule {#headless-horizontal}

<GhostExample id="separator/basic" />

### Headless vertical rule {#headless-vertical}

<GhostExample id="separator/vertical" />

### Headless decorative rule {#headless-decorative}

<GhostExample id="separator/decorative" />

### Headless list separator {#headless-list}

Inside a list-shaped menu, render the separator as an `li`. The parent should
use `role="menu"` so the `li` is a grouping separator rather than a broken
list item:

<GhostExample id="separator/list" />

### Composable

`useGhostSeparator` returns `as` and `rootProps` for a host you render
yourself. The [GhostSeparator reference page](/reference/vue/ghost-separator)
renders the `separator/composable` example with its source.

### Styling

The unstyled component renders one element with class `ghost-separator`,
`data-part="root"`, and `data-orientation="horizontal"` or
`data-orientation="vertical"`. There is no `data-state` and no internal wrapper
to target.

```css
.ghost-separator[data-orientation='vertical'] {
  /* Applies only to vertical rules. */
}
```

You can also import the stylesheet and wrap unstyled separators in
`.ghost-theme` when you want a region of headless components to pick up the
defaults. See the [default theme guide](../themes/default.md).

<!-- @generated docs-api:styling/ghost-separator begin -->

<!-- Source: styling in packages/vue/manifests/ghost-separator.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component        | Hook                                         | Description                                       |
| ---------------- | -------------------------------------------- | ------------------------------------------------- |
| `GhostSeparator` | `data-part="root"`                           | The single rendered element selected by as.       |
| `GhostSeparator` | `data-orientation`: `horizontal`, `vertical` | Resolved orientation on the root. Always present. |

<!-- @generated docs-api:styling/ghost-separator end -->

## API

<!-- @generated docs-api:vue/ghost-separator begin -->

<!-- Source: packages/vue/manifests/ghost-separator.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                                                     | Default        | Description                                                                                                                                                   |
| ------------- | -------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `as`          | `GhostSeparatorElement` `'div' \| 'hr' \| 'li'`          | —              | Rendered root element. Omit to get hr when horizontal and div when vertical. li is valid inside a list-shaped menu (role=menu).                               |
| `decorative`  | `boolean`                                                | `false`        | When true, sets role=none so the line is omitted from the accessibility tree. Defaults false so native hr and menu/toolbar grouping keep separator semantics. |
| `orientation` | `GhostSeparatorOrientation` `'horizontal' \| 'vertical'` | `"horizontal"` | Axis of the line. Vertical has no native element, so the default as becomes div.                                                                              |

<!-- @generated docs-api:vue/ghost-separator end -->

Native attributes fall through to the single root. The component owns `role`
and `aria-orientation`; pass `id`, `class`, `data-*`, or `aria-label` as
ordinary attributes when you need them. There is no v-model and no exposed
ref contract.
