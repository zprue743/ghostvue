# GhostTour

`GhostTour` introduces an interface in a few steps. Each step is a small dialog
next to the part of the page it describes, which is highlighted. Import it from
`@ghostvue/themes` for the default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostTour
  v-model:open="open"
  :steps="[
    {
      value: 'welcome',
      title: 'Welcome',
      description: 'A one minute look around.',
    },
    {
      value: 'search',
      title: 'Search',
      description: 'The search field at the top finds projects and people.',
      target: '#search',
    },
  ]"
  @finish="markSeen"
  @dismiss="markSeen"
/>
```

For steps in a task, such as a checkout, use [`GhostStepper`](./stepper.md). To
explain one element at any time, use a [popover](./popover.md) next to it.

## Offer a tour once {#basic-use}

<GhostExample id="tour/first-visit" />

Each step has a `value`, a `title`, a `description` and, unless it belongs in the
middle of the screen, a `target`. Open the tour with `v-model:open`.

The tour does not remember who has seen it, because your app knows its users.
Store the result when it emits one of these:

- `finish`: the user pressed Done.
- `dismiss`: the user pressed Skip or `Escape`. Its payload has the `value` of the
  step they were on.

Closing the tour from your app emits neither. To greet new users, set `open` once
you know that nothing is stored:

```ts
onMounted(async () => {
  open.value = !(await api.hasSeen('welcome-tour'))
})
```

Without `v-model`, the tour starts at the first step, or at `defaultValue`, each
time it opens. With `v-model`, it opens at the step your app holds. Set that back
to the first step to offer the tour again, as the example does.

Keep an opener for people who skipped the tour, for example in the help menu.

## Targets {#targets}

`target` is a selector or a function that returns an element. When a step is shown,
its target is scrolled into view and the dialog goes next to it, on the side given
by `placement` when there is room. Of several matches, the first with a size is
used.

**A target that is missing does not stop the tour.** The step is shown in the middle
of the screen, and moves to the target when it appears. When a target goes away, its
step goes back to the middle. Write descriptions that make sense without the
highlight.

A target may be in a dialog, drawer or popover that is open **before** the tour
starts. One that opens during the tour would be above it and take its focus.

## Across pages {#pages}

<GhostExample id="tour/two-pages" />

Mount the tour above your pages, for example next to `<RouterView>`. Go to the page
of a step when `update:modelValue` says that it is the current one. The tour waits
for the new page and its content, so there is nothing to time:

```vue
<script setup lang="ts">
watch(step, (value) => {
  const page = pages[value]
  if (open.value && page) void router.push(page)
})
</script>

<template>
  <RouterView />
  <GhostTour v-model="step" v-model:open="open" :steps="steps" />
</template>
```

In the same way you can change a tab or open a collapsible that holds the next
target.

## Length and wording {#wording}

- Three to five steps. People skip a longer tour, and nobody remembers ten things
  about a page they have not used.
- Show what a new user needs first, not what is new to you. Explain the rest where it
  is used.
- Name the thing and its place: "The search field at the top", not "This" or "Click
  here". Someone who cannot see the highlight then knows what it is about.
- One or two sentences for each step. The user cannot try anything during the tour,
  so do not give instructions to follow.
- Do not open a tour over something the user has started.

The default slot puts content such as a picture between the description and the
buttons. Its slot props are `step`, with your extra fields, and `index`.

## Look and text {#themed-use}

`messages` replaces the built-in English texts: `next`, `back`, `finish`, `skip` and
`position`, a function that gets the number of the step and the number of steps.

<!-- @generated docs-api:themes/ghost-tour begin -->

<!-- Source: packages/themes/manifests/ghost-tour.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostTour` API, which it forwards.

<!-- @generated docs-api:themes/ghost-tour end -->

Attributes such as `class` and `id` go to the dialog.

Importing from `@ghostvue/themes` loads every style it needs. If you import it from
`@ghostvue/themes/components`, also import a palette, `@ghostvue/themes/base.css`,
`@ghostvue/themes/recipes/button.css`, `@ghostvue/themes/recipes/dialog.css` and
`@ghostvue/themes/recipes/tour.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

It follows the
[modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) of the
ARIA Authoring Practices.

- The tour is one dialog, named by the title of the step and described by its
  description. The page behind it cannot be used or scrolled.
- Focus starts on Next and stays on the button that was pressed. When Back goes away
  on the first step, focus moves to Next.
- A new step is announced with its position, title and description.
- `Escape` ends the tour. A press outside the dialog does nothing, so that a stray tap
  does not end it. There are no arrow keys, which screen readers use for reading.
- At the end, focus goes to what `returnFocus` returns, to the element that had it
  before the tour, or to the target of the last step. The last is for a tour that
  opened with the page.
- With reduced motion, the page and the dialog move without animation.

NVDA and VoiceOver checks have not been done yet. See the
[GhostTour specification](/specs/tour) for the complete contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostTour` from `@ghostvue/vue` has the same behavior and sets only the places of the
dialog and of the highlight. Give the dialog a width, a `max-block-size` and a
`z-index`. It also has the dialog's `ghost-dialog-content` class.

