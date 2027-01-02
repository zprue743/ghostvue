# GhostCarousel

`GhostCarousel` shows one slide of a set at a time, with buttons and swiping to
reach the others: photos of a product, screenshots of a feature, short quotes.
Import it from `@ghostvue/themes` for the default look, or see
[Advanced: headless composition](#advanced-headless-composition).

```vue
<GhostCarousel
  v-model="photo"
  aria-label="Photos of the apartment"
  :slides="photos"
>
  <template #slide="{ slide }">
    <img :src="slide.src" :alt="slide.alt" loading="lazy" />
  </template>
</GhostCarousel>
```

## When not to use it {#when-not-to-use}

Many people never see the second slide, so put nothing in a carousel that they
need. Use something else for:

- **Several items in view**, such as cards. A
  [list that scrolls](#scroll-snap-list) needs no component.
- **Steps or views with different purposes.** Use [`GhostStepper`](./stepper.md)
  or [`GhostTabs`](./tabs.md).
- **Long sets.** All slides are mounted, which suits tens of them.

## A set of photos {#basic-use}

<GhostExample id="carousel/photos" />

Each slide needs a unique `value` and a `label` that says what it shows. Add your
own fields, and the `slide` slot gets them back typed, as `slide`, together with
its `index` and whether it is `current`.

`v-model` holds the `value` of the current slide, so inserting or reordering
slides keeps the same one in view. It updates once per change, when a button is
pressed or a swipe has settled, and not while the slides move. When the current
slide is removed, the one that takes its place is shown, and the model changes
with the next action of the user.

The carousel is as high as its tallest slide, so nothing below it moves. Swiping
is the browser's own scrolling. With `loop`, the buttons go from the last slide to
the first and back; swiping still stops at both ends.

## Thumbnails and other controls {#controls}

<GhostExample id="carousel/thumbnails" />

The `controls` slot replaces the previous and next buttons and the position. It
gets `index`, `count`, `canPrevious`, `canNext`, and the functions `previous()`,
`next()` and `select(value)`. Give every button a name, and show which slide is
current, here with `aria-pressed`.

There are no dots by default, because they are small targets and many Tab stops
that say less than "2 / 6".

## Autoplay {#autoplay}

<GhostExample id="carousel/autoplay" />

Think twice before you set `autoplay`: moving content takes attention away from the
rest of the page. It takes the milliseconds per slide. Less than 5000 is reported
in development, because few slides can be read in that time.

The carousel then adds a pause button, and it

- waits while the pointer is over it, while it is out of view and while the page is
  hidden;
- stops for good when keyboard focus enters it, or when the user goes to another
  slide or pauses. Only the play button starts it again;
- does not start by itself when the user prefers reduced motion;
- stops at the last slide without `loop`.

## Several cards in view {#scroll-snap-list}

<GhostExample id="carousel/scroll-snap-list" />

When people should see several items at once, there is no current slide, and CSS is
enough: a row with `overflow-x: auto` and `scroll-snap-type`. Give the row a name
and `tabindex="0"` so that the keyboard can scroll it.

## Text and styles {#themed-use}

<!-- @generated docs-api:themes/ghost-carousel begin -->

<!-- Source: packages/themes/manifests/ghost-carousel.manifest.json. Run pnpm docs:api:write after it changes. -->

`@ghostvue/themes` adds no props, events, or slots to the headless `GhostCarousel` API, which it forwards.

<!-- @generated docs-api:themes/ghost-carousel end -->

`messages` replaces the built-in texts, also in part. `position` names each slide
and is what a screen reader hears after a change, by default "2 of 6: Kitchen".

Importing from `@ghostvue/themes` loads every style it needs. If you import it
from `@ghostvue/themes/components`, also import a palette,
`@ghostvue/themes/base.css` and `@ghostvue/themes/recipes/carousel.css`. See
[which import each recipe needs](/themes/default#recipe-imports).

## Accessibility

- Give the carousel an `aria-label` or `aria-labelledby`. It is a section with the
  role description "carousel", and each slide is a group with a name, as in the
  [carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/).
- Every slide but the current one is `inert`, so `Tab` never reaches a link that is
  out of view.
- The buttons come before the slides and keep focus when they are pressed. There
  are no arrow keys, because controls inside a slide may need them.
- The new slide is announced after the user changed it, and not for autoplay or for
  a change by your app.
- When focus is in a slide that goes, it moves to the next button.
- Slides change without an animation when the user prefers reduced motion.

NVDA and VoiceOver checks have not been done yet. The server renders all slides. If
a later one is current, the first is visible until the page is hydrated.

See the [GhostCarousel specification](/specs/carousel) for the complete contract.

## Advanced: headless composition {#advanced-headless-composition}

`GhostCarousel` from `@ghostvue/vue` has the same behavior. It sets what the
scrolling needs inline and leaves the rest to you. The buttons show plain
characters, which are hidden from assistive technology.

<GhostExample id="carousel/headless" />

### Styling hooks

<!-- @generated docs-api:styling/ghost-carousel begin -->

<!-- Source: styling in packages/vue/manifests/ghost-carousel.manifest.json. Run pnpm docs:api:write after they change. -->

Select on these attributes instead of element structure. They are stable public API; see [styling hooks](../architecture/styling.md#styling-hooks).

| Component       | Hook                      | Description                                                                    |
| --------------- | ------------------------- | ------------------------------------------------------------------------------ |
| `GhostCarousel` | `data-part="root"`        | The section, with class ghost-carousel. Not rendered without slides.           |
| `GhostCarousel` | `data-part="controls"`    | The buttons and the position, before the slides. Not rendered for one slide.   |
| `GhostCarousel` | `data-part="play"`        | The autoplay button. Rendered while autoplay is set.                           |
| `GhostCarousel` | `data-part="previous"`    | The previous button.                                                           |
| `GhostCarousel` | `data-part="next"`        | The next button.                                                               |
| `GhostCarousel` | `data-part="position"`    | The visible position, such as 2 / 6. Hidden from assistive technology.         |
| `GhostCarousel` | `data-part="viewport"`    | The scroll container of the slides.                                            |
| `GhostCarousel` | `data-part="slide"`       | One slide, as wide as the viewport.                                            |
| `GhostCarousel` | `data-part="status"`      | Visually hidden status that names the slide the user went to.                  |
| `GhostCarousel` | `data-current` (presence) | Applied to the current slide.                                                  |
| `GhostCarousel` | `data-playing` (presence) | Applied to the root while slides advance by themselves, also while that waits. |

<!-- @generated docs-api:styling/ghost-carousel end -->

## API

<!-- @generated docs-api:vue/ghost-carousel begin -->

<!-- Source: packages/vue/manifests/ghost-carousel.manifest.json. Run pnpm docs:api:write after it changes. -->

| Prop           | Type                             | Default  | Description                                                                                        |
| -------------- | -------------------------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `autoplay`     | `false \| number`                | `false`  | Milliseconds per slide, or `false`. Shows a pause button, and yields to any use of the carousel.   |
| `defaultValue` | `string`                         | —        | `value` of the first current slide when `modelValue` is omitted. Omitted, that is the first slide. |
| `loop`         | `boolean`                        | `false`  | Whether the buttons go from the last slide to the first and back.                                  |
| `messages`     | `Partial<GhostCarouselMessages>` | `"{}"`   | Text overrides, merged over the defaults.                                                          |
| `modelValue`   | `string`                         | —        | Controlled `value` of the current slide.                                                           |
| `slides`       | `readonly T[]`                   | Required | The slides, in order. Extra fields reach the `slide` slot.                                         |

| Slot       | Slot props                                                                                                                                                  | Description                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `controls` | `canNext: boolean`, `canPrevious: boolean`, `count: number`, `index: number`, `next: () => void`, `previous: () => void`, `select: (value: string) => void` | Replaces the previous and next buttons and the position, for example to add thumbnails. The autoplay button stays. |
| `slide`    | `current: boolean`, `index: number`, `slide: T`                                                                                                             | One slide's content.                                                                                               |

<!-- @generated docs-api:vue/ghost-carousel end -->
