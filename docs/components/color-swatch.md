# GhostColorSwatch

`GhostColorSwatch` is a small chip that shows one color, for token lists, chart
legends and theme previews. Import it from `@ghostvue/themes` for the border,
sizes and transparency pattern.

## Beside a visible label {#themed-use}

<GhostExample id="color-swatch/tokens" />

Pass a custom property name, and the swatch follows the theme and dark mode. The
text beside each swatch says what the color is, so screen readers skip the
swatch itself.

```vue
<GhostColorSwatch color="--ghost-action-primary-bg" />
Primary action
```

## On its own {#standalone}

<GhostExample id="color-swatch/standalone" />

When no text names the color, add `aria-label` or `aria-labelledby`. The swatch
is then announced as an image with that name.

```vue
<GhostColorSwatch color="#1d4ed8" aria-label="Primary action, #1d4ed8" />
```

| Is the color named in text beside it? | Do this                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| Yes                                   | Pass only `color`. The swatch is hidden from screen readers.                    |
| No                                    | Add `aria-label`. Say what the color means or its token, not only a color word. |

A swatch without a name is hidden and nothing warns you, so check the second
case yourself. Never let the color alone carry meaning: people who cannot tell
two colors apart need the text.

## Transparency and sizes {#transparency}

<GhostExample id="color-swatch/transparency" />

A checkerboard shows through transparent colors. `size` is `sm`, `md` or `lg`.
For another size set `--ghost-color-swatch-size`, and for another shape set
`border-radius`, both on the swatch.

In forced colors mode the swatch keeps its color, because the color is the
content, and its border takes the system text color.

## Accepted colors {#accepted-colors}

`color` takes any CSS color, `var(--name)`, `var(--name, fallback)` or a bare
custom property name such as `--name`. A custom property that does not exist
shows an empty chip.

The value ends up in a `style` attribute, so the component leaves out a value
that could add other styles or load a file: one with `;`, `:`, quotes, braces, a
backslash, unbalanced parentheses, `url()`, `image()` or `image-set()`. It then
shows an empty chip, and development builds log
[GHOST191](../warnings.md#ghost191). This is not a check that the value is a
color. If users type the color, validate it first.

## When not to use it

- **To show a status.** Use [GhostBadge](./badge.md) or
  [GhostInlineAlert](./inline-alert.md), which carry text.
- **As a button.** A swatch is not a control. Put it inside a
  [GhostButton](./button.md) with a name of its own.

The full contract is in the [GhostColorSwatch
specification](/specs/color-swatch).

## Advanced: headless use {#advanced-headless-use}

<GhostExample id="color-swatch/headless" />

`GhostColorSwatch` from `@ghostvue/vue` is an empty `<span>` with the color in
`--ghost-color-swatch-color`. Give it a size and use that property as the
`background-color`. Also set `forced-color-adjust: none` and a border, or the
swatch disappears in forced colors mode.

## Styling hooks

<!-- @generated docs-api:styling/ghost-color-swatch begin -->

<!-- Source: styling in packages/vue/manifests/ghost-color-swatch.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                         | Description                                                                               |
| ------------------ | ---------------------------- | ----------------------------------------------------------------------------------------- |
| `GhostColorSwatch` | `data-part="root"`           | The span. Empty and unstyled without a theme.                                             |
| `GhostColorSwatch` | `--ghost-color-swatch-color` | The accepted color, written inline by the component. Missing when the color was rejected. |

<!-- @generated docs-api:styling/ghost-color-swatch end -->

## API

<!-- @generated docs-api:vue/ghost-color-swatch begin -->

<!-- Source: packages/vue/manifests/ghost-color-swatch.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop    | Type     | Default  | Description                                                              |
| ------- | -------- | -------- | ------------------------------------------------------------------------ |
| `color` | `string` | Required | Any CSS color, `var(--name)`, or a bare custom property name (`--name`). |

<!-- @generated docs-api:vue/ghost-color-swatch end -->

<!-- @generated docs-api:themes/ghost-color-swatch begin -->

<!-- Source: packages/themes/manifests/ghost-color-swatch.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostColorSwatch` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                         |
| ------ | ---------------------- | ------- | ----------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Chip dimensions: 1, 1.25 or 1.5rem. Set --ghost-color-swatch-size for another size. |

<!-- @generated docs-api:themes/ghost-color-swatch end -->
