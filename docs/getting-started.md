# Getting started

Install `@ghostvue/vue` and `@ghostvue/themes`, load one theme stylesheet, and
import components from `@ghostvue/themes` to get styled, accessible components
in a few minutes. If you bring your own design system, skip to
[Bring your own styles](#bring-your-own-styles) for the unstyled layer.

> [!WARNING]
> GhostVue is published on npm and is in active pre-1.0 development. Minor
> releases may include breaking API changes. Check the
> [release notes](https://github.com/zprue743/ghostvue/releases) before upgrading.

Coming from 0.11.0? Read [Upgrade to 0.12.0](./upgrade-to-0-12.md). From 0.10.0, first
read [Upgrade to 0.11.0](./upgrade-to-0-11.md). From an older
version, first read [Upgrade to 0.10.0](./upgrade-to-0-10.md), and before it
[Upgrade to 0.9.0](./upgrade-to-0-9.md).

Each installed package also includes its release notes, in
`node_modules/@ghostvue/<package>/CHANGELOG.md`.

## Install

Install both packages. `@ghostvue/vue` holds the accessible behavior and
`@ghostvue/themes` adds the styled wrappers and stylesheets used below. Vue 3.5.30
or newer is a peer dependency, and `@ghostvue/themes` peers on `@ghostvue/vue`
so both share one copy. The GhostVue packages share one version; keep them on
the same release.

```bash
pnpm add @ghostvue/vue @ghostvue/themes
```

## Add a theme

Import a flagship stylesheet once and make the `<html>` element the app's theme
host. Themed components read tokens from the nearest `data-ghost-theme` host,
and overlays such as dialogs and menus teleport to `<body>` by default, so a
host on `<html>` covers them too. Importing from
`@ghostvue/themes` already loads the base stylesheet, in development and in
production builds, so you do not need a separate
`@ghostvue/themes/default.css` import.

The exception is an app that loads its routes on demand. There the base
stylesheet arrives with the first route that uses a themed component, and routes
before it keep the browser's font and background. Add
`import '@ghostvue/themes/default.css'` above the flagship import in `main.ts` so
that every route has it.

```ts
// main.ts
import { createApp } from 'vue'
import '@ghostvue/themes/calm.css'
import App from './App.vue'

createApp(App).mount('#app')
```

```html
<!-- index.html -->
<html lang="en" class="ghost-theme" data-ghost-theme="calm"></html>
```

The host needs both:

- `class="ghost-theme"` paints the app canvas: the surface background, text
  color, and font from the active palette. Without it, components are themed
  but the page keeps the browser's default background, text color, and serif
  font.
- `data-ghost-theme="calm"` selects the palette tokens. Without it, a
  `ghost-theme` host uses the `default` palette.

Keep the host on `<html>` rather than on your app's mount element. A dialog,
drawer, menu, popover, or tooltip teleported to `<body>` sits outside
`#app`, so it would lose the palette there.

Flagships: `default`, `calm`, `vibrant`, `mono`. Light and dark follow
`prefers-color-scheme`. Set `data-ghost-mode="dark"` on any element to force it.

If the app uses Tailwind CSS v4, also add this to the `<head>` of `index.html`.
It lets utility classes restyle themed components and keeps Tailwind's reset
from stripping them. See [Tailwind CSS](/themes/default#tailwind-css) for how it
works.

```html
<style>
  @layer theme, base, ghostvue-theme, components, utilities;
</style>
```

## Your first themed component

Copy this SFC into `App.vue`. It imports `GhostField` and `GhostInput` from
`@ghostvue/themes` and needs no CSS of its own: with the setup above it renders
in the calm palette and follows light and dark. The preview here follows the
documentation theme picker instead.

<GhostExample id="field/themed" />

The label, description, and input are wired together for assistive technology:
`GhostFieldControl` passes the input its `id` and `aria-describedby` through the
slot props. Browse [components](/components/) for the rest of the themed
catalogue; each one imports from `@ghostvue/themes` the same way.

Importing from `@ghostvue/themes` loads the recipe for every themed component.
If your app renders only a few of them and CSS size matters, see
[opt-in theme CSS](/themes/default#opt-in-theme-css): one palette, a shared
base, and only the recipes you use, with components from
`@ghostvue/themes/components`.

## What a themed app imports from `@ghostvue/vue`

Almost nothing. `@ghostvue/themes` exports every component that has a theme, and
the parts you put around or inside one, such as `GhostTableRow` and
`GhostForm`. Those shared parts are the same objects in both packages, so
imports from either work together.

A themed app needs `@ghostvue/vue` for:

- **Recipe only** components: they are headless, and you add their stylesheet
  yourself. No `@ghostvue/themes` import loads it.
- **Headless only** components: they have nothing to style, or no theme yet.
- **Composables** for your own markup. Those that a themed component needs at
  the call site, such as `useGhostForm`, `useGhostToast` and
  `useGhostDataTable`, are in both packages.

The [table below](#where-to-import) lists every component. Types come from the
package of their component.

An `App.vue` that wraps the app in one tooltip provider and submits a
validated form needs one import:

```vue
<!-- App.vue -->
<script setup lang="ts">
import { reactive } from 'vue'
import { z } from 'zod'

import {
  GhostButton,
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostForm,
  GhostInput,
  GhostTooltip,
  GhostTooltipContent,
  GhostTooltipProvider,
  GhostTooltipTrigger,
  type GhostFormSubmitPayload,
} from '@ghostvue/themes'

// Any Standard Schema v1 validator works; Zod is one.
const schema = z.object({
  email: z.email('Enter an email address.'),
})
type Invite = z.input<typeof schema>

const values = reactive<Invite>({ email: '' })

function invite({
  output,
}: GhostFormSubmitPayload<z.output<typeof schema>, Invite>): void {
  console.log(`Inviting ${output.email}`)
}
</script>

<template>
  <GhostTooltipProvider :delay-duration="300">
    <GhostForm :schema="schema" :values="values" @submit="invite">
      <GhostField name="email" required>
        <GhostFieldLabel>Email</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInput v-bind="field" v-model="values.email" type="email" />
        </GhostFieldControl>
        <GhostFieldError />
      </GhostField>

      <GhostTooltip>
        <GhostTooltipTrigger :as="GhostButton" type="submit">
          Invite
        </GhostTooltipTrigger>
        <GhostTooltipContent>Sends an email invitation</GhostTooltipContent>
      </GhostTooltip>
    </GhostForm>
  </GhostTooltipProvider>
</template>
```

See [Form](/components/form), [Tooltip](/components/tooltip), and
[Table](/components/table) for the full patterns.

### Where to import each component {#where-to-import}

Import the parts of a component from the same package as the component.
**Wrapped** components have visual props or defaults of their own. **Shared**
ones are the headless component itself; the last column names the shared parts
of a wrapped component.

<!-- @generated registries:themes-coverage begin -->

| Component                                              | Category      | Import from        | Recipe, reason or shared parts                                                                                                                                                                                                                                         |
| ------------------------------------------------------ | ------------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Config provider](/components/config-provider)         | Headless only | `@ghostvue/vue`    | Renders nothing. It gives the components inside it one locale, direction, portal target, messages and link resolver.                                                                                                                                                   |
| [Portal](/components/portal)                           | Headless only | `@ghostvue/vue`    | A tool for building components: it teleports content and has nothing to style.                                                                                                                                                                                         |
| [Presence](/components/presence)                       | Headless only | `@ghostvue/vue`    | A tool for building components: it times mounting and unmounting and has nothing to style.                                                                                                                                                                             |
| [Visually hidden](/components/visually-hidden)         | Headless only | `@ghostvue/vue`    | Text for screen readers only, so there is nothing to style.                                                                                                                                                                                                            |
| [Bar chart](/components/bar-chart)                     | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/bar-chart.css`, see [theme recipe](/components/bar-chart#theme-recipe).                                                                                                                                                                  |
| [Board](/components/board)                             | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/board.css`, see [theme recipe](/components/board#theme-recipe).                                                                                                                                                                          |
| [Bullet chart](/components/bullet-chart)               | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/bullet-chart.css`, see [theme recipe](/components/bullet-chart#theme-recipe).                                                                                                                                                            |
| [Combo chart](/components/combo-chart)                 | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/combo-chart.css`, see [theme recipe](/components/combo-chart#theme-recipe).                                                                                                                                                              |
| [Data grid](/components/data-grid)                     | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/data-grid.css`, see [theme recipe](/components/data-grid#theme-recipe).                                                                                                                                                                  |
| [Gantt](/components/gantt)                             | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/gantt.css`, see [theme recipe](/components/gantt#theme-recipe).                                                                                                                                                                          |
| [Heatmap](/components/heatmap)                         | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/heatmap.css`, see [theme recipe](/components/heatmap#theme-recipe).                                                                                                                                                                      |
| [Line chart](/components/line-chart)                   | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/line-chart.css`, see [theme recipe](/components/line-chart#theme-recipe).                                                                                                                                                                |
| [Pie chart](/components/pie-chart)                     | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/pie-chart.css`, see [theme recipe](/components/pie-chart#theme-recipe).                                                                                                                                                                  |
| [Query builder](/components/query-builder)             | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/query-builder.css`, see [theme recipe](/components/query-builder#theme-recipe).                                                                                                                                                          |
| [Scatter chart](/components/scatter-chart)             | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/scatter-chart.css`, see [theme recipe](/components/scatter-chart#theme-recipe).                                                                                                                                                          |
| [Scheduler](/components/scheduler)                     | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/scheduler.css`, see [theme recipe](/components/scheduler#theme-recipe).                                                                                                                                                                  |
| [Sparkline](/components/sparkline)                     | Recipe only   | `@ghostvue/vue`    | Add `@ghostvue/themes/recipes/sparkline.css`, see [theme recipe](/components/sparkline#theme-recipe).                                                                                                                                                                  |
| [Form](/components/form)                               | Shared        | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tooltip provider](/components/tooltip-provider)       | Shared        | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Accordion](/components/accordion)                     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Alert dialog](/components/alert-dialog)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Avatar](/components/avatar)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Avatar group](/components/avatar-group)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Badge](/components/badge)                             | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Breadcrumb](/components/breadcrumb)                   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Button](/components/button)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Calendar](/components/calendar)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Card](/components/card)                               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Carousel](/components/carousel)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Chat message](/components/chat-message)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Checkbox](/components/checkbox)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Checkbox group](/components/checkbox-group)           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Citation](/components/citation)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Code block](/components/code-block)                   | Wrapped       | `@ghostvue/themes` | Shared: `GhostCodeLines`                                                                                                                                                                                                                                               |
| [Collapsible](/components/collapsible)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Color picker](/components/color-picker)               | Wrapped       | `@ghostvue/themes` | Shared: `GhostColorPicker`                                                                                                                                                                                                                                             |
| [Color swatch](/components/color-swatch)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Combobox](/components/combobox)                       | Wrapped       | `@ghostvue/themes` | Shared: `GhostComboboxOption`, `GhostComboboxGroup`, `GhostComboboxLabel`, `GhostComboboxEmpty`, `GhostComboboxVirtualOptions`                                                                                                                                         |
| [Command palette](/components/command-palette)         | Wrapped       | `@ghostvue/themes` | Shared: `GhostCommandPaletteTrigger`, `GhostCommandPaletteTitle`, `GhostCommandPaletteInput`, `GhostCommandPaletteList`, `GhostCommandPaletteItem`, `GhostCommandPaletteGroup`, `GhostCommandPaletteLabel`, `GhostCommandPaletteEmpty`, `GhostCommandPaletteSeparator` |
| [Context menu](/components/context-menu)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Copy button](/components/copy-button)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Data table](/components/data-table)                   | Wrapped       | `@ghostvue/themes` | Shared: `GhostDataTableViewport`                                                                                                                                                                                                                                       |
| [Date picker](/components/date-picker)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Date-time picker](/components/date-time-picker)       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Dialog](/components/dialog)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Diff](/components/diff)                               | Wrapped       | `@ghostvue/themes` | Shared: `GhostDiffWords`                                                                                                                                                                                                                                               |
| [Drawer](/components/drawer)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Dropdown menu](/components/dropdown-menu)             | Wrapped       | `@ghostvue/themes` | Shared: `GhostSubmenu`                                                                                                                                                                                                                                                 |
| [Editable](/components/editable)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Empty state](/components/empty-state)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Field](/components/field)                             | Wrapped       | `@ghostvue/themes` | Shared: `GhostFieldLabel`, `GhostFieldDescription`, `GhostFieldError`, `GhostFieldControl`                                                                                                                                                                             |
| [Fieldset](/components/fieldset)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [File upload](/components/file-upload)                 | Wrapped       | `@ghostvue/themes` | Shared: `GhostFileUploadItem`                                                                                                                                                                                                                                          |
| [Floating action bar](/components/floating-action-bar) | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Form error summary](/components/form-error-summary)   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Hover card](/components/hover-card)                   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Icon](/components/icon)                               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Inline alert](/components/inline-alert)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Input](/components/input)                             | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Input group](/components/input-group)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Interactive surface](/components/interactive-surface) | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Kbd](/components/kbd)                                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Link](/components/link)                               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Listbox](/components/listbox)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Mention](/components/mention)                         | Wrapped       | `@ghostvue/themes` | Shared: `GhostMention`, `GhostMentionOption`, `GhostMentionEmpty`                                                                                                                                                                                                      |
| [Menubar](/components/menubar)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Meter](/components/meter)                             | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Navigation menu](/components/navigation-menu)         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Navigation shell](/components/navigation-shell)       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Number input](/components/number-input)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Pagination](/components/pagination)                   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Password input](/components/password-input)           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [PIN input](/components/pin-input)                     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Popover](/components/popover)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Progress](/components/progress)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Prompt composer](/components/prompt-composer)         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Radio group](/components/radio-group)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Rating](/components/rating)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Reasoning](/components/reasoning)                     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Scroll area](/components/scroll-area)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Scroll spy](/components/scroll-spy)                   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Segmented control](/components/segmented-control)     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Select](/components/select)                           | Wrapped       | `@ghostvue/themes` | Shared: `GhostSelectValue`, `GhostSelectOption`, `GhostSelectGroup`, `GhostSelectLabel`                                                                                                                                                                                |
| [Separator](/components/separator)                     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Skeleton](/components/skeleton)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Slider](/components/slider)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Spinner](/components/spinner)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Splitter](/components/splitter)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Stepper](/components/stepper)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Switch](/components/switch)                           | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Table](/components/table)                             | Wrapped       | `@ghostvue/themes` | Shared: `GhostTableCaption`, `GhostTableHead`, `GhostTableBody`, `GhostTableFoot`, `GhostTableRow`, `GhostTableHeaderCell`, `GhostTableCell`                                                                                                                           |
| [Tabs](/components/tabs)                               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tag](/components/tag)                                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tags input](/components/tags-input)                   | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Textarea](/components/textarea)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Time picker](/components/time-picker)                 | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Toast](/components/toast)                             | Wrapped       | `@ghostvue/themes` | Shared: `GhostToastProvider`, `GhostToastTitle`, `GhostToastDescription`, `GhostToastAction`, `GhostToastClose`                                                                                                                                                        |
| [Toggle group](/components/toggle-group)               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tool call](/components/tool-call)                     | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Toolbar](/components/toolbar)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tooltip](/components/tooltip)                         | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tour](/components/tour)                               | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Transfer](/components/transfer)                       | Wrapped       | `@ghostvue/themes` |                                                                                                                                                                                                                                                                        |
| [Tree](/components/tree)                               | Wrapped       | `@ghostvue/themes` | Shared: `GhostTreeVirtualItems`                                                                                                                                                                                                                                        |
| [Tree select](/components/tree-select)                 | Wrapped       | `@ghostvue/themes` | Shared: `GhostTreeSelect`, `GhostTreeSelectValue`                                                                                                                                                                                                                      |

