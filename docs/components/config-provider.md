# GhostConfigProvider

`GhostConfigProvider` states the locale, the writing direction, the portal
target, translated strings and the router link once for a part of the application. A component below it reads a value
only when its own prop is not set. The provider renders no element and has no
styles, so import it from `@ghostvue/vue` even when the components come from
`@ghostvue/themes`.

## One locale for a screen {#shared-locale}

<GhostExample id="config-provider/shared-locale" />

Switch the billing region. The amount, the due date and the calendar in the
date picker change together, and none of them has a `locale` prop. The amount
and the date in your data stay the same: a new locale formats a value again and
never emits an update.

Set `lang` on your own element, as the example does. The provider does not
write to the document.

## A nested right-to-left region {#nested-region}

<GhostExample id="config-provider/nested-region" />

The inner provider sets only `dir`, so `locale` still comes from the outer one.
Open **Page actions**: the menu is in `<body>`, outside the right-to-left
element, and still opens its child menu to the left.

Set both values: `dir` on your element, which lays out the page, and `dir` on
the provider. The provider's value is used only where there is no layout to
read:

- in the server render and the first client render;
- as the `dir` attribute of a surface that teleports, such as a menu, a dialog
  or a tooltip.

Everywhere else arrow keys follow the direction that is
[drawn on screen](../architecture/focus.md#text-direction), so the provider
cannot reverse them by mistake.

## Translate built-in strings {#messages}

Some components bring their own words, such as the message of an empty required
select or the announcement after a copy. `messages` replaces them for a whole
application:

```vue
<script setup lang="ts">
import { GhostConfigProvider, type GhostConfigMessages } from '@ghostvue/vue'

const messages: GhostConfigMessages = {
  select: { required: 'Choose an option.' },
  tagsInput: { removeLabel: (value) => `Remove label ${value}` },
}
</script>

<template>
  <GhostConfigProvider :messages="messages">
    <RouterView />
  </GhostConfigProvider>
</template>
```

A key is the root component's name without `Ghost`: `alertDialog`, `avatarGroup`, `barChart`, `board`, `breadcrumb`, `bulletChart`, `carousel`, `citation`, `codeBlock`, `colorPicker`, `combobox`, `comboChart`, `commandPalette`, `copyButton`, `dataGridRanges`, `dataTablePreset`, `datePicker`, `dateTimePicker`, `diff`, `editable`, `fileUpload`, `floatingActionBar`, `formErrorSummary`, `gantt`, `heatmap`, `lineChart`, `mention`, `navigationShell`, `numberInput`, `pagination`, `passwordInput`, `pieChart`, `promptComposer`, `queryBuilder`, `rating`, `reasoning`, `scatterChart`, `scheduler`, `select`, `slider`, `sparkline`, `stepper`, `tagsInput`, `timePicker`, `toolCall`, `tour`, `transfer` and `treeSelect`. The members are those of the component's own `messages` prop. `dataGridRanges` is for the option of [`useGhostDataGridRanges`](./data-grid.md#ranges-api). `GhostDiffSideBySide` reads `diff` too. The combobox and the command palette have separate keys, although their members are the same.

Strings merge one by one. A nested provider or a component that sets one member
keeps the others, and a member you leave out stays in English. Where a component
also has a prop for one string, such as `next-label` on pagination, that prop
wins. The tag has no key, because its text is the whole name of one remove
button.

Pass a ref to change the language later. Keep the object outside the template:
an object written in the template is new on every render, and so are the strings
of every component below.

## Links through your router {#links}

Without help, every in-app link needs `:as="RouterLink"` and `to`. `resolveLink`
does it for all of them: it receives the `href` of a `GhostLink` and returns the
component to render with its props.

```vue
<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { GhostConfigProvider, type GhostLinkResolver } from '@ghostvue/vue'
import { GhostLink } from '@ghostvue/themes'

const resolveLink: GhostLinkResolver = (href) =>
  href.startsWith('/') && !href.startsWith('//')
    ? { as: RouterLink, to: href }
    : undefined
</script>

<template>
  <GhostConfigProvider :resolve-link="resolveLink">
    <GhostLink href="/settings">Settings</GhostLink>
    <GhostLink href="https://vuejs.org" external>Vue</GhostLink>
  </GhostConfigProvider>
</template>
```

"Settings" now navigates without a page load. Return `undefined` for an address
your router does not own; GhostVue does not inspect it.

[Breadcrumb links](./breadcrumb.md#router-links) and the
[page links](./pagination.md#page-links) of a pagination use it too.

A link keeps its plain anchor, and the function is not called, when the link
has its own `as`, `external`, `disabled`, `download`, or a `target` other than
`_self`. Use `as="a"` to opt one link out. See the
[link specification](/specs/link#provider-link-resolver) for the order in which
props are merged.

## Which value wins {#precedence}

Each field is resolved on its own, in this order:

1. The component's own prop, including `''` and `null`.
2. The nearest provider that sets the field, then the next one out.
3. The component's built-in default.

`undefined` always means "not set". `portal-to` accepts `null` as a value: it
renders overlays inline.

| Field         | Read by                                                                                                                                                                | Default without a provider                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `locale`      | Bar chart, Bullet chart, Calendar, Combo chart, Date picker, Date-time picker, Gantt, Heatmap, Line chart, Pie chart, Scatter chart, Scheduler, Sparkline, Time picker | `'en-US'`                                                   |
| `locale`      | Number input                                                                                                                                                           | The runtime's locale                                        |
| `dir`         | Bar chart, Line chart, Slider, Sparkline and Tree, until they mount                                                                                                    | `'ltr'`                                                     |
| `dir`         | Every overlay below, on the surface it teleports                                                                                                                       | No attribute: the surface takes the direction of its target |
| `portalTo`    | `GhostPortal`, and every menu, dialog, drawer, popover, hover card, tooltip, list and toast viewport it moves                                                          | `'body'`                                                    |
| `messages`    | Every component with a `messages` prop, except the tag                                                                                                                 | English strings                                             |
| `resolveLink` | `GhostLink` and `GhostBreadcrumbLink` without `as`, the page links of `GhostPagination`, and the links in the values table of a chart                                  | A native anchor                                             |

An overlay belongs to the provider around the component, not to the one around
the place it mounts.

## Overlays in one container {#portal-target}

Point `portal-to` at an element of yours when overlays must stay inside it, for
example a themed region or a full-screen element:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { GhostConfigProvider } from '@ghostvue/vue'

const overlays = useTemplateRef<HTMLElement>('overlays')
</script>

<template>
  <div data-ghost-theme="dusk">
    <GhostConfigProvider :portal-to="overlays">
      <EditorScreen />
    </GhostConfigProvider>
    <div ref="overlays"></div>
  </div>
</template>
```

An element avoids the lookup problem of a selector: until the ref is filled, an
open overlay stays inline. A selector must match when the overlay mounts.

## A whole application {#application}

`provideGhostConfig` does the same from a script. Pass the application as the
second argument, or leave it out in a component's `setup`. It accepts an
object, a ref or a getter; a ref or a getter stays reactive:

```ts
import { createApp, ref } from 'vue'
import { provideGhostConfig } from '@ghostvue/vue'

import App from './App.vue'

const locale = ref('en-GB')
const app = createApp(App)

provideGhostConfig(() => ({ locale: locale.value }), app)
app.mount('#app')
```

`useGhostConfig()` returns the merged options as a read-only ref, for your own
components that format dates or numbers. Without a provider it holds an empty
object. A component that also calls `provideGhostConfig` still reads the options
from above it.

```ts
import { computed } from 'vue'
import { useGhostConfig } from '@ghostvue/vue'

const config = useGhostConfig()
const price = computed(() =>
  new Intl.NumberFormat(config.value.locale ?? 'en-US').format(1250),
)
```

The `useGhost*` composables behind the components take their options from you
and do not read `locale` from the provider. Pass it from `useGhostConfig()`.

## Server rendering {#server-rendering}

The options travel with the application instance, so two requests rendered at
the same time never share a locale. Give the server and the first client render
the same options. An element cannot exist on the server, so a `portalTo` element
is `null` there and overlays render inline until mount.

## API

<!-- @generated docs-api:vue/ghost-config-provider begin -->

<!-- Source: packages/vue/manifests/ghost-config-provider.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop          | Type                  | Default | Description                                                                                                                                                                                                             |
| ------------- | --------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dir`         | `'ltr' \| 'rtl'`      | —       | Writing direction where computed CSS direction is not available: the server render, the first client render, and a surface that teleports out of its place. It does not replace `dir` on the application's own element. |
| `locale`      | `string`              | —       | BCP 47 tag for formatting and parsing dates and numbers.                                                                                                                                                                |
| `messages`    | `GhostConfigMessages` | —       | Built-in strings by family. Nested providers merge member by member.                                                                                                                                                    |
| `portalTo`    | `GhostPortalTarget`   | —       | Where overlays teleport: a CSS selector, an element, or `null` to render them inline.                                                                                                                                   |
| `resolveLink` | `GhostLinkResolver`   | —       | Renders plain `GhostLink`s, breadcrumb links and the page links of a pagination through the application's router. A link with its own `as` keeps it.                                                                    |

| Slot      | Slot props | Description                                              |
| --------- | ---------- | -------------------------------------------------------- |
| `default` | —          | The part of the application that follows these defaults. |

<!-- @generated docs-api:vue/ghost-config-provider end -->

The provider emits no events and exposes no methods.

## Accessibility

The provider adds no markup, roles or keys. Changing a value announces nothing
and keeps focus where it is. A new `portalTo` moves a surface that is open.

## Specification

See [GhostConfigProvider specification](/specs/config-provider).
