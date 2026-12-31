import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'

import {
  GhostDiff,
  type GhostDiffExposed,
  type GhostDiffHunk,
  type GhostDiffLine,
} from '../../packages/themes/src/ghost-diff'
import { GhostDiffSideBySide } from '../../packages/themes/src/ghost-diff-side-by-side'

describe('themed GhostDiff', () => {
  it('wraps the headless root in the block scope and forwards attributes to it', () => {
    const wrapper = mount(GhostDiff, {
      props: { before: 'a\n', after: 'b\n' },
      attrs: { class: 'sample', id: 'diff' },
    })
    const root = wrapper.get(
      'div.ghost-themed-scope > div.ghost-diff[data-part="root"]',
    )
    expect(root.classes()).toEqual(['ghost-diff', 'sample'])
    expect(root.attributes('id')).toBe('diff')
  })

  it('forwards every prop, the slots and the exposed members', async () => {
    const wrapper = mount(GhostDiff, {
      props: {
        before: '1\n2\n3\n',
        after: '1\n2\nx\n',
        title: 'a.ts',
        contextLines: 0,
        beforeStart: 31,
        afterStart: 27,
        wrap: true,
        messages: { skipped: (count: number) => `skipped ${String(count)}` },
      },
      slots: {
        actions: () => h('button', 'Accept'),
        line: ({ line }: { line: GhostDiffLine }) => h('mark', line.text),
        belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
          hunk ? h('p', `Change ${String(hunk.index)}`) : [],
      },
    })
    expect(wrapper.get('[data-part="title"]').text()).toBe('a.ts')
    expect(wrapper.get('[data-part="gap"]').text()).toBe('skipped 2')
    expect(wrapper.get('.ghost-diff').attributes('data-wrap')).toBe('')
    expect(wrapper.findAll('mark').map((mark) => mark.text())).toEqual([
      '3',
      'x',
    ])
    expect(wrapper.get('[data-part="before-line"]').text()).toBe('33')
    expect(wrapper.findAll('[data-part="after-line"]').at(-1)?.text()).toBe(
      '29',
    )
    expect(wrapper.get('button').text()).toBe('Accept')
    expect(wrapper.get('[data-part="below"]').text()).toBe('Change 0')

    const exposed = wrapper.vm as unknown as GhostDiffExposed
    expect(exposed.element).toBe(wrapper.get('.ghost-diff').element)
    expect([exposed.added, exposed.removed]).toEqual([1, 1])
    await wrapper.setProps({ after: '' })
    expect([exposed.added, exposed.removed]).toEqual([0, 3])
  })
})

describe('themed GhostDiffSideBySide', () => {
  it('forwards attributes, every prop, the slots and the exposed members, without a box around the root', async () => {
    const wrapper = mount(GhostDiffSideBySide, {
      props: {
        before: '1\n2\n3\n',
        after: '1\n2\nx\n',
        title: 'a.ts',
        contextLines: 0,
        beforeStart: 31,
        afterStart: 27,
        messages: { skipped: (count: number) => `skipped ${String(count)}` },
      },
      attrs: { class: 'sample', id: 'diff', wrap: false },
      slots: {
        actions: () => h('button', 'Accept'),
        line: ({ line }: { line: GhostDiffLine }) => h('mark', line.text),
        belowLine: ({ hunk }: { hunk: GhostDiffHunk | undefined }) =>
          hunk ? h('p', `Change ${String(hunk.index)}`) : [],
      },
    })
    const root = wrapper.get(
      'span.ghost-themed-scope > div.ghost-diff[data-part="root"]',
    )
    expect(root.classes()).toEqual(['ghost-diff', 'sample'])
    expect(root.attributes()).toMatchObject({
      id: 'diff',
      'data-layout': 'side-by-side',
    })
    expect(root.attributes('wrap')).toBeUndefined()
    expect(wrapper.get('[data-part="title"]').text()).toBe('a.ts')
    expect(wrapper.get('[data-part="gap"]').text()).toBe('skipped 2')
    expect(wrapper.findAll('mark').map((mark) => mark.text())).toEqual([
      '3',
      'x',
    ])
    expect(wrapper.get('[data-part="before-line"]').text()).toBe('33')
    expect(wrapper.findAll('[data-part="after-line"]').at(-1)?.text()).toBe(
      '29',
    )
    expect(wrapper.get('button').text()).toBe('Accept')
    expect(wrapper.get('[data-part="below"]').text()).toBe('Change 0')

    const exposed = wrapper.vm as unknown as GhostDiffExposed
    expect(exposed.element).toBe(root.element)
    expect([exposed.added, exposed.removed]).toEqual([1, 1])

    Object.defineProperty(root.element, 'offsetWidth', { value: 5000 })
    await wrapper.setProps({ minWidth: 5001 })
    await nextTick()
    expect(root.attributes('data-layout')).toBe('one-column')
    await wrapper.setProps({
      before: undefined,
      after: undefined,
      hunks: [
        {
          beforeStart: 1,
          afterStart: 1,
          lines: [{ change: 'added', text: 'y' }],
        },
      ],
      afterLineCount: 4,
    } as never)
    expect(wrapper.get('[data-part="gap"]').text()).toBe('skipped 3')
  })
})
