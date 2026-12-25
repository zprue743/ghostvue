import { defineComponent, type PropType } from 'vue'

import { GhostIcon as GhostUnstyledIcon } from '@ghostvue/vue'

import { useThemedScopeWrapper } from './themed-scope-wrapper'
import type { GhostThemedComponent } from './themed-component'

const GhostIconComponent = defineComponent({
  name: 'GhostIcon',
  inheritAttrs: false,
  props: {
    path: {
      type: [String, Array] as PropType<string | readonly string[]>,
      default: () => [],
    },
    viewBox: { type: String, default: '0 0 24 24' },
    filled: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const themedScope = useThemedScopeWrapper('contents')
    return () => themedScope(GhostUnstyledIcon, { ...props }, slots)
  },
})

/**
 * Themed wrapper: instance-scoped CSS sizes the icon from the text around it.
 * Behavior stays on the unstyled primitive; native attrs fall through.
 */
export const GhostIcon = GhostIconComponent as GhostThemedComponent<
  typeof GhostIconComponent,
  typeof GhostUnstyledIcon
>
