---
schemaVersion: 1.0.0
component: GhostTimeline
components:
  - GhostTimeline
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: proposed
manifests: []
sections:
  purpose:
    applicable: true
  nonGoals:
    applicable: true
  publicApi:
    applicable: true
  stateModel:
    applicable: true
  consumerData:
    applicable: true
  accessibility:
    applicable: true
  rendering:
    applicable: true
  environment:
    applicable: true
  performance:
    applicable: true
  composition:
    applicable: true
  testPlan:
    applicable: true
  documentationPlan:
    applicable: true
  compatibility:
    applicable: true
unresolvedQuestions: []
---

# GhostTimeline specification

> [!IMPORTANT]
> **Status:** Proposed for `0.9.0`. Not approved, and nothing is built.
> [Decisions](#timeline-decisions) lists what approval would settle.

## Purpose and user problems

`GhostTimeline` shows what happened and when: an invoice's activity, a
deployment's history, an audit trail. Each event has a date, a title, optional
content and a marker on a line that joins the events.

The billing demo draws one by hand in two versions. The markup is short, but the
line between markers takes careful CSS that breaks with wrapped text, larger
type and right-to-left layouts, and hand-written versions often lose the list,
the machine-readable date or the meaning of a colored dot.

## Non-goals

- **A schedule or a chart.** [`GhostGantt`](/specs/gantt) and
  [`GhostScheduler`](/specs/scheduler) place items on a time axis. Distances
  here mean nothing.
- **A task with steps.** [`GhostStepper`](/specs/stepper) shows what is current
  and what comes next.
- **Sorting, grouping by day, or formatting dates.** Formatting needs a locale
  and a time zone, which differ between server and browser. The app passes the
  text.
- **Horizontal and two-sided layouts.**
- **Loading older events, live updates and virtualization.** An app adds a
  button after the list and announces new events itself.

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`:
`GhostTimeline`, generic over the event type. Types: `GhostTimelineEvent`,
`GhostTimelineProps`, `GhostTimelineSlotProps`, `GhostTimelineSlots`,
`GhostTimelineExposed`.

```vue
<GhostTimeline aria-label="Invoice activity" :events="activity">
  <template #marker="{ event }"><GhostIcon><component :is="icons[event.kind]" /></GhostIcon></template>
</GhostTimeline>
```

### Props and configuration

```ts
export interface GhostTimelineEvent {
  /** Stable and unique in the timeline. */
  readonly id: string
  readonly title: string
  /** The `datetime` attribute, for example `2026-03-02T10:44:00Z`. */
  readonly datetime: string
  /** The date as the reader sees it, already formatted. */
  readonly dateLabel: string
  readonly description?: string
}
```

| Prop     | Type                | Default  | Contract                                                                                          |
| -------- | ------------------- | -------- | ------------------------------------------------------------------------------------------------- |
| `events` | `readonly TEvent[]` | required | The events, in reading order. Rendered in this order, never sorted. Extra fields reach the slots. |

There are no other props. The themed component adds none. A native `aria-label`,
or `aria-labelledby` when a heading names the list, is recommended but not
required, because a list may be unnamed.

### v-model contracts

None.

### Events, callbacks, slots, and exposed methods

Every slot receives `{ event: TEvent, index: number, count: number }`.

| Slot      | Default             | Notes                                                                                                    |
| --------- | ------------------- | -------------------------------------------------------------------------------------------------------- |
| `marker`  | a dot drawn by CSS  | Rendered inside an `aria-hidden="true"` part, so it is decoration. Meaning goes in the title or content. |
| `title`   | `event.title`       | For a link or a heading. The app picks the heading level.                                                |
| `date`    | `event.dateLabel`   | Rendered inside the `<time>`.                                                                            |
| `default` | `event.description` | Content below the title. The part is not rendered when the slot is absent and there is no `description`. |

The component emits nothing and exposes `element`.

## State model

A pure function of the props. Events are keyed by `id`, so inserting an earlier
event keeps the state of every other event's content, such as an open
disclosure. Duplicate ids warn in development.

### Loading, empty, disabled, read-only, and error states

With no events, nothing is rendered. The app shows a
[`GhostEmptyState`](/specs/empty-state) or a sentence.

### Async behavior

None.

## Consumer data

Read, never changed. `datetime` goes to the attribute as given. It is not
parsed, so a value HTML does not accept is the app's mistake.

## Accessibility contract

### Semantics and relationships

```html
<ol class="ghost-timeline" role="list" aria-label="Invoice activity">
  <li data-part="item">
    <span data-part="marker" aria-hidden="true"></span>
    <div data-part="body">
      <div data-part="title">Payment received</div>
      <time data-part="date" datetime="2026-03-02T10:44:00Z"
        >2 March, 10:44</time
      >
      <div data-part="content">Paid by card ending 4242.</div>
    </div>
  </li>
</ol>
```

- An ordered list, because the order is information. `role="list"` is written
  out because Safari drops list semantics when the list style is removed.
- The order in the DOM is the order of `events` and the order on screen. An app
  that shows the newest first passes that order.
- The connecting line is drawn on the marker part and is never exposed.

### Keyboard interaction

None. Links and controls in the slots are ordinary Tab stops.

### Focus behavior

None.

### Assistive technology expectations

"Invoice activity, list, 3 items. Payment received, 2 March, 10:44, Paid by card
ending 4242."

## Rendering and customization

Class `ghost-timeline`; `data-part="root | item | marker | body | title | date |
content"`. The headless component has no layout styles. The themed recipe puts
the marker and line at the inline start, joins markers whatever the height of
the content, draws no line after the last event, and centers a marker on the
first line of its title at any type size. `--ghost-timeline-marker-size` sets the
marker column. On narrow screens the date stays under the title. The line and
the dot use system colors in forced colors. A consumer can color a marker by its
own class in the `marker` slot.

## Environment behavior

### SSR and hydration

The same markup on both sides, because dates arrive as text.

### Mobile and touch

Not a target.

## Performance

One list item per event. Long histories are paged by the app. The guide suggests
a "Show older" button from about 100 events.

## Composition

Native elements only. It pairs with `GhostIcon`, `GhostBadge`, `GhostLink` and
`GhostAvatar` in its slots.

## Decisions {#timeline-decisions}

| Id  | Decision                                                               | Alternative not taken                                                                                   |
| --- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| T1  | Build it, for the list, the dates and the line that survives wrapping. | A docs recipe. Cheaper, but the CSS is the part apps get wrong, and copies do not get fixes.            |
| T2  | An `events` array with slots.                                          | Item, marker and content parts, which is six components for one list.                                   |
| T3  | The app formats dates and decides the order.                           | Built-in formatting and sorting, which differ between server and browser and hide where a date is from. |
| T4  | The marker is always decoration.                                       | A labeled marker, which reads before the title and repeats it.                                          |

## Test plan

| Invariant                                                       | A violation                                     | Evidence                                                         |
| --------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------- |
| DOM order, visual order and `events` order are the same.        | Newest first on screen, oldest first when read. | Browser test that compares positions and the accessibility tree. |
| Each date is a `<time>` with the given `datetime`.              | A formatted date with no machine value.         | Unit test.                                                       |
| Inserting an earlier event keeps other events' content mounted. | An open disclosure moves to another event.      | Unit test with stateful slot content.                            |
| Marker content is never exposed.                                | An icon name read before every title.           | Accessibility tree with an icon in the slot.                     |

Also: SSR and hydration, an empty list, one event, event type inference in slots,
wrapped titles, 200% text, RTL, 320 pixel width, forced colors and axe.

## Documentation plan

`docs/components/timeline.md` with an invoice history, custom markers with a
status in text, and a newest-first list with a "Show older" button. The billing
demos can adopt it as a separate change.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Ships as
`experimental`.
