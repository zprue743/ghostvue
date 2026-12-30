/** One slide of a {@link GhostCarouselProps.slides | GhostCarousel}. */
export interface GhostCarouselSlide {
  /** Stable and unique in the carousel. */
  readonly value: string
  /** What the slide shows. It names the slide for assistive technology. */
  readonly label: string
}

export interface GhostCarouselMessages {
  /** Name of the previous button. "Previous slide" */
  previous: string
  /** Name of the next button. "Next slide" */
  next: string
  /** Name of the autoplay button while slides advance. "Pause slides" */
  pause: string
  /** Name of the autoplay button while they do not. "Play slides" */
  play: string
  /**
   * Names a slide and is announced when it becomes current. `index` starts at 1.
   * "2 of 6: Kitchen"
   */
  position: (index: number, count: number, label: string) => string
  /** `aria-roledescription` of the root. "carousel" */
  carousel: string
  /** `aria-roledescription` of a slide. "slide" */
  slide: string
}

export interface GhostCarouselProps<
  T extends GhostCarouselSlide = GhostCarouselSlide,
> {
  /** The slides, in order. Extra fields reach the `slide` slot. */
  slides: readonly T[]
  /** Controlled `value` of the current slide. */
  modelValue?: string | undefined
  /**
   * `value` of the first current slide when `modelValue` is omitted. Omitted,
   * that is the first slide.
   */
  defaultValue?: string | undefined
  /** Whether the buttons go from the last slide to the first and back. */
  loop?: boolean
  /**
   * Milliseconds per slide, or `false`. Shows a pause button, and yields to any
   * use of the carousel.
   */
  autoplay?: number | false
  /** Text overrides, merged over the defaults. */
  messages?: Partial<GhostCarouselMessages>
}

export interface GhostCarouselEmits {
  /** Another slide became current, by the user or by autoplay. */
  'update:modelValue': [value: string]
}

export interface GhostCarouselSlideSlotProps<
  T extends GhostCarouselSlide = GhostCarouselSlide,
> {
  /** The slide's record from `slides`. */
  readonly slide: T
  /** Starts at 0. */
  readonly index: number
  /** Whether this is the current slide. */
  readonly current: boolean
}

/** Slot props of `controls`. */
export interface GhostCarouselControls {
  /** Position of the current slide. Starts at 0. */
  readonly index: number
  /** Number of slides. */
  readonly count: number
  /** Whether there is a slide to go back to. Always true with `loop`. */
  readonly canPrevious: boolean
  /** Whether there is a slide to go on to. Always true with `loop`. */
  readonly canNext: boolean
  /** Acts like the previous button. */
  previous: () => void
  /** Acts like the next button. */
  next: () => void
  /** Goes to the slide with this `value`, as a choice of the user. */
  select: (value: string) => void
}

export interface GhostCarouselSlots<
  T extends GhostCarouselSlide = GhostCarouselSlide,
> {
  /** One slide's content. */
  slide(slotProps: GhostCarouselSlideSlotProps<T>): unknown
  /** Replaces the previous and next buttons and the position. */
  controls?(slotProps: GhostCarouselControls): unknown
}

/** Template ref contract for `GhostCarousel`. */
export interface GhostCarouselExposed {
  /** The root after mount; null before mount and while there are no slides. */
  readonly element: HTMLElement | null
  /** Acts like the previous button. */
  previous: () => void
  /** Acts like the next button. */
  next: () => void
}
