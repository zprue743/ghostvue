import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'

import {
  GhostSplitter,
  type GhostSplitterExposed,
} from '../../packages/themes/src/ghost-splitter'
import { GhostSplitterHandle } from '../../packages/themes/src/ghost-splitter-handle'
import { GhostSplitterPanel } from '../../packages/themes/src/ghost-splitter-panel'

describe('themed GhostSplitter', () => {
  it('forwards props, attributes, events and elements to the headless parts', async () => {
    const onResizeEnd = vi.fn()
    const wrapper = mount(GhostSplitter, {
      attrs: { class: 'mine', defaultSize: 30, collapsible: '', onResizeEnd },
      slots: {
        default: () => [
          h(GhostSplitterPanel, { side: 'start', class: 'files' }, () => 'A'),
          h(GhostSplitterHandle, { 'aria-label': 'Files width' }),
          h(GhostSplitterPanel, { side: 'end' }, () => 'B'),
        ],
      },
    })
    await nextTick()
    const root = wrapper.get('.ghost-themed-scope > .ghost-splitter')
    expect(root.classes()).toContain('mine')
    expect((wrapper.vm as unknown as GhostSplitterExposed).element).toBe(
      root.element,
    )
    const panel = wrapper.getComponent(GhostSplitterPanel)
    expect(panel.classes().sort()).toEqual(['files', 'ghost-splitter-panel'])
    expect((panel.vm as unknown as GhostSplitterExposed).element).toBe(
      panel.element,
    )
    const handle = wrapper.getComponent(GhostSplitterHandle)
    expect((handle.vm as unknown as GhostSplitterExposed).element).toBe(
      handle.element,
    )
    expect(handle.attributes('aria-valuenow')).toBe('30')
    await handle.trigger('keydown', { key: 'Enter' })
    expect(onResizeEnd).toHaveBeenCalledWith({ size: 30, collapsed: true })
    expect(panel.attributes('data-state')).toBe('collapsed')
  })

  it('becomes two blocks with unsplit', async () => {
    const wrapper = mount(GhostSplitter, {
      attrs: { unsplit: '' },
      slots: {
        default: () => [
          h(GhostSplitterPanel, { side: 'start' }, () => 'A'),
          h(GhostSplitterHandle, { 'aria-label': 'Files width' }),
          h(GhostSplitterPanel, { side: 'end' }, () => 'B'),
        ],
      },
    })
    await nextTick()
    expect(wrapper.get('[role=separator]').attributes('style')).toMatch(
      /display: none;$/,
    )
    for (const panel of wrapper.findAll('[data-part=panel]')) {
      expect(panel.attributes('data-unsplit')).toBe('')
    }
  })
})
