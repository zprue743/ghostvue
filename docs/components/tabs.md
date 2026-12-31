# GhostTabs

`GhostTabs` implements the WAI-ARIA APG tabs pattern with list, trigger, and
content parts. Import the compound pieces from `@ghostvue/vue` for headless use,
or from `@ghostvue/themes` for the default tab strip and panels.

<GhostExample id="tabs/workspace" />

The workspace page switches between **Overview**, **Members**, and
**Activity** panels. **Billing** is a disabled tab: it stays visible but arrow
keys skip it and clicks do nothing. Because `GhostTabs` renders no element, the
example wraps the list and the panels in one grid so the strip always sits
above the panel; the themed panel's top margin is the gap between them. A line
runs under the strip, and the selected tab has a thicker mark on it. An
unselected tab tints on hover and focus draws a ring inside the tab, so nothing
moves the strip.

::: tip GhostTabs takes no class
`GhostTabs` renders no element, so `class`, `style` and other attributes on it
have nowhere to go and are dropped. Put them on `GhostTabsList`, or wrap
`GhostTabs` in your own element for grid placement or other layout. In
development, passing them logs [GHOST122](../warnings.md#ghost122).
:::

The **Tab layout** switch exercises long labels and right-to-left layout with
deterministic local copy. **Long** swaps in labels such as **Members and
permissions**. In a narrow preview the strip stays on [one row](#one-row) and
scrolls. **RTL** sets `dir="rtl"` on the example root;
the tab list follows its computed direction, so `ArrowLeft` moves to the next tab and
`ArrowRight` to the previous one. The English sentences sit in `<bdi>` so their
punctuation and leading numbers stay in place inside the mirrored layout. Class names passed to
`GhostTabsList`, `GhostTabsTrigger`, and `GhostTabsContent` are merged with the
part classes, so example-owned layout classes sit beside the themed styles.

### Keyboard

| Key                        | Behavior                                                          |
| -------------------------- | ----------------------------------------------------------------- |
| `Tab`                      | Moves into the strip on the selected tab, then into the panel.    |
| `ArrowRight` / `ArrowLeft` | Next / previous enabled tab, wrapping at the ends (mirrored RTL). |
| `ArrowDown` / `ArrowUp`    | Next / previous enabled tab in a vertical list.                   |
| `Home` / `End`             | First / last enabled tab.                                         |
| `Enter` / `Space`          | Selects the focused tab in manual activation mode.                |

In the default automatic mode, moving focus to a tab also selects it. Arrow,
`Home`, and `End` combined with Alt, Ctrl, or Meta are left to the platform.

## Manual activation

<GhostExample id="tabs/review-sections" />

In this release review, `ArrowDown` moves focus to **Release checks** while
**Overview** stays selected. Press `Enter` or `Space` to show the checks panel.
Use `activation-mode="manual"` when switching panels can start work, such as
loading records, and the user should be able to inspect tab labels first.

## Vertical orientation

`orientation="vertical"` sets `aria-orientation="vertical"` and maps
`ArrowUp` and `ArrowDown` to the previous and next tab. The release review
example places the list beside the panel where both columns fit and stacks
them at narrower widths. The labels of a themed vertical list start at one edge,
and its line is on the side of the panel.

## When the tabs don't fit {#one-row}

A themed horizontal list stays on one row. If it is wider than its container, it
scrolls sideways and the page does not. The selected tab is in view at the start
and after every change, also one made in code, and the arrow keys bring the tab
that they reach into view. Browsers with scroll-driven animations fade the strip
out where more tabs follow, unless the user prefers reduced motion.

- In a flex or grid parent, give the element around the list
  `min-inline-size: 0`. Otherwise the parent grows with the tabs and there is
  nothing to scroll.
- A tab that is wider than the strip breaks its label. To let the tabs wrap onto
  more rows, set `flex-wrap: wrap` on
  `GhostTabsList`. The arrow keys follow the order in the document.
- The headless list from `@ghostvue/vue` does not scroll to the selected tab,
  even with the styles of the theme. Give it `tabindex="-1"` there, as the themed
  list has: Firefox makes a box that scrolls a stop for `Tab`.

## Inside a card or code block {#plain-variant}

<GhostExample id="tabs/install-commands" />

The install card already draws a border and padding, so each panel sets
`variant="plain"` on `GhostTabsContent`. A plain panel has no border, corner
radius, background, or inset padding of its own; the small gap between the tab
strip and the panel stays. The panel is still a tab stop and draws the same
focus ring as the tabs. Keep the default `variant="framed"` when the tabs sit
on the page by themselves.

For tabs around code, one per file, see
[Switch between files](./code-block.md#files) on the code block page.

## Create panels when they are opened {#lazy}

Every panel is created at the start and hidden while its tab is not selected. Set
`lazy` on a panel with something heavy in it, such as a chart. Its content is
then created when its tab is first selected, and kept after that, so a draft or a
scroll position survives the next switch.

```vue
<GhostTabsContent value="usage" lazy>
  <UsageChart />
</GhostTabsContent>
```

- The panel element is always there. A page from the server has the content of
  the selected panel only.
- In automatic mode, arrow keys select every tab they pass and create its panel.
  Use [`activation-mode="manual"`](#manual-activation) for panels that are slow to
  create or that load data. Loading, and showing that it is loading, stays with
  your component.
- A field in a panel that was never opened does not exist: a form does not send
  it and can't move focus to its error. Leave `lazy` off for a form split over
  tabs.
- To destroy the content on every switch, use `v-if` with the root's slot prop
  instead:

```vue
<GhostTabs v-slot="{ modelValue }" default-value="preview">
  <!-- list -->
  <GhostTabsContent value="live">
    <LiveFeed v-if="modelValue === 'live'" />
  </GhostTabsContent>
</GhostTabs>
```

When a button inside a panel switches to another tab, the panel hides with the
focus in it and the browser drops the focus. Move it yourself after the switch,
to the new tab, a heading or the first field.

## Tabs that open and close {#open-and-close}

<GhostExample id="tabs/open-files" />

The tabs are a `v-for` over ids that never change, so a closed tab takes nothing
of its neighbours with it. Copy these parts together:

- `Delete` closes the focused tab, and `aria-keyshortcuts` announces it.
- The × is for the pointer only and hidden from screen readers. The button in the
  panel does the same for touch with a screen reader.
- Closing the selected tab selects the one that takes its place, or the last one.
  Without any, the model is `''` and focus goes to **New tab**.
- Focus moves only if closing would lose it.
- The strip stays on [one row](#one-row) and scrolls to a tab that opens.

## Tabs in the address {#address}

<GhostExample id="tabs/address" />

Bind the tabs to a query parameter and a link opens the right one. The example
has a small address and history of its own. With Vue Router it is a computed
model:

```ts
const route = useRoute()
const router = useRouter()

/** The value, if it names a tab that can be opened. */
const known = (value: unknown) =>
  tabs.find((tab) => tab.value === value && !tab.disabled)?.value

const tab = computed({
  get: (): string => known(route.query.tab) ?? 'overview',
  set: (value: string) =>
    router.push({ query: { ...route.query, tab: value } }),
})
```

```vue
<GhostTabs v-model="tab" activation-mode="manual"></GhostTabs>
```

An old link to a tab that is gone or disabled opens the default one. Manual
activation with `push` adds one history entry for each tab that is opened, and
none for tabs passed with the arrow keys. In automatic mode use `replace`.
Selecting the current tab again adds nothing.

## Themed use

<GhostExample id="tabs/themed" />

Themed list, trigger, and content parts set `data-themed` so the line, the mark
of the selected tab and focus rings apply under `.ghost-theme` or
`.ghost-themed-scope`. Every tab has the same medium weight, so a selection never
changes a width. Unselected tabs tint on hover, disabled tabs use the disabled opacity with a
`not-allowed` cursor, and the focusable active panel draws the same focus ring
as the tabs. In forced-colors mode the selected tab is painted with
`Highlight` and `HighlightText`.

## Size {#size}

<GhostExample id="tabs/size" />

Set `size` to `sm`, `md` (the default) or `lg` on the themed `GhostTabsList` to
match a `GhostButton` or `GhostInput` of the same size. Every trigger in the
list takes its height, label size and padding from `control.size.<size>`.
Panels keep their padding at every size. `GhostTabs` renders no element, so
the size lives on the list. On touch screens every size keeps a 44px trigger.

## Advanced: headless composition

### Basic use

<GhostExample id="tabs/basic" />

The parts from `@ghostvue/vue` manage selection, focus, and the relationships
between tabs and panels. The basic example's few lines of CSS mark the selected
tab with `[data-state="active"]` and dim disabled tabs, a starting point to copy
before your own design work. Supply your own styles for the
[manual](#manual-activation) and [vertical](#vertical-orientation) patterns.

<GhostExample id="tabs/manual" />

<GhostExample id="tabs/vertical" />

### Your own markup with `useGhostTabs` {#use-ghost-tabs}

`useGhostTabs` from `@ghostvue/vue` holds the selected tab. Register each tab and
panel with its id, so that `tabStopValue` knows which tab `Tab` goes to and the
first tab that is not disabled is selected when you give no value.
`useRovingFocus` adds the arrow keys:

```vue
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useGhostId, useGhostTabs, useRovingFocus } from '@ghostvue/vue'

const tabs = [
  { value: 'profile', label: 'Profile', text: 'Your name and photo' },
  { value: 'billing', label: 'Billing', text: 'Your plan and invoices' },
]

const id = useGhostId('settings')
const list = useTemplateRef<HTMLElement>('list')
const {
  select,
  isSelected,
  tabStopValue,
  registerTrigger,
  registerPanel,
  getTriggerId,
  getPanelId,
} = useGhostTabs()

for (const { value } of tabs) {
  registerTrigger(value, `${id.value}-tab-${value}`, false)
  registerPanel(value, `${id.value}-panel-${value}`)
}

useRovingFocus(list)
</script>

<template>
  <div ref="list" role="tablist" aria-label="Settings">
    <button
      v-for="tab in tabs"
      :id="getTriggerId(tab.value)"
      :key="tab.value"
      type="button"
      role="tab"
      :aria-selected="isSelected(tab.value)"
      :aria-controls="getPanelId(tab.value)"
      :tabindex="tabStopValue === tab.value ? 0 : -1"
      @click="select(tab.value)"
      @focus="select(tab.value)"
    >
      {{ tab.label }}
    </button>
  </div>
  <div
    v-for="tab in tabs"
    :id="getPanelId(tab.value)"
    :key="tab.value"
    role="tabpanel"
    tabindex="0"
    :aria-labelledby="getTriggerId(tab.value)"
    :hidden="!isSelected(tab.value)"
  >
    {{ tab.text }}
  </div>
</template>
```

- When a tab can come and go, call `unregisterTrigger` and `unregisterPanel` as it
  leaves. When a tab can be disabled, call `setTriggerDisabled`.
- `activationMode`, `orientation` and `dir` come back as you passed them, for your
  listeners and for `useRovingFocus`. For `activationMode: 'manual'`, leave out the
  `focus` listener.

### Styling hooks

<!-- @generated docs-api:styling/ghost-tabs begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tabs.manifest.json, packages/vue/manifests/ghost-tabs-content.manifest.json, packages/vue/manifests/ghost-tabs-list.manifest.json, packages/vue/manifests/ghost-tabs-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component          | Hook                    | Description                                              |
| ------------------ | ----------------------- | -------------------------------------------------------- |
| `GhostTabsContent` | `data-part="content"`   | Tab panel element with role=tabpanel.                    |
| `GhostTabsContent` | `data-state="active"`   | Applied on data-state while the panel's tab is selected. |
| `GhostTabsContent` | `data-state="inactive"` | Applied on data-state while another tab is selected.     |
| `GhostTabsList`    | `data-part="list"`      | Tab list element with role=tablist and aria-orientation. |
| `GhostTabsTrigger` | `data-part="trigger"`   | Tab element with role=tab.                               |
| `GhostTabsTrigger` | `data-state="active"`   | Applied on data-state while this tab is selected.        |
| `GhostTabsTrigger` | `data-state="inactive"` | Applied on data-state while another tab is selected.     |

The components on this page also set `[aria-orientation]`, `[aria-selected]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-tabs end -->

## API

See the [specification](/specs/tabs) for the full contract. Generated manifest
data is available under `packages/vue/manifests/ghost-tabs*.manifest.json`.

<!-- @generated docs-api:vue/ghost-tabs begin -->

<!-- Source: packages/vue/manifests/ghost-tabs.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop             | Type                         | Default        | Description                                                                                                           |
| ---------------- | ---------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `activationMode` | `'automatic' \| 'manual'`    | `"automatic"`  | Focus-driven (`automatic`) vs explicit activation (`manual`) tab selection.                                           |
| `defaultValue`   | `string`                     | —              | Initial selected value when `modelValue` is omitted.                                                                  |
| `dir`            | `'ltr' \| 'rtl'`             | —              | Explicit text direction for the tab list's arrow keys. When omitted, they follow the list's computed CSS `direction`. |
| `modelValue`     | `string`                     | —              | Controlled selected tab value. Omit for uncontrolled mode.                                                            |
| `orientation`    | `'horizontal' \| 'vertical'` | `"horizontal"` | Tab list orientation for arrow-key roving and `aria-orientation`.                                                     |

| Slot      | Slot props                        | Description                                                                                                             |
| --------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `default` | `modelValue: string \| undefined` | Tab list and panels. GhostTabs renders no element of its own, so wrap the parts in your own layout element when needed. |

<!-- @generated docs-api:vue/ghost-tabs end -->

<!-- @generated docs-api:themes/ghost-tabs begin -->

<!-- Source: packages/themes/manifests/ghost-tabs.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTabs` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tabs end -->

| Part               | Role       | Key attributes                                             |
| ------------------ | ---------- | ---------------------------------------------------------- |
| `GhostTabs`        | —          | `v-model`, `activationMode`, `orientation`, `dir`          |
| `GhostTabsList`    | `tablist`  | `aria-orientation`                                         |
| `GhostTabsTrigger` | `tab`      | `value`, `aria-selected`, `aria-controls`                  |
| `GhostTabsContent` | `tabpanel` | `value`, `lazy`, `aria-labelledby`, `hidden` when inactive |

### `GhostTabsList`

The themed list adds `size`. `sm` and `lg` render `data-size` on the list;
the default `md` renders none.

<!-- @generated docs-api:themes/ghost-tabs-list begin -->

<!-- Source: packages/themes/manifests/ghost-tabs-list.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTabsList` API, which it forwards:

| Prop   | Type                   | Default | Description                                                                                                                                                                                                                                                 |
| ------ | ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `size` | `'sm' \| 'md' \| 'lg'` | `"md"`  | Height, label size, and padding of every trigger in the list from `control.size.<size>`, matching a GhostButton or GhostInput of the same size. Panels keep their padding at every size. The default omits data-size so CSS can treat a missing hook as md. |

<!-- @generated docs-api:themes/ghost-tabs-list end -->

### `GhostTabsContent`

The themed panel adds `variant`. `plain` renders `data-variant="plain"`;
the default `framed` renders no `data-variant`.

<!-- @generated docs-api:themes/ghost-tabs-content begin -->

<!-- Source: packages/themes/manifests/ghost-tabs-content.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds these to the headless `GhostTabsContent` API, which it forwards:

| Prop      | Type                  | Default    | Description                                                                                                                                                                                                                                                     |
| --------- | --------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant` | `'framed' \| 'plain'` | `"framed"` | Panel frame. `framed` draws the elevated background, border, radius, and inset padding. `plain` draws none of them, for a panel inside a surface that already frames it. The panel stays a tab stop with the same focus ring. The default omits `data-variant`. |

<!-- @generated docs-api:themes/ghost-tabs-content end -->

## Accessibility

Follow the [tabs specification](/specs/tabs#accessibility-contract) for the
keyboard map and assistive-technology relationships. Disabled triggers are
skipped during roving navigation.
