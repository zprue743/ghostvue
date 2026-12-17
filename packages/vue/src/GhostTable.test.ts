import { mount, flushPromises } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'

import GhostTable from './GhostTable.vue'
import GhostTableBody from './GhostTableBody.vue'
import GhostTableCaption from './GhostTableCaption.vue'
import GhostTableCell from './GhostTableCell.vue'
import GhostTableFoot from './GhostTableFoot.vue'
import GhostTableHead from './GhostTableHead.vue'
import GhostTableHeaderCell from './GhostTableHeaderCell.vue'
import GhostTableRow from './GhostTableRow.vue'

function basicTableTree() {
  return h(GhostTable, null, {
    default: () => [
      h(GhostTableCaption, () => 'Summary'),
      h(GhostTableHead, () =>
        h(GhostTableRow, () =>
          h(GhostTableHeaderCell, { scope: 'col' }, () => 'Name'),
        ),
      ),
      h(GhostTableBody, () =>
        h(GhostTableRow, () => h(GhostTableCell, () => 'Alex')),
      ),
    ],
  })
}

describe('GhostTable', () => {
  it('renders native table with data hooks', () => {
    const wrapper = mount(GhostTable, {
      slots: { default: '<tbody data-testid="body" />' },
    })
    const table = wrapper.get('table')
    expect(table.classes()).toContain('ghost-table')
    expect(table.attributes('data-part')).toBe('root')
    expect(table.attributes('data-ghost-table')).toBe('')
  })

  it('preserves consumer classes on the root and row parts', () => {
    const wrapper = mount(GhostTable, {
      attrs: { class: 'reports-table' },
      slots: {
        default: () => [
          h(GhostTableBody, () =>
            h(GhostTableRow, { class: 'is-selected' }, () =>
              h(GhostTableCell, () => 'Row'),
            ),
          ),
        ],
      },
    })
    expect(wrapper.get('table').classes()).toEqual(
      expect.arrayContaining(['ghost-table', 'reports-table']),
    )
    expect(wrapper.get('tr').classes()).toEqual(
      expect.arrayContaining(['ghost-table-row', 'is-selected']),
    )
  })

  it('names the scroll region from the caption when containHorizontal is true', async () => {
    const wrapper = mount(GhostTable, {
      props: { containHorizontal: true },
      slots: {
        default: () => [
          h(GhostTableCaption, () => 'Rates'),
          h(GhostTableBody, () =>
            h(GhostTableRow, () => h(GhostTableCell, () => 'Cell')),
          ),
        ],
      },
    })
    await flushPromises()
    const captionId = wrapper.get('caption').attributes('id')
    const scroll = wrapper.find('.ghost-table-scroll-container')
    expect(scroll.attributes('role')).toBe('region')
    expect(scroll.attributes('aria-labelledby')).toBe(captionId)
  })

  it('wraps the table when containHorizontal is true', () => {
    const wrapper = mount(GhostTable, {
      props: { containHorizontal: true },
      slots: { default: '<tbody />' },
    })
    expect(wrapper.find('.ghost-table-scroll-container').exists()).toBe(true)
    const scroll = wrapper.find('.ghost-table-scroll-container')
    expect(scroll.attributes('data-part')).toBe('scroll-container')
    expect(scroll.attributes('tabindex')).toBe('0')
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('forwards attributes to the table element', () => {
    const wrapper = mount(GhostTable, {
      attrs: { id: 'billing', 'aria-label': 'Billing summary' },
      slots: { default: '<tbody />' },
    })
    const table = wrapper.get('table')
    expect(table.attributes('id')).toBe('billing')
    expect(table.attributes('aria-label')).toBe('Billing summary')
  })

  it('composes caption, sections, and cells with correct parts', () => {
    const wrapper = mount(GhostTable, {
      slots: {
        default: () => [
          h(GhostTableCaption, () => 'Summary'),
          h(GhostTableHead, () =>
            h(GhostTableRow, () =>
              h(GhostTableHeaderCell, { scope: 'col' }, () => 'Name'),
            ),
          ),
          h(GhostTableBody, () =>
            h(GhostTableRow, () => h(GhostTableCell, () => 'Alex')),
          ),
        ],
      },
    })
    expect(wrapper.get('caption').attributes('data-part')).toBe('caption')
    expect(wrapper.get('thead').attributes('data-part')).toBe('head')
    expect(wrapper.get('tbody').attributes('data-part')).toBe('body')
    expect(wrapper.get('th').attributes('data-part')).toBe('header-cell')
    expect(wrapper.get('th').attributes('scope')).toBe('col')
    expect(wrapper.get('td').attributes('data-part')).toBe('cell')
  })

  it('renders deterministic SSR markup with explicit tbody', async () => {
    const html = await renderToString(basicTableTree())
    expect(html).toContain('<table')
    expect(html).toContain('data-ghost-table')
    expect(html).toContain('<thead')
    expect(html).toContain('<tbody')
    expect(html).toContain('scope="col"')
    expect(html).toMatch(/<table[^>]*>[\s\S]*<thead/)
    expect(html).toMatch(/<thead[\s\S]*<tbody/)
  })

  it('exposes foot section hooks', () => {
    const wrapper = mount(GhostTableFoot, {
      slots: { default: '<td>Total</td>' },
    })
    expect(wrapper.get('tfoot').attributes('data-part')).toBe('foot')
    expect(wrapper.get('tfoot').classes()).toContain('ghost-table-foot')
  })

  describe('scroll region name from the caption before mount', () => {
    function containedTable(
      caption: () => unknown = () => h(GhostTableCaption, () => 'Rates'),
    ) {
      return defineComponent({
        setup() {
          return () =>
            h(
              GhostTable,
              { containHorizontal: true },
              {
                default: () => [
                  caption(),
                  h(GhostTableBody, () =>
                    h(GhostTableRow, () => h(GhostTableCell, () => 'Cell')),
                  ),
                ],
              },
            )
        },
      })
    }

    function regionLabel(root: ParentNode) {
      const region = root.querySelector('[data-part="scroll-container"]')
      const caption = root.querySelector('caption')
      return {
        labelledby: region?.getAttribute('aria-labelledby') ?? null,
        captionId: caption?.getAttribute('id') ?? null,
      }
    }

    it('names the region in server HTML', async () => {
      const html = await renderToString(createSSRApp(containedTable()))
      const container = document.createElement('div')
      container.innerHTML = html
      const { labelledby, captionId } = regionLabel(container)
      expect(captionId).toBeTruthy()
      expect(labelledby).toBe(captionId)
    })

    it('uses a consumer caption id in server HTML', async () => {
      const html = await renderToString(
        createSSRApp(
          containedTable(() =>
            h(GhostTableCaption, { id: 'rates-caption' }, () => 'Rates'),
          ),
        ),
      )
      const container = document.createElement('div')
      container.innerHTML = html
      expect(regionLabel(container)).toEqual({
        labelledby: 'rates-caption',
        captionId: 'rates-caption',
      })
    })

    it('hydrates the server name without mismatches', async () => {
      const App = containedTable()
      const html = await renderToString(createSSRApp(App))
      const container = document.createElement('div')
      container.innerHTML = html
      document.body.append(container)
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      const app = createSSRApp(App)
      app.mount(container)
      await nextTick()
      const messages = [...warn.mock.calls, ...error.mock.calls]
        .flat()
        .map(String)
        .filter((text) => text.toLowerCase().includes('hydration'))
      expect(messages).toEqual([])
      const { labelledby, captionId } = regionLabel(container)
      expect(labelledby).toBe(captionId)
      app.unmount()
      container.remove()
      warn.mockRestore()
      error.mockRestore()
    })

    it('names the region in the first client render', () => {
      const host = document.createElement('div')
      const wrapper = mount(containedTable(), { attachTo: host })
      // No flush: the attribute must not wait for a post-mount update.
      const { labelledby, captionId } = regionLabel(host)
      expect(captionId).toBeTruthy()
      expect(labelledby).toBe(captionId)
      wrapper.unmount()
    })

    it('still names the region after mount when the caption sits inside another component', async () => {
      const CaptionWrapper = defineComponent({
        setup() {
          return () => h(GhostTableCaption, () => 'Rates')
        },
      })
      const host = document.createElement('div')
      const wrapper = mount(
        containedTable(() => h(CaptionWrapper)),
        {
          attachTo: host,
        },
      )
      await flushPromises()
      const { labelledby, captionId } = regionLabel(host)
      expect(captionId).toBeTruthy()
      expect(labelledby).toBe(captionId)
      wrapper.unmount()
    })

    it('drops the name when the caption is removed and prefers scrollLabel', async () => {
      const showCaption = ref(true)
      const scrollLabel = ref<string | undefined>(undefined)
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostTable,
                {
                  containHorizontal: true,
                  ...(scrollLabel.value
                    ? { scrollLabel: scrollLabel.value }
                    : {}),
                },
                {
                  default: () => [
                    showCaption.value
                      ? h(GhostTableCaption, () => 'Rates')
                      : null,
                    h(GhostTableBody),
                  ],
                },
              )
          },
        }),
      )
      const region = () => wrapper.get('[data-part="scroll-container"]')

      scrollLabel.value = 'Exchange rates'
      await flushPromises()
      expect(region().attributes('aria-label')).toBe('Exchange rates')
      expect(region().attributes('aria-labelledby')).toBeUndefined()

      scrollLabel.value = undefined
      showCaption.value = false
      await flushPromises()
      expect(region().attributes('aria-labelledby')).toBeUndefined()
      expect(region().attributes('aria-label')).toBeUndefined()
      wrapper.unmount()
    })
  })
})
