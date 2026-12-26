import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import ColumnChooser from '../../examples/data-table/column-chooser.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * The server renders every column, because it cannot read browser storage. The
 * stored layout applies after mount, so hydration always sees the same markup.
 */

const storageKey = 'ghostvue-example:invoice-columns'

type Wrapper = ReturnType<typeof mount<typeof ColumnChooser>>

afterEach(() => {
  document.body.innerHTML = ''
  localStorage.clear()
  vi.restoreAllMocks()
})

function headers(wrapper: Wrapper): (string | null | undefined)[] {
  return wrapper
    .findAll('button[data-part="sort-button"]')
    .map((button) => button.element.firstChild?.textContent?.trim())
}

async function mountStored(value: string): Promise<Wrapper> {
  localStorage.setItem(storageKey, value)
  const wrapper = mount(ColumnChooser, { attachTo: document.body })
  await nextTick()
  return wrapper
}

describe('data-table/column-chooser example', () => {
  it('applies a stored layout without a console warning', async () => {
    const warn = vi.spyOn(console, 'warn')
    const wrapper = await mountStored(
      JSON.stringify({ order: ['due', 'customer'], hidden: ['id'] }),
    )
    expect(headers(wrapper)).toEqual(['Due', 'Amount', 'Customer', 'Status'])
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(['', 'not json', '{"order":[1],"hidden":[]}', '{"order":[]}'])(
    'keeps every column when storage holds %j',
    async (value) => {
      const wrapper = await mountStored(value)
      expect(headers(wrapper)).toEqual([
        'Customer',
        'Invoice',
        'Status',
        'Due',
        'Amount',
      ])
    },
  )

  it('hydrates without mismatches while a layout is stored', async () => {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ order: ['due'], hidden: ['id'] }),
    )
    await expectSsrHydration(ColumnChooser, {
      assertServerHtml(html) {
        expect(html).toContain('Invoice')
        expect(html).toContain('INV-2058')
      },
    })
  })
})
