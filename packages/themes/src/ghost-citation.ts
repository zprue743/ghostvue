import {
  defineComponent,
  h,
  shallowRef,
  type PropType,
  type SlotsType,
} from 'vue'

import {
  GhostCitation as GhostUnstyledCitation,
  type GhostCitationExposed,
  type GhostCitationMessages,
  type GhostCitationProps,
  type GhostCitationSlots,
  type GhostCitationSource,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostCitationComponent = defineComponent({
  name: 'GhostCitation',
  inheritAttrs: false,
  props: {
    index: { type: [Number, String], required: true },
    href: { type: String, required: true },
    title: { type: String as PropType<string | undefined>, default: undefined },
    description: {
      type: String as PropType<string | undefined>,
      default: undefined,
    },
    messages: {
      type: Object as PropType<Partial<GhostCitationMessages>>,
      default: () => ({}),
    },
  },
  slots: Object as SlotsType<{
    default: GhostCitationSource
    preview: GhostCitationSource & { description: string | undefined }
  }>,
  setup(props, { attrs, expose, slots }) {
    const inner = shallowRef<GhostCitationExposed | null>(null)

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
    } satisfies GhostCitationExposed)

    return () =>
      h(
        GhostUnstyledCitation,
        { ...attrs, ...props, ref: inner, 'data-themed': '' },
        slots,
      )
  },
})

/**
 * Themed citation marker: small, raised without changing the line height, with
 * a preview on the hover card's surface. Same API as the headless component;
 * `data-themed` on the link scopes the recipe, so there is no wrapper element.
 */
export const GhostCitation = GhostCitationComponent as GhostThemedComponent<
  typeof GhostCitationComponent,
  typeof GhostUnstyledCitation
>

export type {
  GhostCitationExposed,
  GhostCitationMessages,
  GhostCitationProps,
  GhostCitationSlots,
  GhostCitationSource,
}
