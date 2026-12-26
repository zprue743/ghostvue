import { defineComponent, h, useTemplateRef, type PropType } from 'vue'

import {
  GhostRating as GhostUnstyledRating,
  type GhostRatingExposed,
  type GhostRatingItemSlotProps,
  type GhostRatingMessages,
  type GhostRatingProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/** Size of the marks. Omitting it selects `md`. */
export type GhostRatingSize = 'sm' | 'md' | 'lg'

const GhostRatingComponent = defineComponent({
  name: 'GhostRating',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: Number as PropType<number | null | undefined>,
      default: undefined,
    },
    defaultValue: {
      type: Number as PropType<number | null | undefined>,
      default: undefined,
    },
    max: { type: Number, default: 5 },
    clearable: Boolean,
    readonly: Boolean,
    disabled: Boolean,
    required: Boolean,
    invalid: Boolean,
    name: { type: String as PropType<string | undefined>, default: undefined },
    form: { type: String as PropType<string | undefined>, default: undefined },
    messages: {
      type: Object as PropType<Partial<GhostRatingMessages> | undefined>,
      default: undefined,
    },
    size: { type: String as PropType<GhostRatingSize>, default: 'md' },
  },
  emits: {
    'update:modelValue': (value: number | null) =>
      value === null || typeof value === 'number',
  },
  setup(props, { attrs, emit, expose, slots }) {
    const inner = useTemplateRef<GhostRatingExposed>('inner')
    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostRatingExposed)

    return () => {
      const { size, ...rating } = props
      return h(
        GhostUnstyledRating,
        {
          ...attrs,
          ...rating,
          ref: 'inner',
          'data-themed': '',
          // CSS treats a missing attribute as the default (md).
          'data-size': size === 'md' ? undefined : size,
          'onUpdate:modelValue': (value: number | null) => {
            emit('update:modelValue', value)
          },
        },
        slots,
      )
    }
  },
})

/** Themed rating that draws stars in three sizes. */
export const GhostRating = GhostRatingComponent as GhostThemedComponent<
  typeof GhostRatingComponent,
  typeof GhostUnstyledRating
>

export type {
  GhostRatingExposed,
  GhostRatingItemSlotProps,
  GhostRatingMessages,
  GhostRatingProps,
}
