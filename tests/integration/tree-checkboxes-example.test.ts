import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import Checkboxes from '../../examples/tree/checkboxes.vue'

/*
 * tree/checkboxes: the cascade is code for the reader to copy, so its rules are
 * checked here: which rows a check covers, and what a parent then says.
 */

let wrapper: VueWrapper

beforeEach(() => {
  vi.useFakeTimers()
  wrapper = mount(Checkboxes, { attachTo: document.body })
})

afterEach(() => {
  wrapper.unmount()
  vi.useRealTimers()
})

const item = (value: string) =>
  wrapper.get(`[data-ghost-tree-value="${value}"]`)
const states = (...values: string[]) =>
  values.map((value) => item(value).attributes('aria-checked'))
const activate = (value: string) => item(value).trigger('keydown', { key: ' ' })

async function openReports() {
  expect(item('reports').attributes('aria-busy')).toBeUndefined()
  await item('reports').trigger('keydown', { key: 'ArrowRight' })
  expect(item('reports').attributes('aria-busy')).toBe('true')
  await vi.advanceTimersByTimeAsync(600)
  await nextTick()
  expect(item('reports').attributes('aria-busy')).toBeUndefined()
}

describe('tree/checkboxes', () => {
  it('turns a parent from mixed to checked with its last child, and back', async () => {
    const members = ['members', 'members/invite', 'members/remove']
    expect(states(...members)).toEqual(['true', 'true', 'true'])
    await activate('members/remove')
    expect(states(...members)).toEqual(['mixed', 'true', 'false'])
    await activate('members/remove')
    expect(states(...members)).toEqual(['true', 'true', 'true'])
    await activate('members')
    expect(states(...members)).toEqual(['false', 'false', 'false'])
  })

  it('covers enabled children only, and can clear them again', async () => {
    const billing = ['billing', 'billing/view', 'billing/pay', 'billing/close']
    expect(states(...billing)).toEqual(['mixed', 'true', 'false', 'false'])
    await activate('billing')
    expect(states(...billing)).toEqual(['mixed', 'true', 'true', 'false'])
    await activate('billing')
    expect(states(...billing)).toEqual(['false', 'false', 'false', 'false'])
  })

  it('checks children that load under a checked parent', async () => {
    await activate('reports')
    expect(states('reports')).toEqual(['true'])
    await openReports()
    expect(states('reports', 'reports/view', 'reports/export')).toEqual([
      'true',
      'true',
      'true',
    ])
  })

  it('leaves children that load under an unchecked parent unchecked', async () => {
    await openReports()
    expect(states('reports', 'reports/view', 'reports/export')).toEqual([
      'false',
      'false',
      'false',
    ])
  })
})
