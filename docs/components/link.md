# GhostLink

`GhostLink` is a navigation control that preserves native link semantics, adds
safe new-tab defaults, and supports router composition through `as`. Import it
from `@ghostvue/themes` for the default inline, subtle, and button-styled
treatments. For the unstyled primitive and the `useGhostLink` composable, see
[Advanced: headless composition](#advanced-headless-composition).

## Link to docs and outside resources {#documentation-resource-links}

<GhostExample id="link/documentation-footer" />

A support card built with `GhostLink` from `@ghostvue/themes` mixes the link
kinds most apps need:

- **In-app routes.** "Getting started" and "Theme token reference" are
  same-tab links to pages on this site. Follow one and the page changes; the
  browser history and middle-click behave as they do for any `<a href>`.
- **New-tab link.** "WAI-ARIA Authoring Practices" sets `target="_blank"`, so
  GhostLink adds `rel="noopener noreferrer"`, shows the external icon, and
  appends a visually hidden "(Opens in new tab)" to its accessible name.
- **Same-tab external link.** "Vue.js documentation" sets `external`: it shows
  the icon but leaves the current tab in charge.
- **Disabled link.** The archived migration guide is `disabled`, so it has no
  `href`, leaves the tab order, and announces as unavailable.

Every enabled link shows the shared focus ring when reached with Tab.

## External and new-tab links

<GhostExample id="link/external" />

`target="_blank"` adds `rel="noopener noreferrer"`, shows the external icon, and
appends `newTabLabel` for assistive technology. Set `external` when the
destination is outside the app but opens in the same tab. Any `rel` you pass is
merged with the safe values, not replaced.

## Disabled links

<GhostExample id="link/disabled" />

Disabled links drop `href` on native anchors, use `tabindex="-1"`, expose
`data-state="disabled"`, and ignore `click` and `auxclick` (middle-click) in
the capture phase.

## Router composition

<GhostExample id="link/router" />

Pass your framework link component (`RouterLink`, `NuxtLink`, …) to `as` and
keep supplying its ordinary props (`to` or custom equivalents) through
fallthrough attributes. The themed styles land on the anchor the router
component renders. GhostVue does not bundle or import `vue-router`; the example
defines a small stand-in so it runs on its own.

To do this for every link of an application, set `resolveLink` on a
[config provider](./config-provider.md#links). It applies to links that have no
`as`. In a Nuxt app, [`links: true`](../auto-imports.md#nuxt-links) does it.

`as` is a type parameter, so with `vueCompilerOptions.strictTemplates` the
target's props are checked: `<GhostLink :as="RouterLink" to="/settings">`
types `to`, and leaving out a required prop is a compile-time error. An element
target keeps that element's attributes. `GhostLink` sets `href` only on a
native anchor, so it never passes `href` to a component target, and the type
rejects it there; give the component its own prop (`to`) instead.

## Inline and subtle variants {#themed-use}

<GhostExample id="link/themed" />

Importing `GhostLink` from `@ghostvue/themes` loads every style it needs. If you
import it from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css`, and `@ghostvue/themes/recipes/link.css`.
`appearance="button"` also needs `@ghostvue/themes/recipes/button.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

Visual props exist only on the themed wrapper:

<!-- @generated docs-api:themes/ghost-link begin -->

<!-- Source: packages/themes/manifests/ghost-link.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostLink` API, which it forwards:

| Prop         | Type                                                                | Default    | Description                                                                               |
| ------------ | ------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------- |
| `appearance` | `'link' \| 'button'`                                                | `"link"`   | Visual presentation mode. Use button for GhostButton-styled navigation links.             |
| `variant`    | `'inline' \| 'subtle' \| 'solid' \| 'soft' \| 'outline' \| 'ghost'` | `"inline"` | Visual treatment. Defaults to inline for link appearance and solid for button appearance. |
| `tone`       | `'accent' \| 'neutral' \| 'danger'`                                 | `"accent"` | Color intent. Danger applies when appearance is button. The default omits data-tone.      |
| `size`       | `'sm' \| 'md' \| 'lg'`                                              | `"md"`     | Control size when appearance is button. The default omits data-size.                      |

<!-- @generated docs-api:themes/ghost-link end -->

Defaults omit matching `data-*` hooks so CSS can treat a missing attribute as
`inline` / `accent`. Focus-visible uses the shared focus-ring tokens.

## Button-styled links

<GhostExample id="link/button" />

Set `appearance="button"` when a navigation link should look like a
`GhostButton` (for example hero calls to action). It keeps real `<a>` semantics,
`disabled` `href` removal, and `target="_blank"` safety while accepting
`variant` (`solid`, `soft`, `outline`, `ghost`), `tone` (`accent`, `neutral`,
`danger`), and `size` (`sm`, `md`, `lg`).

## Accessibility

- Use real link text or `aria-label` / `aria-labelledby`.
- Decorative external icons stay `aria-hidden`; new-tab intent is carried by
  `GhostVisuallyHidden` text.
- Disabled links are not in the tab order and must not retain an `href`.

Specification: [GhostLink specification](/specs/link).

## Advanced: headless composition {#advanced-headless-composition}

For teams that bring their own design system, `GhostLink` from `@ghostvue/vue`
keeps the same link behavior with no visual styling, and `useGhostLink` applies
it to an anchor you render yourself.

### Basic use {#basic-use}

<GhostExample id="link/basic" />

Native `href`, `target`, and event listeners fall through to the root host. Without
`as`, the root is a native `a`. Style it through the `ghost-link` class and the
`data-part` and `data-state` hooks.

### Composable {#composable}

<GhostExample id="link/composable" />

`useGhostLink` returns `rootProps` for a host you already render, including the
safe `rel`, disabled `href` removal, and `aria-disabled`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-link begin -->

<!-- Source: styling in packages/vue/manifests/ghost-link.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component   | Hook                        | Description                                                   |
| ----------- | --------------------------- | ------------------------------------------------------------- |
| `GhostLink` | `data-part="root"`          | The navigable host element.                                   |
| `GhostLink` | `data-part="external-icon"` | Decorative external navigation icon.                          |
| `GhostLink` | `data-state="disabled"`     | Navigation is unavailable; href is removed on native anchors. |

<!-- @generated docs-api:styling/ghost-link end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, CSS variables, and executable examples.

<!-- @generated docs-api:vue/ghost-link begin -->

<!-- Source: packages/vue/manifests/ghost-link.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                          | Default              | Description                                                                                                                                                                                                        |
| ------------- | ----------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `as`          | `GhostLinkElement \| TTarget` | —                    | Host element or router component (`RouterLink`, `NuxtLink`, …). Unset renders a native `a`, or what the `resolveLink` of a config provider returns. The type parameter `TTarget` types a component target's props. |
| `disabled`    | `boolean`                     | `false`              | Removes `href`, sets `aria-disabled`, and cancels activation.                                                                                                                                                      |
| `external`    | `boolean`                     | `false`              | Shows the external icon for same-tab outbound links.                                                                                                                                                               |
| `newTabLabel` | `string`                      | `"Opens in new tab"` | Visually hidden hint when `target="_blank"`.                                                                                                                                                                       |

| Slot                | Slot props | Description                                                                                |
| ------------------- | ---------- | ------------------------------------------------------------------------------------------ |
| `default`           | —          | Visible link text. Provide aria-label or aria-labelledby when the slot is empty.           |
| `externalIndicator` | —          | Decorative external icon inside data-part=external-icon. Hidden from assistive technology. |

<!-- @generated docs-api:vue/ghost-link end -->
