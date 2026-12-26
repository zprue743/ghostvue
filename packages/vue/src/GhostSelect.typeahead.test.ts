import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'

/*
 * `Space` in a typeahead query (docs/components/select-spec.md, "Space in a
 * typeahead query"). Each case runs in single and multiple mode, where the same
 * rule decides between continuing the query and selecting or toggling.
 */

const PLACES = ['Austria', 'New Mexico', 'New York']

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.useRealTimers()
})

const focused = () => document.activeElement?.getAttribute('data-value')

describe.each([
  ['single', false],
  ['multiple', true],
])('GhostSelect Space in a typeahead query, %s', (_mode, multiple) => {
  const onUpdate = vi.fn()
  const selected = (value: string) => [[multiple ? [value] : value]]

  async function open(options: string[], disabled: string[] = []) {
    onUpdate.mockClear()
    wrapper = mount(
      () =>
        h(GhostSelect, { multiple, 'onUpdate:modelValue': onUpdate }, () => [
          h(GhostSelectTrigger, { 'aria-label': 'Place' }),
          h(GhostSelectContent, { portal: false }, () =>
            options.map((value) =>
              h(
                GhostSelectOption,
                { key: value, value, disabled: disabled.includes(value) },
                () => value,
              ),
            ),
          ),
        ]),
      { attachTo: document.body },
    )
    await flushPromises()
    await openList()
    // Only now: positioning, which arrow keys wait for, needs real timers.
    vi.useFakeTimers()
  }

  async function openList() {
    await wrapper?.get('[data-part="trigger"]').trigger('click')
    await flushPromises()
  }

  async function press(...keys: string[]) {
    for (const key of keys) {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      )
      await nextTick()
    }
  }

  async function type(text: string) {
    for (const key of text) await press(key)
  }

  it('reaches an option whose name has a space', async () => {
    await open(PLACES)
    await type('new ')
    expect(focused()).toBe('New Mexico')
    await press('y')
    expect(focused()).toBe('New York')
    expect(onUpdate).not.toHaveBeenCalled()
    await press('Enter')
    expect(onUpdate.mock.calls).toEqual(selected('New York'))
  })

  it('selects when no option goes on with a space', async () => {
    await open(PLACES)
    await press('a', ' ')
    expect(onUpdate.mock.calls).toEqual(selected('Austria'))
  })

  it('selects once the query has expired', async () => {
    await open(PLACES)
    await type('new')
    vi.advanceTimersByTime(501)
    await press(' ')
    expect(onUpdate.mock.calls).toEqual(selected('New Mexico'))
  })

  it('starts the 500 ms again', async () => {
    await open(PLACES)
    await type('new')
    vi.advanceTimersByTime(400)
    await press(' ')
    vi.advanceTimersByTime(400)
    await press('y')
    expect(focused()).toBe('New York')
  })

  it('does not continue for a disabled option', async () => {
    await open(['Newton', 'New York'], ['New York'])
    await type('new ')
    expect(onUpdate.mock.calls).toEqual(selected('Newton'))
  })

  it('stays on the focused option when its name goes on with a space', async () => {
    await open(['Zebra', 'A Team', 'Apple'])
    await press('a', ' ')
    expect(focused()).toBe('A Team')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('moves to the next option whose name goes on with a space', async () => {
    await open(['Zebra', 'Apple', 'A Team'])
    await press('a')
    expect(focused()).toBe('Apple')
    await press(' ')
    expect(focused()).toBe('A Team')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it.each([
    ['ArrowDown', 'New York'],
    ['End', 'New York'],
    ['Home', 'Austria'],
  ])('ends the query when %s moves focus', async (key, value) => {
    await open(PLACES)
    await type('new')
    await press(key)
    expect(focused()).toBe(value)
    await press(' ')
    expect(onUpdate.mock.calls).toEqual(selected(value))
  })

  it('ends the query when an option is chosen', async () => {
    await open(PLACES)
    await type('new')
    const option = wrapper?.get<HTMLElement>('[data-value="New Mexico"]')
    await option?.trigger('click')
    expect(onUpdate).toHaveBeenCalledOnce()
    vi.useRealTimers()
    if (!multiple) await openList()
    expect(focused()).toBe('New Mexico')
    await press(' ')
    // Chooses again: a toggle, or the same value and a closed list.
    expect(onUpdate).toHaveBeenCalledTimes(multiple ? 2 : 1)
    expect(
      wrapper?.get('[data-part="trigger"]').attributes('aria-expanded'),
    ).toBe(String(multiple))
  })
})
