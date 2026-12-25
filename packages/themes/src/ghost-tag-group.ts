import { defineComponent, h, useTemplateRef } from 'vue'

import {
  GhostTagGroup as GhostUnstyledTagGroup,
  type GhostTagGroupExposed,
  type GhostTagGroupProps,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostTagGroupComponent = defineComponent({
  name: 'GhostTagGroup',
  inheritAttrs: false,
  setup(_props, { attrs, expose, slots }) {
    const inner = useTemplateRef<GhostTagGroupExposed>('inner')
    expose({
      get element() {
        return inner.value?.element ?? null
      },
    } satisfies GhostTagGroupExposed)

    return () =>
      h(
        GhostUnstyledTagGroup,
        { ...attrs, ref: 'inner', 'data-themed': '' },
        slots,
      )
  },
})

/** Themed list that wraps its tags. */
export const GhostTagGroup = GhostTagGroupComponent as GhostThemedComponent<
  typeof GhostTagGroupComponent,
  typeof GhostUnstyledTagGroup
>

export type { GhostTagGroupExposed, GhostTagGroupProps }
