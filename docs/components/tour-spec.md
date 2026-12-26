---
schemaVersion: 1.0.0
component: GhostTour
components:
  - GhostTour
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-tour.manifest.json
  - packages/themes/manifests/ghost-tour.manifest.json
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

# GhostTour specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#tour-decisions) as written. Design approval only.

## Purpose and user problems

`GhostTour` introduces an interface in a few steps. Each step is a small dialog
next to the part of the page it describes, which is highlighted.

A `GhostPopover` can point at one element. A tour also has to move between
elements, cope with one that is missing or not there yet, tell a screen reader
user that the step changed, and leave focus somewhere useful at the end. Those
are the parts that app versions leave out.

## Non-goals

- **Using the highlighted element during the tour.** The page is not interactive
  while a step is shown.
- **Remembering who has seen it.** The app knows its users.
- **Navigating between pages.** The app changes the page; the tour finds the target
  again.
- **Hints or beacons** that wait on the page, checklists, and analytics.
- **Steps in a task.** Use [`GhostStepper`](/specs/stepper).

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`: `GhostTour`.
Types: `GhostTourProps`, `GhostTourStep`, `GhostTourTarget`,
`GhostTourMessages`, `GhostTourEmits`, `GhostTourSlots`.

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
      description: 'Finds projects and people.',
      target: '#search',
    },
  ]"
  @finish="markSeen"
  @dismiss="markSeen"
/>
```

### Props and configuration

| Prop           | Type                                       | Default        | Contract                                |
| -------------- | ------------------------------------------ | -------------- | --------------------------------------- |
| `steps`        | `readonly T[]`, `T extends GhostTourStep`  | required       | The steps, in order. See below.         |
| `open`         | `boolean \| undefined`                     | `undefined`    | Controlled open state.                  |
| `defaultOpen`  | `boolean`                                  | `false`        | Initial state when uncontrolled.        |
| `modelValue`   | `string \| undefined`                      | `undefined`    | The `value` of the current step.        |
| `defaultValue` | `string \| undefined`                      | the first step | The first step shown when uncontrolled. |
| `returnFocus`  | `(() => HTMLElement \| null) \| undefined` | `undefined`    | Where focus goes at the end.            |
| `portalTo`     | `GhostPortalTarget`                        | `'body'`       | As on `GhostDialogContent`.             |
| `messages`     | `Partial<GhostTourMessages>`               | see below      | The built-in texts.                     |

```ts
export type GhostTourTarget = string | (() => Element | null)

export interface GhostTourStep {
  value: string
  title: string
  description: string
  /** A selector or a function. Leave it out for a step in the middle of the screen. */
  target?: GhostTourTarget | undefined
  /** Preferred side of the target. Default 'bottom'. Flips when there is no room. */
  placement?: 'top' | 'right' | 'bottom' | 'left' | undefined
}

export interface GhostTourMessages {
  /** "Next" */
  next: string
  /** "Back" */
  back: string
  /** Replaces Next on the last step. "Done" */
  finish: string
  /** Ends the tour early. "Skip tour" */
  skip: string
  /** Shown and announced. "Step 2 of 4" */
  position: (index: number, count: number) => string
}
```

### v-model contracts

`v-model:open` and `v-model`. A `v-model` that starts `undefined` is adopted on
the first change, without the warning about switching modes. Next and Back
update `modelValue` once each. Opening an uncontrolled tour starts at
`defaultValue`, also the second time. A controlled `modelValue` opens where it
is, so an app that offers the tour again sets it back to the first step; the
guide shows this. A value that matches no step shows the first.

### Events, callbacks, slots, and exposed methods

| Event     | Payload             | Timing                                                                               |
| --------- | ------------------- | ------------------------------------------------------------------------------------ |
| `finish`  | none                | The user pressed Done. Before `update:open`.                                         |
| `dismiss` | `{ value: string }` | The user pressed Skip or `Escape`, with the step they were on. Before `update:open`. |

Closing by the app emits neither. The `default` slot, with `{ step: T, index:
number }`, adds content between the description and the buttons, such as a
picture. Exposed: `element`.

## State model

`closed`, or open at one step. Steps are followed by `value`: when the list
changes, the current step stays. If it was removed, the step at the same
position is shown, or the last one, and nothing is emitted. An empty list
renders nothing and is reported in development, as are duplicate values, of
which the first wins.

### Finding the target {#tour-target}

1. When a step is shown, its target is looked up, scrolled into view,
   highlighted, and the dialog is placed beside it.
2. **When it is not found**, or has no size, the step is shown in the middle of the
   screen without a highlight. The tour never skips a step or stops by itself.
3. While it is missing, the tour watches the document for added elements and
   changed attributes, and a match without a size for its size, and moves to the
   target when it appears. An app can therefore navigate, change a tab or open a
   collapsible in response to `update:modelValue`, and the step follows. **A
   drawer, dialog or popover that holds a target must be open before the tour
   starts.** Opened during the tour, it would be above the tour and take its
   focus.
4. When a target disappears, the step returns to the middle. The dialog itself stays
   mounted, so focus and the text do not move.

A selector that is invalid counts as not found and is reported in development. For
several matches, the first with a size is used.

