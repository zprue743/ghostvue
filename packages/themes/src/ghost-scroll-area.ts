import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostScrollArea as GhostUnstyledScrollArea,
  type GhostScrollAreaExposed,
  type GhostScrollAreaOrientation,
  type GhostScrollAreaOverflowType,
  type GhostScrollAreaScrollToBottomOptions,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostScrollAreaComponent = defineComponent({
  name: 'GhostScrollArea',
  inheritAttrs: false,
  props: {
    as: { type: String as PropType<'div'>, default: 'div' },
    label: { type: String, default: undefined },
    orientation: {
      type: String as PropType<GhostScrollAreaOrientation>,
      default: 'vertical',
    },
    type: {
      type: String as PropType<GhostScrollAreaOverflowType>,
      default: 'auto',
    },
    stickToBottom: { type: Boolean, default: false },
    // `default: undefined` keeps an omitted `stuck` uncontrolled instead of
    // Vue's boolean `false` coercion.
    stuck: {
      type: Boolean as PropType<boolean | undefined>,
      default: undefined,
    },
  },
  emits: {
    'update:stuck': (stuck: boolean) => typeof stuck === 'boolean',
  },
  setup(props, { attrs, emit, expose, slots }) {
    const inner = ref<GhostScrollAreaExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element
      },
      scrollToBottom(options?: GhostScrollAreaScrollToBottomOptions) {
        inner.value?.scrollToBottom(options)
      },
    } satisfies GhostScrollAreaExposed)

    return () =>
      h(
        GhostUnstyledScrollArea,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          'data-themed': '',
          ...(props.label ? { label: props.label } : {}),
          orientation: props.orientation,
          type: props.type,
          stickToBottom: props.stickToBottom,
          ...(props.stuck === undefined ? {} : { stuck: props.stuck }),
          'onUpdate:stuck': (stuck: boolean) => {
            emit('update:stuck', stuck)
          },
        },
        slots,
      )
  },
})

/**
 * Themed wrapper: `data-themed` scopes recipes without an extra layout wrapper.
 * Behavior stays on the unstyled primitive; sizing attrs fall through to the root.
 * Forwards `stickToBottom`, `v-model:stuck`, and the exposed handle so the chat
 * recipe has the full surface on the themed component.
 */
export const GhostScrollArea = GhostScrollAreaComponent as GhostThemedComponent<
  typeof GhostScrollAreaComponent,
  typeof GhostUnstyledScrollArea
>

export type {
  GhostScrollAreaExposed,
  GhostScrollAreaOrientation,
  GhostScrollAreaOverflowType,
  GhostScrollAreaScrollToBottomOptions,
}
