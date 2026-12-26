import { computed, toValue, type ComputedRef } from 'vue'

import type {
  GhostChatMessageSide,
  GhostChatMessageStatus,
  UseGhostChatMessageOptions,
} from './ghost-chat-message'
import { useGhostId } from './use-ghost-id'

export interface GhostChatMessageRootProps {
  class: 'ghost-chat-message'
  'data-part': 'root'
  'data-side': GhostChatMessageSide
  'data-status': GhostChatMessageStatus
  /** The header part's id while a header is rendered (CM4). */
  'aria-labelledby'?: string
}

export interface GhostChatMessagePartProps<
  Part extends 'avatar' | 'bubble' | 'footer' | 'typing',
> {
  'data-part': Part
}

export interface GhostChatMessageHeaderProps {
  'data-part': 'header'
  id: string
}

/**
 * One message in a conversation: side, arrival status, and part structure.
 *
 * The composable owns no browser work, so server and client markup match.
 * The root is an `<article>` named by its header; there is deliberately no
 * `aria-busy` in any status, because some screen readers drop busy subtrees
 * from their browse buffer and would hide the typing label and partial reply.
 */
export function useGhostChatMessage(options: UseGhostChatMessageOptions = {}): {
  side: ComputedRef<GhostChatMessageSide>
  status: ComputedRef<GhostChatMessageStatus>
  /** Id for the header, which names the message. */
  headerId: ComputedRef<string>
  /** Attributes and listeners for the root element. */
  rootProps: ComputedRef<GhostChatMessageRootProps>
  /** Attributes for the avatar element. */
  avatarProps: GhostChatMessagePartProps<'avatar'>
  /** Attributes for the header element. */
  headerProps: ComputedRef<GhostChatMessageHeaderProps>
  /** Attributes for the bubble element. */
  bubbleProps: GhostChatMessagePartProps<'bubble'>
  /** Attributes for the footer element. */
  footerProps: GhostChatMessagePartProps<'footer'>
  /** Attributes for the typing indicator. */
  typingProps: GhostChatMessagePartProps<'typing'>
} {
  const side = computed(
    (): GhostChatMessageSide => toValue(options.side) ?? 'start',
  )
  const status = computed(
    (): GhostChatMessageStatus => toValue(options.status) ?? 'complete',
  )
  const headerId = useGhostId('ghost-chat-message-header')

  const rootProps = computed((): GhostChatMessageRootProps => {
    const props: GhostChatMessageRootProps = {
      class: 'ghost-chat-message',
      'data-part': 'root',
      'data-side': side.value,
      'data-status': status.value,
    }
    if (toValue(options.hasHeader)) {
      props['aria-labelledby'] = headerId.value
    }
    return props
  })

  const headerProps = computed((): GhostChatMessageHeaderProps => ({
    'data-part': 'header',
    id: headerId.value,
  }))

  return {
    side,
    status,
    headerId,
    rootProps,
    avatarProps: { 'data-part': 'avatar' },
    headerProps,
    bubbleProps: { 'data-part': 'bubble' },
    footerProps: { 'data-part': 'footer' },
    typingProps: { 'data-part': 'typing' },
  }
}
