# GhostAccordion

`GhostAccordion` coordinates multiple in-flow disclosure panels following the
[WAI-ARIA APG Accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/).
Each panel reuses `GhostCollapsible` for open state and semantics. Import it
from `@ghostvue/themes` for default styling, as every example on the ordinary
path below does. For unstyled use from `@ghostvue/vue`, see
[Advanced: headless composition](#advanced-headless-composition).

## Release policy

<GhostExample id="accordion/deployment-faq" />

Multiple-expansion mode coordinates a controlled `string[]` of open section
values alongside external expand/collapse actions. The header adapts to the
preview width with a container query.

## One answer at a time {#single-expansion}

<GhostExample id="accordion/billing-faq" />

`type="single"` with `collapsible` keeps at most one answer open and lets the
reader close the open one again. Focus a question and press `ArrowDown`,
`ArrowUp`, `Home`, or `End` to move between headers, then `Enter` or `Space`
to expand it. Opening a second question closes the first, and each trigger's
`aria-expanded` follows. Every header stays in the tab sequence; the arrow
keys only move focus.

The plus/minus is consumer markup inside the trigger. It is decorative and
carries `aria-hidden="true"` because the trigger already exposes its state
through `aria-expanded`. Its CSS reads that attribute, so the visible
indicator and the announced state cannot drift apart.

### Replace or remove the chevron {#disclosure-mark}

A themed `GhostAccordionTrigger` shows a chevron at the inline end of the row.
It points down while the panel is closed and turns to point up when it opens,
following the trigger's `data-state`. The theme paints it on the trigger's
`::after` in `currentColor` at `--ghost-action-icon-size`, so it follows the
trigger's text, disabled, and forced-colors styling. It has no text, so it
never joins the heading button's accessible name. The turn is animated only
when the reader has not asked for reduced motion.

The billing questions above replace it. Their plus/minus `<svg>` carries
`data-part="expand-indicator"` as a direct child of the trigger, which turns
the default chevron off for that trigger:

```vue
<GhostAccordionTrigger>
  <span>{{ item.question }}</span>
  <svg data-part="expand-indicator" aria-hidden="true" focusable="false">
    <!-- your artwork -->
  </svg>
</GhostAccordionTrigger>
```

Without `data-part="expand-indicator"` the trigger would show both marks. A
leading `data-part="icon"` in the label does not turn the chevron off. To
remove the chevron everywhere without replacing it, set `content: none` on the
trigger's `::after`. The theme's rules sit in a cascade layer, so no
`!important` is needed:

```css
.ghost-accordion-header > .ghost-collapsible-trigger::after {
  content: none;
}
```

Headless accordions from `@ghostvue/vue` never show the chevron, even when
`default.css` is loaded.

## Multiple expansion

<GhostExample id="accordion/themed" />

`type="multiple"` tracks a `string[]` of open item values. Themed examples load
`default.css` and reuse collapsible trigger and panel surfaces. The themed root
and items add `data-themed`, so loading the stylesheet does not restyle headless
accordions on the same page.

## Accessibility

- Disclosure triggers sit in programmatic headings with `aria-expanded` and
  `aria-controls`.
- Arrow keys, Home, and End optionally move focus among direct triggers (no roving
  `tabindex`).
- Non-collapsible single mode sets `aria-disabled="true"` on the open trigger.
- When an item closes while focus is inside its panel, focus moves to that item's
  trigger, also when your app opened another item from code.
- The themed chevron is decorative. `aria-expanded` carries the state; the
  chevron only mirrors it.
- Root and item `disabled` prevent toggling.

## Advanced: headless composition {#advanced-headless-composition}

Use this section when your team brings its own design system. Import the same
parts from `@ghostvue/vue`; they keep the behavior and ARIA wiring and render
no visual treatment.

### Basic use

<GhostExample id="accordion/basic" />

The unstyled accordion has the same single-expansion contract as the billing
questions above. You own the trigger, panel, focus ring, and any indicator
styling. The example's short style block is a starting point to copy: it marks
the open item through the trigger's `[data-state="open"]` hook and dims
disabled triggers.

### Your own markup with `useGhostAccordion` {#use-ghost-accordion}

`useGhostAccordion` from `@ghostvue/vue` holds which sections are open, by the
rules of `type` and `collapsible`. You render the headings, buttons and panels
and set their ARIA attributes:

```vue
<script setup lang="ts">
import { useGhostAccordion, useGhostId } from '@ghostvue/vue'

const sections = [
  { value: 'shipping', title: 'Shipping', text: 'Orders ship in two days.' },
  { value: 'returns', title: 'Returns', text: 'Return items for 30 days.' },
]

const id = useGhostId('faq')
const { isItemOpen, setItemOpen } = useGhostAccordion({
  type: 'single',
  collapsible: true,
  defaultValue: 'shipping',
})
</script>

<template>
  <section v-for="section in sections" :key="section.value">
    <h3>
      <button
        type="button"
        :aria-expanded="isItemOpen(section.value)"
        :aria-controls="`${id}-${section.value}`"
        @click="setItemOpen(section.value, !isItemOpen(section.value))"
      >
        {{ section.title }}
      </button>
    </h3>
    <p v-show="isItemOpen(section.value)" :id="`${id}-${section.value}`">
      {{ section.text }}
    </p>
  </section>
</template>
```

With `type: 'multiple'`, the value is an array. To control it, pass `modelValue`
and `onValueChange`.

### Styling hooks

<!-- @generated docs-api:styling/ghost-accordion begin -->

<!-- Source: styling in packages/vue/manifests/ghost-accordion.manifest.json, packages/vue/manifests/ghost-accordion-content.manifest.json, packages/vue/manifests/ghost-accordion-item.manifest.json, packages/vue/manifests/ghost-accordion-trigger.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component               | Hook                    | Description                                                                                                                    |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `GhostAccordion`        | `data-part="root"`      | Accordion host and roving-focus container.                                                                                     |
| `GhostAccordionContent` | `data-part="content"`   | The item panel.                                                                                                                |
| `GhostAccordionContent` | `data-state="open"`     | Panel is expanded.                                                                                                             |
| `GhostAccordionContent` | `data-state="closed"`   | Panel is collapsed.                                                                                                            |
| `GhostAccordionContent` | `data-animation`: `off` | On content when disableAnimation is true, so theme height transitions are skipped. Absent otherwise.                           |
| `GhostAccordionItem`    | `data-part="item"`      | Wrapper element around one trigger and content pair.                                                                           |
| `GhostAccordionTrigger` | `data-part="header"`    | Heading element that wraps the trigger; its level follows headingLevel (h3 by default).                                        |
| `GhostAccordionTrigger` | `data-part="trigger"`   | The disclosure button inside the header. Carries aria-expanded, and aria-disabled while it cannot collapse the only open item. |
| `GhostAccordionTrigger` | `data-state="open"`     | On the trigger while its item is expanded.                                                                                     |
| `GhostAccordionTrigger` | `data-state="closed"`   | On the trigger while its item is collapsed.                                                                                    |

The components on this page also set `[aria-expanded]`; you can select on them too.

<!-- @generated docs-api:styling/ghost-accordion end -->

## API

See the [generated component references](/reference/) for props, emits, slots,
exposed members, styling hooks, and executable examples.

<!-- @generated docs-api:vue/ghost-accordion begin -->

<!-- Source: packages/vue/manifests/ghost-accordion.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                                                      | Default    | Description                                                |
| -------------- | --------------------------------------------------------- | ---------- | ---------------------------------------------------------- |
| `collapsible`  | `boolean`                                                 | `false`    | When `type` is `single`, allow closing the active panel.   |
| `defaultValue` | `GhostAccordionValue`                                     | —          | Initial expansion when `modelValue` is omitted.            |
| `disabled`     | `boolean`                                                 | `false`    | Disables toggling on every item when `true`.               |
| `headingLevel` | `GhostAccordionHeadingLevel` `1 \| 2 \| 3 \| 4 \| 5 \| 6` | `3`        | Heading level wrapping each accordion trigger (`h1`–`h6`). |
| `modelValue`   | `GhostAccordionValue`                                     | —          | Controlled expansion value. Omit for uncontrolled mode.    |
| `type`         | `GhostAccordionType` `'multiple' \| 'single'`             | `"single"` | Single or multiple expanded panels.                        |

| Slot      | Slot props | Description      |
| --------- | ---------- | ---------------- |
| `default` | —          | Accordion items. |

<!-- @generated docs-api:vue/ghost-accordion end -->

<!-- @generated docs-api:themes/ghost-accordion begin -->

<!-- Source: packages/themes/manifests/ghost-accordion.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostAccordion` API, which it forwards.

<!-- @generated docs-api:themes/ghost-accordion end -->

### `GhostAccordion` (root)

Emits `update:modelValue` with `string | undefined` for `type="single"` and
`string[]` for `type="multiple"`, so `v-model` binds to a ref of that type. The
type is exported as `GhostAccordionModelValue<Type>`. Type a template ref with
`GhostAccordionExposed`. Delegates optional arrow-key navigation among direct
item triggers.

### `GhostAccordionItem`

Wraps `GhostCollapsible` with controlled `:open` from the root `modelValue`.

### `GhostAccordionTrigger`

Renders a heading (`h1`–`h6` via root `headingLevel`) around
`GhostCollapsibleTrigger`.

`class` and other attributes go to the trigger button, not the heading. Style
the heading through `[data-part="header"]` or `.ghost-accordion-header`. The
button also carries your `<style scoped>` attribute, so a scoped rule on the
trigger's `class` matches the button, from `@ghostvue/vue` and
`@ghostvue/themes` alike.

### `GhostAccordionContent`

Proxies `GhostCollapsibleContent` with the same `hidden` and `aria-labelledby`
behavior. Set `lazy` to create the panel's content when it is first opened and
keep it after that. Leave it off for text that search engines should read, such
as an FAQ: closed content is then missing from the server's HTML.

## Specification

See [GhostAccordion specification](/specs/accordion).
