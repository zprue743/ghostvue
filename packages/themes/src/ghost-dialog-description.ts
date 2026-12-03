import { defineComponent, h, ref, type PropType } from 'vue'

import {
  GhostDialogDescription as GhostUnstyledDialogDescription,
  type GhostDialogDescriptionElement,
  type GhostDialogDescriptionExposed,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostDialogDescriptionComponent = defineComponent({
  name: 'GhostDialogDescription',
  inheritAttrs: false,
  props: {
    as: {
      type: [
        String,
        Object,
        Function,
      ] as PropType<GhostDialogDescriptionElement>,
      default: 'p',
    },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostDialogDescriptionExposed | null>(null)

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
    } satisfies GhostDialogDescriptionExposed)

    return () =>
      h(
        GhostUnstyledDialogDescription,
        {
          ...attrs,
          class: ['ghost-dialog-description', attrs.class],
          ref: inner,
          as: props.as,
        },
        slots,
      )
  },
})

/** Themed {@link GhostDialogDescription} wrapper. */
export const GhostDialogDescription =
  GhostDialogDescriptionComponent as GhostThemedComponent<
    typeof GhostDialogDescriptionComponent,
    typeof GhostUnstyledDialogDescription
  >

export type { GhostDialogDescriptionElement, GhostDialogDescriptionExposed }
