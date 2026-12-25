import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostPieChartProps, GhostPieChartTotal } from './ghost-pie-chart'
import GhostPieChart from './GhostPieChart.vue'

afterEach(() => {
  vi.restoreAllMocks()
})

const rent = { key: 'rent', label: 'Rent', value: 1200 }
const food = { key: 'food', label: 'Food', value: 540 }
const fun = { key: 'fun', label: 'Fun', value: 0 }

const mountChart = (props: Partial<GhostPieChartProps> = {}) =>
  mount(GhostPieChart, {
    props: { label: 'Spending', slices: [rent, food, fun], ...props },
  })

type Findable = Pick<VueWrapper, 'findAll'>

/** The body and the foot of the table, as "name: value, share". */
const rows = (wrapper: Findable) =>
  wrapper
    .findAll('tbody tr, tfoot tr')
    .map((row) => row.findAll('th, td').map((cell) => cell.text()))

const parts = (wrapper: Findable, name: string) =>
  wrapper.findAll(`[data-part="${name}"]`)

function warnings(): string[] {
  return vi.mocked(console.warn).mock.calls.map((call) => String(call[0]))
}

describe('GhostPieChart', () => {
  it('is a table with every value and share, beside a hidden drawing', () => {
    const wrapper = mountChart()
    expect(wrapper.get('caption').text()).toBe('Spending')
    expect(wrapper.findAll('thead th').map((th) => th.text())).toEqual([
      'Part',
      'Value',
      'Share',
    ])
    expect(rows(wrapper)).toEqual([
      ['Rent', '1,200', '69%'],
      ['Food', '540', '31%'],
      ['Fun', '0', '0%'],
      ['Total', '1,740', ''],
    ])
    expect(
      wrapper.findAll('tbody th, tfoot th').map((th) => th.attributes('scope')),
    ).toEqual(Array(4).fill('row'))
    expect(parts(wrapper, 'drawing')[0]?.attributes('aria-hidden')).toBe('true')
    expect(parts(wrapper, 'center')[0]?.text()).toBe('1,740')
    expect(wrapper.find('[tabindex], [role], button, a').exists()).toBe(false)
  })

  it('has a row and a sample for every slice, in the fill of the slice', () => {
    const wrapper = mountChart({
      slices: [rent, { ...food, pattern: 'dots' }, { ...fun, value: 200 }],
    })
    const fills = (name: string) =>
      parts(wrapper, name).map((part) => [
        part.attributes('data-series-index'),
        part.attributes('data-pattern'),
      ])
    expect(fills('slice')).toEqual(fills('sample'))
    expect(fills('slice').slice(0, 2)).toEqual([
      ['0', 'solid'],
      ['1', 'dots'],
    ])
    const id = String(wrapper.get('pattern').attributes('id'))
    expect(parts(wrapper, 'slice')[1]?.attributes('fill')).toBe(`url(#${id})`)
    // A series color never reaches the text.
    expect(wrapper.find('tr[data-series-index]').exists()).toBe(false)
  })

  describe('states', () => {
    const outline = (wrapper: Findable) => parts(wrapper, 'outline')[0]

    it('gives a zero a row and no slice', () => {
      const wrapper = mountChart()
      expect(parts(wrapper, 'slice')).toHaveLength(2)
      expect(parts(wrapper, 'sample')).toHaveLength(3)
      expect(outline(wrapper)?.attributes('stroke-dasharray')).toBeUndefined()
    })

    it('marks a missing value, the total and the outline', () => {
      const wrapper = mountChart({ slices: [rent, { ...food, value: null }] })
      expect(rows(wrapper)).toEqual([
        ['Rent', '1,200', '100%'],
        ['Food', 'No data', 'No share'],
        ['Total', '1,200, incomplete', ''],
      ])
      expect(
        parts(wrapper, 'row').map((row) => row.attributes('data-missing')),
      ).toEqual([undefined, ''])
      expect(parts(wrapper, 'total')[0]?.attributes('data-incomplete')).toBe('')
      expect(outline(wrapper)?.attributes('data-incomplete')).toBe('')
      expect(outline(wrapper)?.attributes('stroke-dasharray')).toBeDefined()
    })

    it.each([
      ['only zeros', [0, 0], ['0', '0', '0']],
      [
        'nothing measured',
        [null, undefined],
        ['No data', 'No data', 'No data'],
      ],
      ['a negative value', [5, -2], ['5', '-2', '3']],
    ])('states no share and draws no slice for %s', (_name, values, texts) => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountChart({
        slices: values.map((value, i) => ({ ...rent, key: String(i), value })),
      })
      expect(rows(wrapper).map((row) => row[1])).toEqual(texts)
      expect(rows(wrapper).map((row) => row[2])).toEqual([
        'No share',
        'No share',
        '',
      ])
      expect(parts(wrapper, 'slice')).toHaveLength(0)
      expect(outline(wrapper)).toBeDefined()
    })

    it('shows only the empty slot without slices', () => {
      const wrapper = mountChart({ slices: [] })
      expect(wrapper.text()).toBe('No data to chart')
      expect(wrapper.find('table, svg').exists()).toBe(false)
      const custom = mount(GhostPieChart, {
        props: { label: 'Spending', slices: [] },
        slots: { empty: 'Nothing yet' },
      })
      expect(custom.text()).toBe('Nothing yet')
    })
  })

  it('passes the total to the center, and has no center in a pie', async () => {
    const wrapper = mount(GhostPieChart, {
      props: { label: 'Spending', slices: [rent, { ...food, value: null }] },
      slots: {
        center: ({ total }: { total: GhostPieChartTotal }) =>
          `${String(total.value)}|${String(total.incomplete)}|${total.text}`,
      },
    })
    expect(parts(wrapper, 'center')[0]?.text()).toBe(
      '1200|true|1,200, incomplete',
    )
    expect(wrapper.attributes('data-shape')).toBe('donut')
    await wrapper.setProps({ shape: 'pie' })
    expect(parts(wrapper, 'center')).toHaveLength(0)
    expect(wrapper.attributes('data-shape')).toBe('pie')
  })

  it('formats values and shares', async () => {
    const wrapper = mountChart({ locale: 'de-DE' })
    expect(rows(wrapper)[0]?.map((cell) => cell.replace(/\s/, ' '))).toEqual([
      'Rent',
      '1.200',
      '69 %',
    ])
    await wrapper.setProps({
      formatValue: (value) => `$${String(value)}`,
      messages: { total: 'All', noShare: '–' },
    })
    expect(rows(wrapper)[0]?.[1]).toBe('$1200')
    expect(rows(wrapper)[3]).toEqual(['All', '$1740', ''])
  })

  it('highlights a slice and its row under a mouse, and not under a finger', async () => {
    const wrapper = mountChart()
    const marked = () =>
      wrapper
        .findAll('[data-highlighted]')
        .map((part) => part.attributes('data-part'))
    const slice = wrapper.get('[data-part="slice"][data-series-index="1"]')
    await slice.trigger('pointerenter', { pointerType: 'touch' })
    expect(marked()).toEqual([])
    await slice.trigger('pointerenter', { pointerType: 'mouse' })
    expect(marked()).toEqual(['slice', 'row'])
    expect(wrapper.get('tr[data-highlighted]').text()).toContain('Food')
    await slice.trigger('pointerleave', { pointerType: 'mouse' })
    expect(marked()).toEqual([])
    const row = wrapper.get('tbody tr')
    await row.trigger('pointerenter', { pointerType: 'mouse' })
    expect(marked()).toEqual(['slice', 'row'])
  })

  it('passes native attributes to the root', () => {
    const wrapper = mount(GhostPieChart, {
      props: { label: 'Spending', slices: [rent] },
      attrs: { id: 'spending', class: 'spending' },
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'spending',
      class: 'ghost-pie-chart spending',
      'data-part': 'root',
    })
  })

  it('hydrates two charts on a page without changes or shared ids', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const chart = () =>
      h(GhostPieChart, { label: 'Spending', slices: [rent, food] })
    const app = () =>
      createSSRApp({ render: () => h('main', [chart(), chart()]) })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    const markup = container.innerHTML
    const instance = app()
    instance.mount(container)
    await nextTick()
    expect(warnings()).toEqual([])
    expect(error).not.toHaveBeenCalled()
    expect(container.innerHTML).toBe(markup)
    const ids = [...container.querySelectorAll('pattern')].map(({ id }) => id)
    expect(new Set(ids).size).toBe(2)
    instance.unmount()
  })

  describe('development warnings', () => {
    it('reports ignored input once', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const slices = [rent, { ...food, value: NaN }, { ...food, value: 1 }]
      const wrapper = mountChart({ slices })
      expect(rows(wrapper)).toHaveLength(3)
      expect(warnings()).toHaveLength(2)
      expect(warnings()[0]).toContain('GHOST235')
      expect(warnings()[0]).toContain('the value of slices[1], because NaN')
      expect(warnings()[1]).toContain('slices[2], because an earlier one')
      await wrapper.setProps({ slices: [...slices] })
      expect(warnings()).toHaveLength(2)
    })

    it('reports the first negative slice', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountChart({ slices: [rent, { ...food, value: -1 }] })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST236')
      expect(warnings()[0]).toContain('"food"')
    })

    it('reports more slices than there are patterns', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const slices = Array.from({ length: 7 }, (_, i) => ({
        ...rent,
        key: String(i),
      }))
      const wrapper = mountChart({ slices: slices.slice(0, 6) })
      expect(warnings()).toEqual([])
      await wrapper.setProps({ slices })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST237')
      expect(warnings()[0]).toContain('7 slices')
    })
  })
})
