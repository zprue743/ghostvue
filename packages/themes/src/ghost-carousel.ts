import {
  defineComponent,
  shallowRef,
  type PropType,
  type SetupContext,
} from 'vue'

import {
  GhostCarousel as GhostUnstyledCarousel,
  type GhostCarouselExposed,
  type GhostCarouselMessages,
  type GhostCarouselProps,
  type GhostCarouselSlide,
  type GhostCarouselSlots,
  type GhostHostAttributes,
} from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'

const propOptions = {
  slides: {
    type: Array as PropType<readonly GhostCarouselSlide[]>,
    required: true as const,
  },
  modelValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  defaultValue: {
    type: String as PropType<string | undefined>,
    default: undefined,
  },
  loop: { type: Boolean, default: false },
  autoplay: {
    type: [Number, Boolean] as PropType<number | false>,
    default: false as const,
  },
  messages: {
    type: Object as PropType<Partial<GhostCarouselMessages>>,
    default: () => ({}),
  },
} satisfies Record<keyof GhostCarouselProps, unknown>

const emits = {
  'update:modelValue': (value: string) => typeof value === 'string',
}

interface CarouselListeners {
  'onUpdate:modelValue'?: ((value: string) => unknown) | undefined
}

// Vue infers the slide type from setup. The runtime options are attached because
// a function component signature carries none.
const Carousel = Object.assign(
  defineComponent(
    <T extends GhostCarouselSlide = GhostCarouselSlide>(
      props: GhostCarouselProps<T> &
        CarouselListeners &
        GhostHostAttributes<'section'>,
      { slots, expose, emit }: SetupContext,
    ) => {
      const themedScope = useThemedScopeWrapper('contents')
      const inner = shallowRef<GhostCarouselExposed | null>(null)

      expose({
        get element() {
          return inner.value?.element ?? null
        },
        previous() {
          inner.value?.previous()
        },
        next() {
          inner.value?.next()
        },
      } satisfies GhostCarouselExposed)

      return () =>
        themedScope(
          GhostUnstyledCarousel,
          {
            ref: inner,
            slides: props.slides,
            modelValue: props.modelValue,
            defaultValue: props.defaultValue,
            loop: props.loop,
            autoplay: props.autoplay,
            messages: props.messages,
            'onUpdate:modelValue': (value: string) => {
              emit('update:modelValue', value)
            },
          },
          slots,
        )
    },
    { name: 'GhostCarousel', inheritAttrs: false },
  ),
  { props: propOptions, emits },
)

/** Themed carousel: one slide in view, with round buttons above it. */
export const GhostCarousel = Carousel as (new <
  T extends GhostCarouselSlide = GhostCarouselSlide,
>(
  ...args: ConstructorParameters<typeof Carousel<T>>
) => InstanceType<typeof Carousel<T>> &
  GhostCarouselExposed & { $slots: GhostCarouselSlots<T> }) &
  Pick<typeof Carousel, 'props' | 'emits'>

export type { GhostCarouselExposed }
