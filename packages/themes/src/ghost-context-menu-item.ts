import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostContextMenuItem as GhostUnstyledContextMenuItem,
  type GhostContextMenuItemElement,
  type GhostContextMenuItemExposed,
} from '@ghostvue/vue'

import type { GhostThemedPolymorphicComponent } from './themed-component'

/** Color of the text. `danger` is for an item that deletes or cannot be undone. Omitting it selects `neutral`. */
export type GhostContextMenuItemTone = 'neutral' | 'danger'

const GhostContextMenuItemComponent = defineComponent({
  name: 'GhostContextMenuItem',
  inheritAttrs: false,
  props: {
    as: {
      type: [String, Object, Function] as PropType<GhostContextMenuItemElement>,
      default: 'div',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    tone: {
      type: String as PropType<GhostContextMenuItemTone>,
      default: 'neutral',
    },
  },
  emits: {
    select: (event: Event) => event instanceof Event,
  },
  setup(props, { attrs, slots, emit, expose }) {
    const inner = ref<GhostContextMenuItemExposed | null>(null)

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
    } satisfies GhostContextMenuItemExposed)

    return () =>
      h(
        GhostUnstyledContextMenuItem,
        {
          ...attrs,
          ref: inner,
          as: props.as,
          disabled: props.disabled,
          // Always a key: Vue does not see the first attribute that is added to
          // an item without any, so a later change of `tone` would be lost.
          'data-tone': props.tone === 'danger' ? 'danger' : attrs['data-tone'],
          onSelect: (event: Event) => {
            emit('select', event)
          },
        },
        slots,
      )
  },
})

/** Themed {@link GhostContextMenuItem} wrapper. */
export const GhostContextMenuItem =
  GhostContextMenuItemComponent as GhostThemedPolymorphicComponent<
    typeof GhostContextMenuItemComponent,
    GhostContextMenuItemElement,
    'div'
  >

export type { GhostContextMenuItemElement, GhostContextMenuItemExposed }
