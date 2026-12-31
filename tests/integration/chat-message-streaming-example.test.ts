import { mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import type { ComponentPublicInstance } from 'vue'

import StreamingChat from '../../examples/chat-message/streaming-chat.vue'
import Assistant from '../../examples/prompt-composer/assistant.vue'
import TextOnly from '../../examples/prompt-composer/text-only.vue'

afterEach(() => {
  vi.useRealTimers()
})

it.each([
  {
    example: 'chat-message/streaming-chat',
    component: StreamingChat,
    during: 'Thanks for the details',
    end: 'Reply here if the export still fails',
    delay: 3500,
  },
  {
    example: 'prompt-composer/assistant',
    component: Assistant,
    during: 'Six of 12,000',
    end: '1% alert threshold',
    delay: 1200,
  },
  {
    example: 'prompt-composer/text-only',
    component: TextOnly,
    during: 'Low tide is at 14:20 today',
    end: '15:15 at the latest.',
    delay: 750,
  },
])(
  '$example updates just the arriving reply, leaving all earlier articles idle',
  async ({ component, during, end, delay }) => {
    vi.useFakeTimers()
    const history = new Set<Element>()
    const updated: Element[] = []
    const wrapper = mount(component, {
      global: {
        mixins: [
          {
            // DOM equality alone misses a render that produced the same text.
            updated(this: ComponentPublicInstance) {
              const root: unknown = this.$el
              if (root instanceof Element && history.has(root))
                updated.push(root)
            },
          },
        ],
      },
    })

    try {
      const articles = () => wrapper.findAll('article')
      for (const article of articles()) history.add(article.element)
      expect(history.size).toBeGreaterThan(0)
      await wrapper.get('textarea').setValue('Check the connection')
      await wrapper.get('form').trigger('submit')
      if (component === Assistant) {
        await vi.advanceTimersByTimeAsync(2200)
        await wrapper.get('[data-part="approve"]').trigger('click')
      }
      await vi.advanceTimersByTimeAsync(delay)
      const reply = articles().at(-1)
      expect(reply?.attributes('data-status')).toBe('streaming')
      expect(reply?.text()).toContain(during)
      await vi.advanceTimersByTimeAsync(12000)
      expect(reply?.attributes('data-status')).toBe('complete')
      expect(reply?.text()).toContain(end)
      expect(articles()).toHaveLength(history.size + 2)
      for (const article of articles().slice(0, history.size)) {
        expect(history.has(article.element)).toBe(true)
      }
      expect(updated).toHaveLength(0)
    } finally {
      wrapper.unmount()
    }
  },
)

it('groups a burst, discards pending words on Stop and flushes the next answer in full', async () => {
  vi.useFakeTimers()
  // Drive network callbacks independently of the display clock. Multiple
  // chunks can arrive before a long conversation has time to paint again.
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0)
  const wrapper = mount(Assistant)
  const begin = async () => {
    await wrapper.get('textarea').setValue('Read the request metrics')
    await wrapper.get('form').trigger('submit')
    await vi.advanceTimersByTimeAsync(2200)
    await wrapper.get('[data-part="approve"]').trigger('click')
    await vi.advanceTimersByTimeAsync(1100)
    return wrapper.get('li:last-child > article')
  }

  try {
    const first = await begin()
    expect(first.get('p').text()).toBe('Six')
    clock.mockReturnValue(55)
    await vi.advanceTimersByTimeAsync(200)
    const visible = first.get('p').text()
    expect(visible).toContain('Six of 12,000 requests')
    await wrapper.get('[data-part="stop"]').trigger('click')
    expect(first.text()).toContain('Stopped')

    const second = await begin()
    expect(second.get('p').text()).toBe('Six')
    await vi.advanceTimersByTimeAsync(3000)
    expect(second.attributes('data-status')).toBe('complete')
    expect(second.get('p').text()).toContain(
      'Six of 12,000 requests failed since the rollout. The error rate is 0.05%, well below the 1% alert threshold.',
    )
    expect(second.get('p a').attributes('href')).toBe(
      'https://tideline.example/checkout-api/traffic',
    )
    expect(first.find('p a').exists()).toBe(false)
    expect(first.get('p').text()).toBe(visible)
  } finally {
    wrapper.unmount()
    clock.mockRestore()
  }
})
