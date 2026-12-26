import { mount } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  GhostCodeBlock,
  type GhostCodeBlockExposed,
} from '../../packages/themes/src/ghost-code-block'
import { GhostCodeLines } from '../../packages/vue/src/index'

const code = 'a\nb\nc\nd\n'

afterEach(() => {
  Reflect.deleteProperty(navigator, 'clipboard')
})

describe('themed GhostCodeBlock', () => {
  it('wraps the headless root in a block themed scope and forwards attrs', () => {
    const wrapper = mount(GhostCodeBlock, {
      props: { code, title: 'notes.txt', language: 'txt' },
      attrs: { class: 'sample', 'data-testid': 'sample' },
    })
    const root = wrapper.get(
      'div.ghost-themed-scope > div.ghost-code-block[data-part="root"]',
    )
    expect(root.classes()).toEqual(['ghost-code-block', 'sample'])
    expect(root.attributes('data-testid')).toBe('sample')
    expect(root.attributes('data-language')).toBe('txt')
    expect(wrapper.get('[data-part="copy"]').attributes('aria-label')).toBe(
      'Copy notes.txt',
    )
    wrapper.unmount()
  })

  it('forwards wrap and gives its text to GhostCodeLines', async () => {
    const wrapper = mount(GhostCodeBlock, {
      props: { code, wrap: true },
      slots: { default: () => h(GhostCodeLines, { startLine: 7 }) },
    })
    expect(wrapper.get('[data-part="root"]').attributes('data-wrap')).toBe('')
    expect(wrapper.get('[data-part="code"]').element.textContent).toBe(
      '7 a\n8 b\n9 c\n10 d',
    )
    await wrapper.setProps({ wrap: false })
    expect(wrapper.get('[data-part="root"]').attributes()).not.toHaveProperty(
      'data-wrap',
    )
    wrapper.unmount()
  })

  it('stays uncontrolled without expanded and reads defaultExpanded', async () => {
    const wrapper = mount(GhostCodeBlock, {
      props: { code, foldLines: 2, defaultExpanded: true },
    })
    const root = wrapper.get('[data-part="root"]')
    expect(root.attributes('data-fold')).toBe('expanded')
    await wrapper.get('[data-part="fold-toggle"]').trigger('click')
    expect(root.attributes('data-fold')).toBe('collapsed')
    expect(wrapper.emitted('update:expanded')).toEqual([[false]])
    wrapper.unmount()
  })

  it('forwards controlled expanded, copySettled, slots and the exposed copy', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(() =>
      Promise.resolve(),
    )
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    const wrapper = mount(GhostCodeBlock, {
      props: { code, foldLines: 2, expanded: false, copyText: 'abcd' },
      slots: {
        default: () => h('em', 'highlighted'),
        copy: ({ state }: { state: string }) => h('i', { 'data-s': state }),
      },
    })
    await wrapper.get('[data-part="fold-toggle"]').trigger('click')
    expect(wrapper.emitted('update:expanded')).toEqual([[true]])
    expect(wrapper.get('[data-part="root"]').attributes('data-fold')).toBe(
      'collapsed',
    )
    expect(wrapper.get('[data-part="code"] em').text()).toBe('highlighted')

    const exposed = wrapper.vm as unknown as GhostCodeBlockExposed
    expect(exposed.element).toBe(wrapper.get('[data-part="root"]').element)
    await expect(exposed.copy()).resolves.toBe(true)
    await nextTick()
    expect(writeText).toHaveBeenCalledWith('abcd')
    expect(wrapper.emitted('copySettled')).toEqual([
      [{ text: 'abcd', ok: true }],
    ])
    expect(wrapper.get('[data-part="copy"] i').attributes('data-s')).toBe(
      'copied',
    )
    wrapper.unmount()
  })
})
