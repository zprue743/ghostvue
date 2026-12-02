import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'

import type {
  GhostChatMessageStatus,
  UseGhostChatMessageOptions,
} from './ghost-chat-message'
import { useGhostChatMessage } from './use-ghost-chat-message'

function run(options: UseGhostChatMessageOptions = {}) {
  let result: ReturnType<typeof useGhostChatMessage> | undefined
  mount(
    defineComponent({
      setup() {
        result = useGhostChatMessage(options)
        return () => h('div')
      },
    }),
  )
  if (!result) throw new Error('composable did not run')
  return result
}

describe('useGhostChatMessage', () => {
  it('defaults to a complete start-side message without a name', () => {
    const { rootProps } = run()
    expect(rootProps.value).toEqual({
      class: 'ghost-chat-message',
      'data-part': 'root',
      'data-side': 'start',
      'data-status': 'complete',
    })
  })

  it.each<GhostChatMessageStatus>(['complete', 'typing', 'streaming'])(
    'reflects %s status without aria-busy',
    (status) => {
      const { rootProps } = run({ status })
      expect(rootProps.value['data-status']).toBe(status)
      expect(rootProps.value).not.toHaveProperty('aria-busy')
    },
  )

  it('names the root by the header id only while a header is rendered', () => {
    const hasHeader = ref(false)
    const { rootProps, headerProps } = run({ hasHeader })
    expect(rootProps.value['aria-labelledby']).toBeUndefined()

    hasHeader.value = true
    expect(rootProps.value['aria-labelledby']).toBe(headerProps.value.id)
    expect(headerProps.value.id).toMatch(/^ghost-chat-message-header-/)
  })

  it('tracks side changes and returns part props', () => {
    const side = ref<'start' | 'end'>('end')
    const { rootProps, avatarProps, bubbleProps, footerProps, typingProps } =
      run({ side })
    expect(rootProps.value['data-side']).toBe('end')
    side.value = 'start'
    expect(rootProps.value['data-side']).toBe('start')
    expect(avatarProps['data-part']).toBe('avatar')
    expect(bubbleProps['data-part']).toBe('bubble')
    expect(footerProps['data-part']).toBe('footer')
    expect(typingProps['data-part']).toBe('typing')
  })
})
