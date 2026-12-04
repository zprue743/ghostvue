import { defineComponent, h, type PropType } from 'vue'

import {
  GhostChatMessage as GhostUnstyledChatMessage,
  type GhostChatMessageSide,
  type GhostChatMessageStatus,
} from '@ghostvue/vue'

import type { GhostThemedComponent } from './themed-component'

const GhostChatMessageComponent = defineComponent({
  name: 'GhostChatMessage',
  inheritAttrs: false,
  props: {
    side: {
      type: String as PropType<GhostChatMessageSide>,
      default: 'start',
    },
    status: {
      type: String as PropType<GhostChatMessageStatus>,
      default: 'complete',
    },
    typingLabel: { type: String, default: 'Typing' },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        GhostUnstyledChatMessage,
        {
          ...attrs,
          side: props.side,
          status: props.status,
          typingLabel: props.typingLabel,
          'data-themed': '',
        },
        slots,
      )
  },
})

/**
 * Themed wrapper: `data-themed` scopes the recipe on the `<article>` root
 * itself, so the component's `$el` stays the message root and a list item can
 * hold it directly. Behavior and part order stay on the unstyled primitive.
 */
export const GhostChatMessage =
  GhostChatMessageComponent as GhostThemedComponent<
    typeof GhostChatMessageComponent,
    typeof GhostUnstyledChatMessage
  >

export type { GhostChatMessageSide, GhostChatMessageStatus }
