import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostSegmentedControl as GhostUnstyledSegmentedControl,
  type GhostSegmentedControlElement,
  type GhostSegmentedControlExposed,
  type GhostSegmentedControlOrientation,
  type GhostSegmentedControlValue,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

/**
 * Track height, label size and segment padding, read from `control.size.*`.
 * Omitting it selects `md`, matching a `GhostButton` or `GhostInput` of the
 * same size.
 */
export type GhostSegmentedControlSize = 'sm' | 'md' | 'lg'

const GhostSegmentedControlComponent = defineComponent({
  name: 'GhostSegmentedControl',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: String as PropType<GhostSegmentedControlValue>,
      default: undefined,
    },
    defaultValue: {
      type: String as PropType<GhostSegmentedControlValue>,
      default: undefined,
    },
    orientation: {
      type: String as PropType<GhostSegmentedControlOrientation>,
      default: 'horizontal',
    },
    dir: {
      type: String as PropType<'ltr' | 'rtl' | undefined>,
      default: undefined,
    },
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostSegmentedControlElement>,
      default: 'div',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    deselectable: {
      type: Boolean,
      default: false,
    },
    size: {
      type: String as PropType<GhostSegmentedControlSize>,
      default: 'md',
    },
  },
  emits: {
    'update:modelValue': (value: GhostSegmentedControlValue) =>
      value === undefined || typeof value === 'string',
  },
  setup(props, { attrs, emit, slots, expose }) {
    const inner = ref<GhostSegmentedControlExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
      focus(options?: FocusOptions) {
        inner.value?.focus(options)
      },
      blur() {
        inner.value?.blur()
      },
    } satisfies GhostSegmentedControlExposed)

    return () =>
      h(
        GhostUnstyledSegmentedControl,
        {
          ...attrs,
          ref: inner,
          modelValue: props.modelValue,
          defaultValue: props.defaultValue,
          orientation: props.orientation,
          dir: props.dir,
          as: props.as,
          disabled: props.disabled,
          deselectable: props.deselectable,
          'data-themed': '',
          // CSS treats a missing attribute as `md`, as GhostButton does.
          'data-size': props.size === 'md' ? undefined : props.size,
          'onUpdate:modelValue': (value: GhostSegmentedControlValue) => {
            emit('update:modelValue', value)
          },
        },
        slots,
      )
  },
})

/** Themed {@link GhostSegmentedControl} wrapper. */
export const GhostSegmentedControl =
  GhostSegmentedControlComponent as GhostThemedComponent<
    typeof GhostSegmentedControlComponent,
    typeof GhostUnstyledSegmentedControl
  >

export type { GhostSegmentedControlExposed }
