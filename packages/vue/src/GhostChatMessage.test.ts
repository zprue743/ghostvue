import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostChatMessageStatus } from './ghost-chat-message'
import GhostChatMessage from './GhostChatMessage.vue'

function parts(root: Element): (string | null)[] {
  return [...root.children].map((child) => child.getAttribute('data-part'))
}

describe('GhostChatMessage', () => {
  it('renders an article with only the bubble when no slots are named', () => {
    const wrapper = mount(GhostChatMessage, {
      slots: { default: () => 'Hello' },
    })
    const root = wrapper.get('article').element
    expect(root.tagName).toBe('ARTICLE')
    expect(root.className).toBe('ghost-chat-message')
    expect(root.getAttribute('data-part')).toBe('root')
    expect(root.getAttribute('data-side')).toBe('start')
    expect(root.getAttribute('data-status')).toBe('complete')
    expect(root.hasAttribute('aria-labelledby')).toBe(false)
    expect(root.hasAttribute('aria-busy')).toBe(false)
    expect(parts(root)).toEqual(['bubble'])
    expect(wrapper.get('[data-part="bubble"]').text()).toBe('Hello')
  })

  it('renders parts in avatar, header, bubble, footer order and is named by the header', () => {
    const wrapper = mount(GhostChatMessage, {
      props: { side: 'end' },
      slots: {
        footer: () => 'Delivered',
        default: () => 'On it.',
        header: () => 'Ada, 10:42',
        avatar: () => h('span', { 'aria-hidden': 'true' }, 'AL'),
      },
    })
    const root = wrapper.get('article').element
    expect(parts(root)).toEqual(['avatar', 'header', 'bubble', 'footer'])
    expect(root.getAttribute('data-side')).toBe('end')
    const header = wrapper.get('[data-part="header"]')
    expect(header.attributes('id')).toBeTruthy()
    expect(root.getAttribute('aria-labelledby')).toBe(header.attributes('id'))
  })

  it('renders the typing indicator instead of the default slot', () => {
    const wrapper = mount(GhostChatMessage, {
      props: { status: 'typing', typingLabel: 'Ada is typing' },
      slots: { default: () => 'Hidden content' },
    })
    const bubble = wrapper.get('[data-part="bubble"]')
    expect(bubble.text()).toBe('Ada is typing')
    const typing = bubble.get('[data-part="typing"]')
    const dots = typing.findAll('[data-part="typing-dot"]')
    expect(dots).toHaveLength(3)
    for (const dot of dots) {
      expect(dot.attributes('aria-hidden')).toBe('true')
    }
    expect(typing.attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.text()).not.toContain('Hidden content')
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
  })

  it('uses the default typing label', () => {
    const wrapper = mount(GhostChatMessage, { props: { status: 'typing' } })
    expect(wrapper.get('[data-part="typing"]').text()).toBe('Typing')
  })

  it('keeps the same root element from typing through streaming to complete', async () => {
    const status = ref<GhostChatMessageStatus>('typing')
    const text = ref('')
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostChatMessage, { status: status.value }, () => text.value),
      }),
    )
    const root = wrapper.get('article').element
    expect(root.getAttribute('data-status')).toBe('typing')

    status.value = 'streaming'
    text.value = 'The standup'
    await nextTick()
    expect(wrapper.get('article').element).toBe(root)
    expect(root.getAttribute('data-status')).toBe('streaming')
    expect(wrapper.get('[data-part="bubble"]').text()).toBe('The standup')
    expect(root.querySelector('[data-part="typing"]')).toBeNull()

    status.value = 'complete'
    text.value = 'The standup starts at nine.'
    await nextTick()
    expect(wrapper.get('article').element).toBe(root)
    expect(root.getAttribute('data-status')).toBe('complete')
    expect(root.hasAttribute('aria-busy')).toBe(false)
  })

  it('names the same article when a header comes and goes independently of the reply', async () => {
    const grouped = ref(true)
    const wrapper = mount(() =>
      h(
        GhostChatMessage,
        {},
        {
          default: () => 'Release notes',
          ...(grouped.value ? {} : { header: () => 'Tideline' }),
        },
      ),
    )
    const article = wrapper.get('article').element
    expect(article.hasAttribute('aria-labelledby')).toBe(false)

    grouped.value = false
    await nextTick()
    const id = wrapper.get('[data-part="header"]').attributes('id')
    expect(id).toBeTruthy()
    expect(article.getAttribute('aria-labelledby')).toBe(id)

    grouped.value = true
    await nextTick()
    expect(wrapper.get('article').element).toBe(article)
    expect(article.hasAttribute('aria-labelledby')).toBe(false)
    expect(article.querySelector('[data-part="header"]')).toBeNull()
  })

  it('lets a consumer aria-label or aria-labelledby replace the default name', () => {
    const labelled = mount(GhostChatMessage, {
      attrs: { 'aria-label': 'Message from Ada' },
      slots: { header: () => 'Ada', default: () => 'Hi' },
    })
    expect(labelled.attributes('aria-label')).toBe('Message from Ada')
    expect(labelled.attributes('aria-labelledby')).toBeUndefined()

    const labelledBy = mount(GhostChatMessage, {
      attrs: { 'aria-labelledby': 'custom-name' },
      slots: { header: () => 'Ada', default: () => 'Hi' },
    })
    expect(labelledBy.attributes('aria-labelledby')).toBe('custom-name')
  })

  it('forwards attributes and merges classes on the root', () => {
    const wrapper = mount(GhostChatMessage, {
      attrs: {
        id: 'message-7',
        class: 'my-message',
        lang: 'fr',
        'data-testid': 'message',
        style: 'margin: 0',
      },
      slots: { default: () => 'Bonjour' },
    })
    expect(wrapper.attributes('id')).toBe('message-7')
    expect(wrapper.attributes('lang')).toBe('fr')
    expect(wrapper.attributes('data-testid')).toBe('message')
    expect(wrapper.classes()).toEqual(['my-message', 'ghost-chat-message'])
    expect(wrapper.attributes('style')).toContain('margin: 0')
    expect(wrapper.attributes('data-part')).toBe('root')
  })

  it('renders deterministic SSR markup with the header id the client uses', async () => {
    const html = await renderToString(
      h(
        GhostChatMessage,
        { status: 'streaming' },
        { header: () => 'Ada', default: () => 'Partial' },
      ),
    )
    expect(html).toContain('<article')
    expect(html).toContain('data-status="streaming"')
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toContain(`id="${id ?? ''}"`)
    expect(html).not.toContain('aria-busy')
  })
})