<GhostExample id="tour/headless" />

The server renders nothing. A tour with `defaultOpen` opens after mount.

### Styling hooks

<!-- @generated docs-api:styling/ghost-tour begin -->

<!-- Source: styling in packages/vue/manifests/ghost-tour.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component   | Hook                       | Description                                                                                                                          |
| ----------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GhostTour` | `data-part="content"`      | The dialog, with class ghost-tour-content. Consumer attributes land here, and data-placement says which side of the target it is on. |
| `GhostTour` | `data-part="overlay"`      | The backdrop, with class ghost-tour-overlay.                                                                                         |
| `GhostTour` | `data-part="highlight"`    | A box in the overlay with the place and size of the target. Rendered while there is one.                                             |
| `GhostTour` | `data-part="position"`     | Which step it is, such as "Step 2 of 4".                                                                                             |
| `GhostTour` | `data-part="title"`        | Heading of the step.                                                                                                                 |
| `GhostTour` | `data-part="description"`  | Text of the step.                                                                                                                    |
| `GhostTour` | `data-part="body"`         | Wrapper of the default slot, rendered only when it is used.                                                                          |
| `GhostTour` | `data-part="actions"`      | Wrapper of the buttons.                                                                                                              |
| `GhostTour` | `data-part="skip"`         | The button that ends the tour early.                                                                                                 |
| `GhostTour` | `data-part="back"`         | The button to the previous step. Not rendered on the first one.                                                                      |
| `GhostTour` | `data-part="next"`         | The button to the next step, and on the last one the button that ends the tour.                                                      |
| `GhostTour` | `data-state="open"`        | Applied on data-state of the dialog and the overlay while the tour is open.                                                          |
| `GhostTour` | `data-state="closed"`      | Applied on data-state of the dialog and the overlay while their exit motion runs.                                                    |
| `GhostTour` | `data-anchored` (presence) | Present on the dialog and the overlay while a target is highlighted.                                                                 |

<!-- @generated docs-api:styling/ghost-tour end -->

## API

<!-- @generated docs-api:vue/ghost-tour begin -->

<!-- Source: packages/vue/manifests/ghost-tour.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                          | Default  | Description                                                                                                                                             |
| -------------- | ----------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defaultOpen`  | `boolean`                     | `false`  | Initial open state when `open` is omitted. The tour opens after mount.                                                                                  |
| `defaultValue` | `string`                      | —        | `value` of the step an uncontrolled tour opens at, each time. Omitted, that is the first step.                                                          |
| `messages`     | `Partial<GhostTourMessages>`  | `"{}"`   | Text overrides, merged over the defaults.                                                                                                               |
| `modelValue`   | `string`                      | —        | Controlled `value` of the current step. The tour opens where it is, so set it back to the first step to offer the tour again.                           |
| `open`         | `boolean`                     | —        | Controlled open state. Omit to run uncontrolled from `defaultOpen`.                                                                                     |
| `portalTo`     | `GhostPortalTarget`           | —        | Teleport target of the dialog and the backdrop.                                                                                                         |
| `returnFocus`  | `(() => HTMLElement \| null)` | —        | Resolves the element that receives focus at the end. Return `null` for the element that had focus before the tour, or else the target of the last step. |
| `steps`        | `readonly T[]`                | Required | The steps, in order. Extra fields reach the slot.                                                                                                       |

| Event     | Payload              | Description                                                                                                                |
| --------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `dismiss` | `{ value: string; }` | The user pressed Skip or Escape on the step with this value. Before update:open. Not emitted when the app closes the tour. |
| `finish`  | `void`               | The user pressed Done. Before update:open.                                                                                 |

| Slot      | Slot props                 | Description                                                                  |
| --------- | -------------------------- | ---------------------------------------------------------------------------- |
| `default` | `index: number`, `step: T` | Optional content between the description and the buttons, such as a picture. |

<!-- @generated docs-api:vue/ghost-tour end -->
