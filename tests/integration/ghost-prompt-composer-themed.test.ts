import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostPromptComposer,
  GhostPromptComposerInput,
  GhostPromptComposerStop,
  GhostPromptComposerSubmit,
  type GhostPromptComposerExposed,
  type GhostPromptComposerSlotProps,
  type GhostPromptComposerStopExposed,
  type GhostPromptComposerSubmitExposed,
} from '../../packages/themes/src/index'

describe('themed GhostPromptComposer', () => {
  it('forwards props, events, slots, attributes and refs', async () => {
    const composer = ref<GhostPromptComposerExposed | null>(null)
    const stopping = ref<GhostPromptComposerStopExposed | null>(null)
    const sending = ref<GhostPromptComposerSubmitExposed | null>(null)
    const busy = ref(false)
    const log = vi.fn()
    const picture = new File(['x'], 'a.png', { type: 'image/png' })
    const wrapper = mount(
      () =>
        h(
          GhostPromptComposer,
          {
            ref: composer,
            class: 'mine',
            defaultValue: 'hello',
            attachments: true,
            accept: 'image/*',
            busy: busy.value,
            messages: { send: 'Ask' },
            'onUpdate:modelValue': (text: string) => {
              log('text', text)
            },
            'onUpdate:files': (files: File[]) => {
              log('files', files)
            },
            onSend: (draft) => {
              log('send', draft)
            },
            onStop: () => {
              log('stop')
            },
            onReject: (rejections) => {
              log('reject', rejections.length)
            },
          },
          {
            default: ({ canSend, entries }: GhostPromptComposerSlotProps) => [
              h(GhostPromptComposerInput, { 'aria-label': 'Message' }),
              h('output', `${String(canSend)} ${String(entries.length)}`),
              h(GhostPromptComposerStop, { ref: stopping }),
              h(GhostPromptComposerSubmit, { ref: sending }),
            ],
          },
        ),
      { attachTo: document.body },
    )
    const form = wrapper.get('form')
    expect(form.classes()).toEqual(['mine', 'ghost-prompt-composer'])
    expect(form.attributes('data-themed')).toBe('')
    expect(composer.value?.element).toBe(form.element)
    expect(wrapper.get('output').text()).toBe('true 0')

    const area = wrapper.get('textarea')
    composer.value?.focus()
    expect(document.activeElement).toBe(area.element)
    const paste = new Event('paste', { cancelable: true })
    Object.defineProperty(paste, 'clipboardData', {
      value: {
        files: [picture, new File([''], 'b.txt')],
        getData: () => '',
      },
    })
    area.element.dispatchEvent(paste)
    await nextTick()
    expect(wrapper.get('output').text()).toBe('true 1')

    const send = wrapper.get('[data-part="submit"]')
    expect(send.text()).toBe('Ask')
    expect(sending.value?.element).toBe(send.element)
    await send.trigger('click')
    busy.value = true
    await nextTick()
    const stop = wrapper.get('[data-part="stop"]')
    expect(stop.attributes('data-variant')).toBe('outline')
    expect(stop.attributes('data-tone')).toBe('neutral')
    expect(stopping.value?.element).toBe(stop.element)
    await stop.trigger('click')
    expect(log.mock.calls).toEqual([
      ['files', [picture]],
      ['reject', 1],
      ['text', ''],
      ['files', []],
      ['send', { text: 'hello', files: [picture] }],
      ['stop'],
    ])
    wrapper.unmount()
  })
})
