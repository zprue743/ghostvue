---
schemaVersion: 1.0.0
component: GhostCarousel
components:
  - GhostCarousel
packages:
  - '@ghostvue/vue'
  - '@ghostvue/themes'
specStatus: approved
approval:
  evidence: 'zprue743 approved this specification on 2026-12-25, accepting its decisions as written, after an independent review whose changes were applied. The specification was merged in PR #1086: https://github.com/zprue743/ghostvue/pull/1086. Design approval only; not merge approval of any implementation or release inclusion.'
manifests:
  - packages/vue/manifests/ghost-carousel.manifest.json
  - packages/themes/manifests/ghost-carousel.manifest.json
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

# GhostCarousel specification

> [!IMPORTANT]
> **Status:** Approved for `0.9.0` by zprue743 on 2026-12-25, with the
> [decisions](#carousel-decisions) as written. Design approval only.

## Purpose and user problems

`GhostCarousel` shows one slide of a set at a time, with buttons and swiping to
reach the others: photos of a product, screenshots of a feature, short
testimonials.

A scroll-snap list gives swiping without any component, and is the better choice
when several items are visible at once. What it lacks is what apps get wrong:
buttons that know where they are, slides off screen that still take focus, a
position for screen readers, and a way to stop slides that advance by
themselves.

**Use it for content that people may miss.** Anything they need belongs on the page.

## Non-goals

- **Several slides in view**, or slides that show at the edges.
- **Slides that differ in purpose**, such as steps or tabs. Use `GhostStepper` or
  `GhostTabs`.
- **Virtualized or endless slides.**
- **Fading or 3D transitions**, zooming, or a full-screen viewer.
- **Mouse dragging.** A mouse has the buttons, a trackpad and a wheel scroll.

## Public API

Exports from `@ghostvue/vue` and, styled, from `@ghostvue/themes`: `GhostCarousel`.
Types: `GhostCarouselProps`, `GhostCarouselSlide`, `GhostCarouselMessages`,
`GhostCarouselEmits`, `GhostCarouselSlots`, `GhostCarouselControls`.

```vue
<GhostCarousel
  v-model="photo"
  aria-label="Photos of the apartment"
  :slides="photos"
>
  <template #slide="{ slide }">
    <img :src="slide.src" :alt="slide.alt" />
  </template>
</GhostCarousel>
```

### Props and configuration

| Prop           | Type                                           | Default         | Contract                                                                                                               |
| -------------- | ---------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `slides`       | `readonly T[]`, `T extends GhostCarouselSlide` | required        | The slides. `GhostCarouselSlide` is `{ value: string, label: string }`, and the app's own fields reach the slot typed. |
| `modelValue`   | `string \| undefined`                          | `undefined`     | The `value` of the current slide.                                                                                      |
| `defaultValue` | `string \| undefined`                          | the first slide | The first current slide when uncontrolled.                                                                             |
| `loop`         | `boolean`                                      | `false`         | Whether the buttons go from the last slide to the first and back.                                                      |
| `autoplay`     | `number \| false`                              | `false`         | Milliseconds per slide. See [Autoplay](#carousel-autoplay).                                                            |
| `messages`     | `Partial<GhostCarouselMessages>`               | see below       | The built-in texts.                                                                                                    |

```ts
export interface GhostCarouselMessages {
  /** "Previous slide" */
  previous: string
  /** "Next slide" */
  next: string
  /** Name of the autoplay button while slides advance. "Pause slides" */
  pause: string
  /** Name of the autoplay button while they do not. "Play slides" */
  play: string
  /** Names a slide and is announced when it becomes current. "2 of 6: Kitchen" */
  position: (index: number, count: number, label: string) => string
  /** aria-roledescription of the root. "carousel" */
  carousel: string
  /** aria-roledescription of a slide. "slide" */
  slide: string
}
```

`index` starts at 1 in `position`.

### v-model contracts

`v-model` holds the current slide's `value`. A `v-model` that starts `undefined`
is adopted on the first change, without the warning about switching modes. It
updates once per change, when a button is pressed or a swipe has settled on
another slide, not while scrolling.

### Events, callbacks, slots, and exposed methods

| Slot       | Slot props                                      | Purpose                                                                                                                                    |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `slide`    | `{ slide: T, index: number, current: boolean }` | Required. One slide's content.                                                                                                             |
| `controls` | `GhostCarouselControls`                         | Replaces the previous and next buttons and the position, for example to add thumbnails. The autoplay button is always the component's own. |

`GhostCarouselControls` is `{ index, count, canPrevious, canNext, previous(),
next(), select(value) }`, with `index` starting at 0. No events beyond
`update:modelValue`. Exposed: `element`, `previous()` and `next()`, which act
like the buttons.

## State model

- **By value, not by position.** Inserting or reordering slides keeps the
  current one current.
- **A missing slide.** When the current slide is removed, the slide at the same
  position is shown, or the last one. When the value matches none from the
  start, the first slide is shown. Nothing is emitted, since the user did
  nothing; the next user action emits.
- **A controlled parent that ignores an update** gets the old slide back, scrolled
  into place.
- **`loop`** is about the buttons and autoplay. Swiping stops at both ends.

### Autoplay {#carousel-autoplay}

Off by default. WCAG 2.2 SC 2.2.2 requires a way to pause it, so:

- a pause button is always shown while `autoplay` is set, and it is the first
  control;
- it waits while the pointer is over the carousel, while the page is hidden and
  while the carousel is out of view;
- it stops for good when keyboard focus enters the carousel, or when the user
  presses previous or next, swipes or pauses. Only the play button starts it
  again. The focus that comes from pressing the autoplay button does not count,
  or Pause would stop the slides and then start them again;
- while it only waits, the button still says Pause;
- it never starts by itself when the user prefers reduced motion. The play button
  still works;
- without `loop`, it stops at the last slide, and Play there starts from the first.

Values under 5000 are reported in development, because few slides can be read in
less.

### Loading, empty, disabled, read-only, and error states

With no slides, nothing is rendered. With one, the slide is rendered without
controls or autoplay. Loading images is up to the slot.

### Async behavior

None.

## Consumer data

`value` must be unique. Duplicates are reported in development and the first wins.
`label` is rendered as text.

## Accessibility contract

The basic form of the APG
[Carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).

### Semantics and relationships

- The root is a `<section>` with the name from the app and
  `aria-roledescription` from `messages.carousel`. A missing name is reported in
  development.
- Each slide is a `role="group"` with `aria-roledescription` from
  `messages.slide` and `messages.position` as its name.
- Every slide but the current one is `inert`, so nothing off screen takes focus
  or is read. The scrolling viewport has `tabindex="-1"`, because browsers
  otherwise make it a Tab stop without a name.
- The buttons come before the slides in the document: pause, previous, next.
- A visually hidden `role="status"` says `messages.position` after the user
  changed the slide. It is silent for autoplay and for changes the app made.
- At an end without `loop`, the button gets `aria-disabled="true"` and keeps focus.

### Keyboard interaction

| Key               | Where    | Behavior                                                    |
| ----------------- | -------- | ----------------------------------------------------------- |
| `Tab`             | Carousel | The buttons, then what can take focus in the current slide. |
| `Enter` / `Space` | Button   | Activates it. Focus stays, so it can be pressed again.      |

There are no arrow keys. The pattern defines none for this form, and they belong to
controls inside a slide.

### Focus behavior

Changing the slide with a button keeps focus on the button. If the current slide
contains focus and another slide becomes current for any reason, such as a swipe
or a change by the app, focus goes to the next button, or to the root, which has
`tabindex="-1"`, if there are no built-in buttons.

### Assistive technology expectations

"Photos of the apartment, carousel. Next slide, button." After pressing it:
"2 of 6: Kitchen".

## Rendering and customization

`data-part="root | controls | play | previous | next | position | viewport |
slide | status"`, `data-current` on the slide, `data-playing` on the root. The
visible position ("2 / 6") is hidden from assistive technology, which gets the
status.

The viewport is a horizontal scroll container with `scroll-snap-type: x
mandatory`, so touch, trackpad and momentum are the browser's. Its height is
that of the tallest slide, and nothing below it moves. Smooth scrolling is off
under reduced motion.

## Environment behavior

### SSR and hydration

The server renders all slides with the current one marked. The scroll position
is set on mount without animation. In a page rendered on the server with a later
slide current, the first slide is visible until then. Autoplay starts after
mount.

### Mobile and touch

Swiping is native. Buttons are at least 24 CSS pixels, 44 on coarse pointers.
Vertical scrolling over the carousel scrolls the page. In RTL the first slide is
at the right, and swiping and the button icons are mirrored.

## Performance

All slides are mounted, so it suits tens of slides. The guide shows `loading="lazy"`
for images. Scrolling writes nothing to Vue state until it settles.

## Composition

A slide may hold links and buttons. A carousel in a carousel is not supported.

## Decisions {#carousel-decisions}

| Id  | Decision                                                | Alternative not taken                                                                               |
| --- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| K1  | One component that takes `slides`, like `GhostStepper`. | A family of parts, in which each app has to wire names, positions and `inert` again.                |
| K2  | One slide in view.                                      | A `slidesPerView` option. A scroll-snap list does that without a "current" slide; the guide has it. |
| K3  | Native scrolling.                                       | A drag engine or a dependency.                                                                      |
| K4  | Autoplay exists, is off, and yields to any interaction. | No autoplay, after which apps would add their own timer without a pause button.                     |
| K5  | No dots by default. The position is text.               | A row of dots, which are small targets and extra Tab stops. `controls` can add thumbnails.          |

## Test plan

| Invariant                                      | A violation                                                 | Evidence                                                                      |
| ---------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Only the current slide can take focus.         | Tab reaches a link off screen, or the viewport itself.      | Browser Tab walk on each slide, with and without links, also during a scroll. |
| The model and the visible slide agree at rest. | The model says 3 while 2 is shown.                          | Browser swipes, resizes, fast button presses, a parent that ignores updates.  |
| Autoplay never moves content under a user.     | A slide changes while its link has focus.                   | Browser tests with a fake clock for each pause and stop rule.                 |
| Pause pauses.                                  | The press stops the slides and the click starts them again. | Browser click, tap and `Enter` on the button while slides advance.            |
| Nothing moves by itself under reduced motion.  | Autoplay starts on load.                                    | Browser test with emulated reduced motion.                                    |
| Changing the list keeps the current slide.     | A new first slide shifts the view.                          | Unit and browser tests that insert, reorder and remove.                       |
| Focus is never lost with a slide.              | Focus on `<body>` after swiping away from a link.           | Browser swipe and app change with focus in the slide.                         |

Also: zero and one slide, `loop`, custom controls, RTL in three engines, SSR,
320 pixel width, and axe. Manual NVDA and VoiceOver checks before `stable`.

## Documentation plan

`docs/components/carousel.md` with a photo set, thumbnails, autoplay, and a plain
scroll-snap list for cards, starting with when not to use a carousel.

## Compatibility and release impact

Additive. A minor Changeset for `@ghostvue/vue` and `@ghostvue/themes`. Ships as
`experimental`.
