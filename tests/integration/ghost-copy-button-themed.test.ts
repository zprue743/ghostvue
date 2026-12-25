import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'

import {
  GhostCopyButton,
  type GhostCopyButtonExposed,
} from '../../packages/themes/src/ghost-copy-button'

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('themed GhostCopyButton', () => {
  it('has the button recipe hooks, with outline as the default variant', async () => {
    const wrapper = mount(GhostCopyButton, {
      props: { text: 'a' },
      attrs: { class: 'mine', id: 'copy' },
    })
    const button = wrapper.get('span.ghost-themed-scope > button')
    expect(button.classes().sort()).toEqual([
      'ghost-button',
      'ghost-copy-button',
      'mine',
    ])
    expect(button.attributes('id')).toBe('copy')
    expect(button.attributes('data-variant')).toBe('outline')
    for (const name of ['tone', 'size', 'block', 'icon-only']) {
      expect(button.attributes(`data-${name}`)).toBeUndefined()
    }
    await wrapper.setProps({
      variant: 'solid',
      tone: 'danger',
      size: 'sm',
      block: true,
    })
    expect(button.attributes('data-variant')).toBeUndefined()
    expect(button.attributes()).toMatchObject({
      'data-tone': 'danger',
      'data-size': 'sm',
      'data-block': '',
    })
    wrapper.unmount()
  })

  it('forwards the event, the slot and the exposed members', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    const wrapper = mount(GhostCopyButton, {
      props: { text: () => 'built' },
      slots: {
        default: ({ state }: { state: string }) => h('i', { 'data-s': state }),
      },
      attachTo: document.body,
    })
    const exposed = wrapper.vm as unknown as GhostCopyButtonExposed
    expect(exposed.element).toBe(wrapper.get('button').element)
    exposed.focus()
    expect(document.activeElement).toBe(exposed.element)
    exposed.blur()
    await expect(exposed.copy()).resolves.toBe(true)
    await flushPromises()
    expect(writeText).toHaveBeenCalledWith('built')
    expect(wrapper.get('i').attributes('data-s')).toBe('copied')
    expect(wrapper.emitted('copySettled')).toEqual([
      [{ text: 'built', ok: true }],
    ])
    wrapper.unmount()
    expect(exposed.element).toBeNull()
  })

  it('reports an icon-only button without a name instead of calling it "Copy"', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const named = mount(GhostCopyButton, {
      props: { text: 'a', iconOnly: true },
      attrs: { 'aria-label': 'Copy key' },
      attachTo: document.body,
    })
    await flushPromises()
    expect(named.get('button').text()).toBe('')
    expect(warn).not.toHaveBeenCalled()
    named.unmount()

    const unnamed = mount(GhostCopyButton, {
      props: { text: 'a', iconOnly: true },
      attachTo: document.body,
    })
    await flushPromises()
    expect(warn.mock.calls.flat().join(' ')).toContain('GHOST161')
    unnamed.unmount()
  })
})