### Loading, empty, disabled, read-only, and error states

None beyond the above.

### Async behavior

Looking up a target is the only one. A lookup for an earlier step never affects the
current one.

## Consumer data

`title` and `description` are rendered as text. `target` strings are passed to
`querySelector` and nothing else.

## Accessibility contract

The APG [Dialog (Modal)
pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

### Semantics and relationships

- `role="dialog"` and `aria-modal="true"`, named by the title and described by the
  description. The rest of the page is `inert`, as with `GhostDialog`.
- One dialog for the whole tour. Its text changes with the step.
- A polite status inside the dialog says the position, title and description
  when the step changes. It is silent on opening, when the dialog itself is
  announced.
- The highlight is decoration and hidden from assistive technology. Descriptions
  must make sense without it: "The search field at the top", not "This".

### Keyboard interaction

| Key                 | Behavior                                                   |
| ------------------- | ---------------------------------------------------------- |
| `Tab` / `Shift+Tab` | Moves through the buttons and any slot content, and loops. |
| `Enter` / `Space`   | Activates the focused button.                              |
| `Escape`            | Ends the tour, as Skip does.                               |

There are no arrow keys, which screen readers use for reading the text.

### Focus behavior

- **Opening** focuses the Next button, or Done if there is one step.
- **Changing step** keeps focus on the button that was pressed. Next and Done
  are one button whose text changes. When Back disappears on the first step, or
  an element in the slot that has focus is removed, focus goes to Next.
- **The end** moves focus to the first of these that is connected and focusable:
  `returnFocus()`, the element that had focus before the tour, the current
  step's target. A target that cannot take focus gets a temporary
  `tabindex="-1"`. A tour that opens on page load has no previous element, which
  is why the target is in the list; it keeps the user where the tour ended.

### Assistive technology expectations

Opening: "Welcome, dialog. A one minute look around. Next, button." Next: "Step
2 of 2. Search. Finds projects and people."

## Rendering and customization

`data-part="overlay | highlight | content | position | title | description |
body | actions | skip | back | next"`, `data-state="open | closed"`,
`data-placement` on the content, and `data-anchored` on the content while a
target is highlighted.

The dialog follows its target when the page scrolls or changes size, and stays
in the viewport. A target larger than the viewport is scrolled to its start, and
the dialog is placed over it at the bottom. The themed recipe dims the page
outside the highlight and draws a ring that is visible in forced colors. Moving
between steps is animated only without reduced motion, and scrolling is instant
with it.

## Environment behavior

### SSR and hydration

Nothing is rendered on the server. A tour with `defaultOpen` opens after mount.

### Mobile and touch

A press outside does nothing, so that a stray tap does not end the tour. Page
scrolling is locked except for the tour's own. At 320 pixels, and at 400 percent
zoom, the dialog takes the available width and scrolls inside when it is too
tall.

## Performance

Nothing runs while closed. The observers for a missing target run only while it
is missing, and position tracking only while one is highlighted.

## Composition

It reuses the dialog's focus, `inert`, scroll-lock and portal code and the popover's
positioning. A target may be in a drawer or dialog that was open
before the tour, which is then above it.

## Decisions {#tour-decisions}

| Id  | Decision                                                      | Alternative not taken                                                                            |
| --- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| T1  | One component that takes `steps`.                             | A part per step in the template, scattered over the pages it describes.                          |
| T2  | Modal.                                                        | A tour beside a live page, where focus has to be in two places and the page can change under it. |
| T3  | A missing target shows the step in the middle.                | Skipping the step, or ending the tour, which hides the mistake from everybody.                   |
| T4  | `finish` and `dismiss` are events. The app stores the result. | A `storageKey` prop, which is per browser and not per user.                                      |
| T5  | `Escape` ends the tour, and a press outside does not.         | Closing on both.                                                                                 |

## Test plan

| Invariant                                    | A violation                                                                         | Evidence                                                                                                    |
| -------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| A step is always visible in the viewport.    | A dialog off screen next to a target below the fold.                                | Browser geometry for targets at each edge, oversized, missing and removed.                                  |
| A step change is announced and keeps focus.  | Focus on `<body>`, or silence, after Next.                                          | Browser focus checks and status text for each step, and Back to the first.                                  |
| The page works again after every way to end. | A page left `inert` or unable to scroll.                                            | Browser test for Done, Skip, `Escape`, closing by the app and unmounting.                                   |
| Focus ends on a usable element.              | Focus on `<body>` for a tour that opened on page load.                              | Browser test for each target in the list.                                                                   |
| A late target anchors the right step.        | The dialog jumps to the previous step's target, or never finds one that was hidden. | Browser test with targets revealed after navigation, by `v-show`, by an image that loads, and out of order. |

Also: controlled and uncontrolled state, changed `steps`, targets in a dialog
and in a scroll container, RTL, reduced motion, forced colors, and axe. Manual
NVDA and VoiceOver checks before `stable`.

## Documentation plan

`docs/components/tour.md` with a first-visit tour that stores the result, a tour
across two pages, and advice on length and wording.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`.
`GhostDialog` and `GhostPopover` do not change. Ships as `experimental`.
