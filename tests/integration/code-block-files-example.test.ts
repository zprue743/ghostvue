import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import Files from '../../examples/code-block/files.vue'

/*
 * The file tabs recipe: tabs from GhostTabs around one GhostCodeBlock per file.
 * Each file is known by its name, so its lines, its numbers and its fold stay
 * with it when the files are sorted or closed.
 */

/** The files exactly as Copy must write them. */
const MENU = `export const menu = [
  {
    name: 'Flat white',
    cents: 420,
  },
  {
    name: 'Iced tea',
    cents: 350,
  },
  {
    name: 'Tea',
    cents: 300,
  },
]
`

const FORMAT_PRICE = `// 420 → €4.20
const euros = new Intl.NumberFormat('en-IE', {
  style: 'currency',
  currency: 'EUR',
})

export function formatPrice(cents: number) {
  return euros.format(cents / 100)
}
`

const STYLES = `.menu {
  display: grid;
  gap: 0.5rem;
}

.menu .price {
  text-align: end;
}
`

let wrapper: VueWrapper | undefined

function render(): VueWrapper {
  wrapper = mount(Files, { attachTo: document.body })
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  Reflect.deleteProperty(navigator, 'clipboard')
})

const tabNames = (view: VueWrapper) =>
  view.findAll('[role="tab"]').map((tab) => tab.text())

const selectedTab = (view: VueWrapper) =>
  view.findAll('[role="tab"][aria-selected="true"]').map((tab) => tab.text())

const activePanel = (view: VueWrapper) =>
  view.get('[role="tabpanel"][data-state="active"]')

const lineNumbers = (view: VueWrapper) =>
  activePanel(view)
    .findAll('[data-part="line-number"]')
    .map((number) => Number(number.text()))

const highlightedNumbers = (view: VueWrapper) =>
  activePanel(view)
    .findAll('[data-highlighted] > [data-part="line-number"]')
    .map((number) => Number(number.text()))

async function press(view: VueWrapper, name: string): Promise<void> {
  const button = view
    .findAll('button')
    .find((candidate) => candidate.text() === name)
  if (!button) throw new Error(`No button named ${name}`)
  await button.trigger('click')
  await nextTick()
}

async function open(view: VueWrapper, name: string): Promise<void> {
  const tab = view
    .findAll('[role="tab"]')
    .find((candidate) => candidate.text() === name)
  if (!tab) throw new Error(`No tab named ${name}`)
  await tab.trigger('click')
}

function recordClipboard() {
  const writeText = vi.fn<(text: string) => Promise<void>>(() =>
    Promise.resolve(),
  )
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
  return writeText
}

describe('code-block/files example', () => {
  it('opens on the first of three named files', () => {
    const view = render()
    expect(tabNames(view)).toEqual(['menu.ts', 'format-price.ts', 'menu.css'])
    expect(selectedTab(view)).toEqual(['menu.ts'])
    expect(view.get('[role="tablist"]').attributes('aria-label')).toBe(
      'Files of the menu page',
    )
  })

  it.each([
    ['menu.ts', MENU],
    ['format-price.ts', FORMAT_PRICE],
    ['menu.css', STYLES],
  ])('copies %s exactly, whatever the lines add', async (name, source) => {
    const writeText = recordClipboard()
    const view = render()
    await open(view, name)
    await activePanel(view).get('[data-part="copy"]').trigger('click')
    expect(writeText.mock.calls).toEqual([[source]])
    // One element per line, repeated and blank lines included.
    expect(
      activePanel(view)
        .findAll('[data-part="line"]')
        // The highlight text and the number come before the source.
        .map((line) =>
          line.element.textContent.replace(/^(?:Highlighted )?\d+ /, ''),
        )
        .join(''),
    ).toBe(source.trimEnd())
  })

  it('numbers, highlights and folds each file by its own settings', async () => {
    const view = render()
    expect(lineNumbers(view)[0]).toBe(1)
    expect(highlightedNumbers(view)).toEqual([6, 7, 8, 9])
    expect(activePanel(view).get('[data-part="fold-toggle"]').text()).toBe(
      'Show all 14 lines',
    )

    await open(view, 'format-price.ts')
    expect(lineNumbers(view)).toEqual([12, 13, 14, 15, 16, 17, 18, 19, 20])
    expect(highlightedNumbers(view)).toEqual([19])
    expect(activePanel(view).get('[data-part="title"]').text()).toBe(
      'src/format-price.ts, lines 12 to 20',
    )
    expect(activePanel(view).find('[data-part="fold-toggle"]').exists()).toBe(
      false,
    )
  })

  it('keeps the open file, its settings and its fold when the files are sorted', async () => {
    const view = render()
    await activePanel(view).get('[data-part="fold-toggle"]').trigger('click')
    const block = activePanel(view).get('.ghost-code-block').element
    expect(block.getAttribute('data-fold')).toBe('expanded')

    await press(view, 'Sort by name')
    expect(tabNames(view)).toEqual(['format-price.ts', 'menu.css', 'menu.ts'])
    expect(selectedTab(view)).toEqual(['menu.ts'])
    expect(activePanel(view).get('.ghost-code-block').element).toBe(block)
    expect(highlightedNumbers(view)).toEqual([6, 7, 8, 9])
    expect(block.getAttribute('data-fold')).toBe('expanded')

    await press(view, 'Sort by name')
    expect(tabNames(view)).toEqual(['menu.ts', 'format-price.ts', 'menu.css'])
    expect(selectedTab(view)).toEqual(['menu.ts'])
  })

  it('opens the next file when the open one is closed, or the one before at the end', async () => {
    const view = render()
    await open(view, 'format-price.ts')
    await press(view, 'Close file')
    expect(tabNames(view)).toEqual(['menu.ts', 'menu.css'])
    expect(selectedTab(view)).toEqual(['menu.css'])
    expect(document.activeElement?.textContent.trim()).toBe('menu.css')
    expect(activePanel(view).get('[data-part="title"]').text()).toBe(
      'src/menu.css',
    )

    await press(view, 'Close file')
    expect(tabNames(view)).toEqual(['menu.ts'])
    expect(selectedTab(view)).toEqual(['menu.ts'])
    expect(document.activeElement?.textContent.trim()).toBe('menu.ts')
    expect(highlightedNumbers(view)).toEqual([6, 7, 8, 9])
  })

  it('takes the next file in the order shown, not in the order written', async () => {
    const view = render()
    await press(view, 'Sort by name')
    await open(view, 'format-price.ts')
    await press(view, 'Close file')
    expect(selectedTab(view)).toEqual(['menu.css'])
  })

  it('never closes the last file, and brings closed files back', async () => {
    const view = render()
    const button = (name: string) =>
      view.findAll('button').find((candidate) => candidate.text() === name)
    expect(button('Reopen files')?.attributes('disabled')).toBeDefined()
    await press(view, 'Close file')
    await press(view, 'Close file')
    expect(button('Close file')?.attributes('disabled')).toBeDefined()

    await press(view, 'Reopen files')
    expect(tabNames(view)).toEqual(['menu.ts', 'format-price.ts', 'menu.css'])
    expect(selectedTab(view)).toEqual(['menu.css'])
    expect(document.activeElement?.textContent.trim()).toBe('menu.css')
    expect(button('Close file')?.attributes('disabled')).toBeUndefined()
  })
})
