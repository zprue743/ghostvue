# GhostIcon

`GhostIcon` draws your app's own icons. It takes SVG path data or a component
from the icon library you already use, paints in the surrounding text color, and
hides the icon from screen readers unless you name it. Import it from
`@ghostvue/themes` to size icons to the text or control around them. For the
unstyled component, see [Advanced: headless use](#advanced-headless-use).

Importing `GhostIcon` from `@ghostvue/themes` loads every style it needs. If you
import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/icon.css`. See [which
import each recipe needs](/themes/default#recipe-imports).

## Icons beside labels

<GhostExample id="icon/navigation" />

GhostVue ships no icons, so keep the ones you use in a map from names to path
data. The map gives you typed names, and icons you don't list never reach the
bundle. Pass a string for one path, or an array when the icon has several.

Path data is drawn as a line, 2 units wide on a 24 by 24 grid. For other
artwork:

- `filled` fills the shape, for solid icons.
- `viewBox` sets the grid, such as `viewBox="0 0 16 16"`.
- `stroke-width` and other SVG attributes pass through to the `svg`.

## Icons in buttons, badges and links

<GhostExample id="icon/in-controls" />

The icon takes its size and color from the control, so the same icon fits every
button size. To change the ratio, set `--ghost-action-icon-size` (default
`1.1em`) on the control or on your theme.

An icon-only button needs a name of its own. Put `aria-label` on the button, not
on the icon.

## Sizes {#sizes}

<GhostExample id="icon/sizes" />

There is no `size` prop, because the icon follows the text or the control around
it. To make one icon larger, set `font-size` on it or on its parent. Path data and
a component in the slot come out at the same size, whatever size the component
asks for.

For an icon that spins while something loads, use
[`GhostSpinner`](./spinner.md), or `loading` on [`GhostButton`](./button.md).

## Icon libraries

Put the library's component in the slot. The theme sizes it like any other icon:

```vue
<script setup lang="ts">
import { House } from '@lucide/vue'
import { GhostIcon } from '@ghostvue/themes'
</script>

<template>
  <GhostIcon><House /></GhostIcon>
</template>
```

`path`, `viewBox` and `filled` don't apply to slot content. Set the library's own
props on its component instead.

## An icon with a meaning

<GhostExample id="icon/named" />

When no text beside the icon says what it means, add `aria-label` or
`aria-labelledby`. The icon is then exposed as an image with that name. Leave
the name off when a label sits next to the icon, or screen readers read it
twice.

## Right-to-left pages

Icons don't mirror on their own, because most shouldn't. Mirror the ones that
point along the reading direction, such as a back arrow:

```css
[dir='rtl'] .back-icon {
  transform: scaleX(-1);
}
```

## Accessibility and environment behavior

- Without a name, the icon has `aria-hidden="true"`. With one, it has
  `role="img"`.
- The icon is never focusable.
- Color comes from `currentColor`, so icons stay visible in forced colors.
- Server and client markup are the same.

See the [GhostIcon specification](/specs/icon) for the complete contract, and
[ADR 0013](../adr/0013-icon-strategy.md) for why GhostVue ships no icon set.

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="icon/headless" />

`GhostIcon` from `@ghostvue/vue` has the same props, slot and accessibility
behavior, and no styles.

With `path`, the root is the `svg` itself, `1em` wide and tall, so `font-size`
sets its size. With slot content, the root is a `span` around it, and the
library decides the size until you style it:

```css
.ghost-icon {
  block-size: 1em;
  display: inline-block;
  inline-size: 1em;
}

.ghost-icon > svg {
  block-size: 100%;
  display: block;
  inline-size: 100%;
}
```

<!-- @generated docs-api:styling/ghost-icon begin -->

<!-- Source: styling in packages/vue/manifests/ghost-icon.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component   | Hook               | Description                                                                                                                            |
| ----------- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `GhostIcon` | `data-part="icon"` | The root: the svg drawn from path, or the span around slot content. Themed controls such as GhostButton and GhostBadge size this part. |

<!-- @generated docs-api:styling/ghost-icon end -->

## API

<!-- @generated docs-api:vue/ghost-icon begin -->

<!-- Source: packages/vue/manifests/ghost-icon.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop      | Type                          | Default       | Description                                                             |
| --------- | ----------------------------- | ------------- | ----------------------------------------------------------------------- |
| `filled`  | `boolean`                     | `false`       | Fills path instead of stroking its outline.                             |
| `path`    | `readonly string[] \| string` | `"[]"`        | SVG path data, or one entry per path. Not used when the slot is filled. |
| `viewBox` | `string`                      | `"0 0 24 24"` | Coordinate system that path was drawn in.                               |

| Slot      | Slot props | Description                                                                                              |
| --------- | ---------- | -------------------------------------------------------------------------------------------------------- |
| `default` | —          | Artwork to draw instead of path: an icon component or an svg element. The root becomes a span around it. |

<!-- @generated docs-api:vue/ghost-icon end -->

<!-- @generated docs-api:themes/ghost-icon begin -->

<!-- Source: packages/themes/manifests/ghost-icon.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostIcon` API, which it forwards.

<!-- @generated docs-api:themes/ghost-icon end -->
