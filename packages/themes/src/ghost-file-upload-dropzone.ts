import { defineComponent, h, ref } from 'vue'

import {
  GhostFileUploadDropzone as GhostUnstyledFileUploadDropzone,
  type GhostFileUploadDropzoneExposed,
  type GhostFileUploadDropzoneSlotProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostFileUploadDropzoneComponent = defineComponent({
  name: 'GhostFileUploadDropzone',
  inheritAttrs: false,
  props: {
    clickToOpen: { type: Boolean, default: true },
  },
  setup(props, { attrs, slots, expose }) {
    const inner = ref<GhostFileUploadDropzoneExposed | null>(null)

    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostFileUploadDropzoneExposed)

    return () =>
      h(
        GhostUnstyledFileUploadDropzone,
        {
          ...attrs,
          ref: inner,
          clickToOpen: props.clickToOpen,
          'data-themed': '',
        },
        slots as {
          default?: (slotProps: GhostFileUploadDropzoneSlotProps) => unknown
        },
      )
  },
})

/**
 * Themed {@link GhostFileUploadDropzone} wrapper. Drag, drop, and click
 * handling stay on the unstyled part; the wrapper only adds `data-themed`.
 */
export const GhostFileUploadDropzone =
  GhostFileUploadDropzoneComponent as GhostThemedComponent<
    typeof GhostFileUploadDropzoneComponent,
    typeof GhostUnstyledFileUploadDropzone
  >

export type { GhostFileUploadDropzoneExposed, GhostFileUploadDropzoneSlotProps }
