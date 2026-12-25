import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import AsyncPalette from '../../examples/command-palette/async.vue'

/*
 * command-palette/async keeps the previous pages on screen while a newer search
 * runs. These checks pin that none of them can run until the latest search
 * answers, by key or by pointer, while the local "Try again" command always can.
 */
let wrapper: ReturnType<typeof mount> | undefined

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.body.innerHTML = ''
  vi.useRealTimers()
})

async function openExample() {
  const mounted = mount(AsyncPalette, { attachTo: document.body })
  wrapper = mounted
  await mounted.get('[aria-haspopup="dialog"]').trigger('click')
  await flushPromises()
  return mounted
}

function get(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`No element matches ${selector}`)
  return element
}

function input(): HTMLInputElement {
  const element = get('[role="combobox"]')
  if (!(element instanceof HTMLInputElement)) throw new Error('No input')
  return element
}
const opened = () => get('output').textContent
const isOpen = () => document.querySelector('[role="dialog"]') !== null

function options(): string[] {
  return [...document.querySelectorAll('[role="option"]')].map(
    (option) => option.getAttribute('data-value') ?? '',
  )
}

async function press(key: string): Promise<void> {
  input().dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await flushPromises()
}

async function type(query: string): Promise<void> {
  input().value = query
  input().dispatchEvent(new Event('input', { bubbles: true }))
  await flushPromises()
}

async function advance(ms: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(ms)
  await flushPromises()
}

describe('command-palette/async example', () => {
  it('opens nothing for Enter or a click until the latest search answers', async () => {
    await openExample()
    await press('ArrowDown')
    expect(input().getAttribute('aria-activedescendant')).toBe(
      get('[data-value="page-roadmap"]').id,
    )

    // "z" makes Roadmap an outdated result.
    await type('z')
    await press('Enter')
    expect(isOpen()).toBe(true)
    expect(input().hasAttribute('aria-activedescendant')).toBe(false)
    get('[data-value="page-roadmap"]').click()
    await flushPromises()
    await press('ArrowDown')
    await press('Enter')
    expect(isOpen()).toBe(true)
    expect(opened()).toBe('Nothing yet')

    await advance(400)
    expect(options()).toEqual([])
    await press('Enter')
    expect(opened()).toBe('Nothing yet')
  })

  it('ignores a late answer for an older query and then opens one page', async () => {
    await openExample()
    // "r" answers after 280 ms, "roa" after 80 ms.
    await type('r')
    await type('roa')
    await advance(80)
    expect(options()).toEqual(['page-roadmap'])
    await press('ArrowDown')
    await advance(400)
    expect(options()).toEqual(['page-roadmap'])

    await press('Enter')
    expect(isOpen()).toBe(false)
    expect(opened()).toBe('Roadmap')
  })

  it('offers only the retry after a failed search, and the retry keeps the palette open', async () => {
    const example = await openExample()
    await example.get('#palette-async-failure').trigger('click')
    await type('road')
    await advance(400)
    expect(options()).toEqual(['retry-search'])
    expect(get('[data-part="announcer"]').textContent.trim()).toBe(
      'Search failed. Try again is available.',
    )

    await press('ArrowDown')
    await press('Enter')
    expect(isOpen()).toBe(true)
    expect(opened()).toBe('Nothing yet')
    await advance(400)
    expect(options()).toEqual(['page-roadmap'])
    expect(get('[data-part="announcer"]').textContent.trim()).toBe(
      '1 results available',
    )

    await press('ArrowDown')
    await press('Enter')
    expect(isOpen()).toBe(false)
    expect(opened()).toBe('Roadmap')
  })
})