<!-- @generated registries:themes-coverage end -->

## Choose headless or themed

| You want                        | Import from        | You get                                                                               |
| ------------------------------- | ------------------ | ------------------------------------------------------------------------------------- |
| Your own design system          | `@ghostvue/vue`    | Unstyled, accessible components and `useGhost*` composables. No CSS.                  |
| A polished default you can tune | `@ghostvue/themes` | The same components with `variant`, `tone`, and `size` props and token-driven styles. |

Both are ordinary Vue components with the same behavior and names, so you can
start themed and replace pieces with headless ones later.

## Bring your own styles

This path is for teams with their own design system or CSS. Every themed
component has a headless counterpart in `@ghostvue/vue` with the same name,
props, and accessibility behavior, and no CSS.

### Your first headless component

Import primitives from `@ghostvue/vue` when you want full control over CSS.
Components wire ARIA attributes, IDs, and keyboard behavior while exposing
`ghost-*` classes and `data-part` / `data-state` hooks for your own styles. This
sample renders with browser defaults until you style it:

<GhostExample id="field/basic" />

If you use only the headless layer, you can leave out `@ghostvue/themes` and
skip [Add a theme](#add-a-theme).

Some roots, such as `GhostDialog`, `GhostSelect` and `GhostTabs`, render no
element of their own, so `class` and other attributes on them are dropped. The
[wrapper roots table](/themes/default#scoped-styles-and-wrapper-roots) lists
every one of them and names the element that takes `class` for each component.

## SSR

Components render deterministic markup and IDs on the server and do not read
browser globals during setup. Mode follows `prefers-color-scheme` in CSS, so
there is no flash of the wrong palette.

### With Vite {#vite-ssr}

`@ghostvue/themes` imports its stylesheet, and Node cannot load CSS. Let Vite
bundle the package for the server, or every render fails with
`Unknown file extension ".css"`:

```ts
// vite.config.ts
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  ssr: { noExternal: ['@ghostvue/themes'] },
})
```

You do not need this with [Nuxt](/auto-imports), with
[`GhostVueThemesResolver()`](/auto-imports#themed-resolver), or when you import
from [`@ghostvue/themes/components`](/themes/default#opt-in-theme-css).

### Content Security Policy {#csp}

An app that renders only in the browser works with `style-src 'self'` and
`script-src 'self'`. Vue sets styles through the DOM, which the policy allows.

Server-rendered HTML has `style` attributes, and `style-src 'self'` blocks them.
Text that is meant only for screen readers then shows on the page, and Vue does
not repair it when it hydrates. Allow style attributes, and nothing else inline:

```
Content-Security-Policy: script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data:
```

- `img-src data:` is for the noise texture of the palettes.
- Previews that you make with `URL.createObjectURL`, as in the
  [file upload preview example](/components/file-upload#previews), also need
  `img-src blob:`. You only need it for such previews.
- The [script that restores a theme](/themes/switching#first-paint) needs a nonce
  or hash. So do inline styles of your own, such as the
  [Tailwind layer line](/themes/default#tailwind-css).

## Tooling: Nuxt, auto-imports, and ESLint

### Auto-imports and Nuxt

Named imports stay the primary API, and the steps above work unchanged in
any supported Vue app. For Nuxt apps, `@ghostvue/nuxt` auto-imports headless
`Ghost*` components and `useGhost*` composables from `@ghostvue/vue` and adds
no CSS by default. To get the themed result from this guide through
auto-imports, set `components: 'themed'`, `css: 'auto'` and
`theme: { palette: 'calm' }` under the module's `ghostvue` key. The module then
loads the CSS of the components you use and makes `<html>` the theme host.
Other Vite apps can use `GhostVueThemesResolver()` from
`@ghostvue/themes/resolver` with `unplugin-vue-components`. It also loads the CSS
of the components you use, and only that. See
[Nuxt and auto-imports](/auto-imports#themed-resolver).

### ESLint template validation

`@ghostvue/eslint-plugin` validates `<Ghost*>` props, slots, and `v-model`
bindings in `.vue` templates against the library's published component
contracts:

```bash
pnpm add -D @ghostvue/eslint-plugin eslint eslint-plugin-vue
```

```js
// eslint.config.js
import ghostvue from '@ghostvue/eslint-plugin'
import vue from 'eslint-plugin-vue'

export default [
  ...vue.configs['flat/recommended'],
  ghostvue.configs.recommended,
]
```

See [ESLint plugin](/tooling/eslint-plugin) for rule details and configuration
options.

### Strict template type checking

GhostVue's published types support `vueCompilerOptions.strictTemplates` in
vue-tsc. Vue has no types for `data-*` attributes, so the theme utility
attributes are typed by GhostVue itself, and those types apply only when they
are part of your program:

- The theme's own attributes, from `data-ghost-mode` to `data-elevation` and
  `data-motion`, load with `@ghostvue/themes`, so any
  file that imports from it brings them in. An app that imports components
  only from `@ghostvue/themes/components` or `@ghostvue/vue` needs the first
  reference below.
- `data-layout`, `data-layout-gap`, `data-layout-fit`, `data-layout-corner`,
  `--ghost-layout-min` and `--ghost-layout-corner-inset` from the
  [layout utilities](/themes/layout#typing) are opt-in and need the second
  reference.

Add the lines once to a declaration file that your `tsconfig.json` includes,
such as `env.d.ts`:

```ts
// env.d.ts
/// <reference types="@ghostvue/themes" />
/// <reference types="@ghostvue/themes/layout" />
```

See [data and utility attributes](/standards/typescript#data-and-utility-attributes)
for other `data-*` attributes.

## Try it from a checkout

Contributors can run the local playground and docs with Node.js 22.12+ and pnpm 11+.

```bash
git clone https://github.com/zprue743/ghostvue.git
cd ghostvue
pnpm install
pnpm dev        # playground with every component and theme
pnpm docs:dev   # this site, with live examples
```

## Next steps

- [Browse components](/components/)
- [Default theme](/themes/default) and
  [flagships & `defineTheme`](/themes/define-theme)
- [Nuxt and auto-imports](/auto-imports) and
  [ESLint plugin](/tooling/eslint-plugin)
- [Using GhostVue with AI agents](/tooling/ai-agents)
- [API reference](/reference/)
- [Why GhostVue](/philosophy)
