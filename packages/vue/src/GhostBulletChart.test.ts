import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { GhostBulletChartProps } from './ghost-bullet-chart'
import GhostBulletChart from './GhostBulletChart.vue'

afterEach(() => {
  vi.restoreAllMocks()
})

const platform = { key: 'platform', label: 'Platform', value: 18 }
const design = { key: 'design', label: 'Design', value: 9 }
const target = { label: 'Goal', value: 40 }
const ranges = [
  { to: 30, label: 'Fair' },
  { to: 40, label: 'Good' },
]

const mountChart = (props: Partial<GhostBulletChartProps> = {}) =>
  mount(GhostBulletChart, {
    props: { label: 'Closed', segments: [platform, design], target, ...props },
  })

type Findable = Pick<VueWrapper, 'findAll'>

/** The body and the foot of the table, as "name: value". */
const rows = (wrapper: Findable) =>
  wrapper
    .findAll('tbody tr, tfoot tr')
    .map((row) => `${row.get('th').text()}: ${row.get('td').text()}`)

const parts = (wrapper: Findable, name: string) =>
  wrapper.findAll(`[data-part="${name}"]`)

const styleOf = (wrapper: Findable, name: string) =>
  parts(wrapper, name).map((part) => part.attributes('style') ?? '')

function warnings(): string[] {
  return vi.mocked(console.warn).mock.calls.map((call) => String(call[0]))
}

describe('GhostBulletChart', () => {
  it('is a table with every number, under a hidden bar', () => {
    const wrapper = mountChart({ ranges })
    expect(wrapper.get('caption').text()).toBe('Closed')
    expect(wrapper.findAll('thead th').map((th) => th.text())).toEqual([
      'Part',
      'Value',
    ])
    expect(rows(wrapper)).toEqual([
      'Platform: 18',
      'Design: 9',
      'Total: 27',
      'Goal: 40',
      'Compared with Goal: 13 remaining',
      'Fair: 0 to 30, total is here',
      'Good: 30 to 40',
    ])
    // A range that starts with a number keeps its order on an RTL page.
    expect(
      wrapper
        .findAll('tfoot td > span')
        .map((value) => value.attributes('dir')),
    ).toEqual(Array(5).fill('auto'))
    expect(
      wrapper.findAll('tbody th, tfoot th').map((th) => th.attributes('scope')),
    ).toEqual(Array(7).fill('row'))
    expect(wrapper.attributes('data-comparison')).toBe('remaining')
    expect(parts(wrapper, 'bar')[0]?.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('[tabindex], [role]').exists()).toBe(false)
  })

  it('places the parts, the target and the ranges on one scale', () => {
    const wrapper = mountChart({ ranges })
    const [first, second] = styleOf(wrapper, 'segment')
    expect(first).toContain('inset-inline-start: 0%')
    expect(first).toContain('inline-size: calc(45% - 1px)')
    expect(second).toContain('inset-inline-start: 45%')
    expect(second).toContain('inline-size: 22.5%')
    expect(styleOf(wrapper, 'target')[0]).toContain('inset-inline-start: 100%')
    expect(styleOf(wrapper, 'range')[1]).toContain('inset-inline-start: 75%')
  })

  it('has no total row with one segment, and no foot without a target', () => {
    expect(
      rows(mountChart({ segments: [platform], target: undefined })),
    ).toEqual(['Platform: 18'])
    expect(
      mountChart({ segments: [platform], target: undefined })
        .find('tfoot')
        .exists(),
    ).toBe(false)
    // The segment says what the total would.
    expect(
      rows(mountChart({ segments: [platform], target: undefined, max: 10 })),
    ).toEqual(['Platform: 18, beyond the scale of 10'])
  })

  describe('states', () => {
    it('shows 0 as a value', () => {
      const wrapper = mountChart({
        segments: [
          { ...platform, value: 0 },
          { ...design, value: 0 },
        ],
      })
      expect(rows(wrapper)).toEqual([
        'Platform: 0',
        'Design: 0',
        'Total: 0',
        'Goal: 40',
        'Compared with Goal: 40 remaining',
      ])
      expect(parts(wrapper, 'segment')).toHaveLength(0)
      expect(parts(wrapper, 'incomplete-mark')).toHaveLength(0)
      expect(parts(wrapper, 'target')).toHaveLength(1)
    })

    it('marks a missing segment and the total', () => {
      const wrapper = mountChart({
        segments: [platform, { ...design, value: null }],
      })
      expect(rows(wrapper).slice(1, 3)).toEqual([
        'Design: No data',
        'Total: 18, incomplete',
      ])
      expect(
        parts(wrapper, 'row').map((row) => row.attributes('data-missing')),
      ).toEqual([undefined, '', undefined])
      expect(parts(wrapper, 'total')[0]?.attributes('data-incomplete')).toBe('')
      expect(styleOf(wrapper, 'incomplete-mark')[0]).toContain(
        'inset-inline-start: 45%',
      )
    })

    it('says "No data" and compares nothing when nothing is measured', () => {
      const wrapper = mountChart({
        segments: [
          { ...platform, value: undefined },
          { ...design, value: null },
        ],
        ranges,
      })
      expect(rows(wrapper)).toEqual([
        'Platform: No data',
        'Design: No data',
        'Total: No data',
        'Goal: 40',
        'Fair: 0 to 30',
        'Good: 30 to 40',
      ])
      expect(wrapper.attributes('data-comparison')).toBeUndefined()
      expect(parts(wrapper, 'segment')).toHaveLength(0)
      expect(parts(wrapper, 'incomplete-mark')).toHaveLength(0)
    })

    it('says that the total is beyond the scale, also when incomplete', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountChart({
        segments: [
          { ...platform, value: 55 },
          { ...design, value: null },
        ],
        max: 50,
      })
      expect(rows(wrapper)).toContain(
        'Total: 55, incomplete, beyond the scale of 50',
      )
      expect(rows(wrapper)).toContain('Compared with Goal: 15 over')
      expect(parts(wrapper, 'bar')[0]?.attributes('data-clipped')).toBe('')
    })

    it('draws no bar with a negative segment, and keeps the numbers', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountChart({
        segments: [platform, { ...design, value: -3 }],
        ranges,
      })
      expect(rows(wrapper)).toEqual([
        'Platform: 18',
        'Design: -3',
        'Total: 15',
        'Goal: 40',
        'Fair: 0 to 30',
        'Good: 30 to 40',
      ])
      expect(parts(wrapper, 'segment')).toHaveLength(0)
    })

    it('shows only the empty slot without segments', () => {
      const wrapper = mountChart({ segments: [] })
      expect(wrapper.text()).toBe('No data to chart')
      expect(wrapper.find('table').exists()).toBe(false)
      const custom = mount(GhostBulletChart, {
        props: { label: 'Closed', segments: [] },
        slots: { empty: 'Nothing yet' },
      })
      expect(custom.text()).toBe('Nothing yet')
    })
  })

  it('follows new props', async () => {
    const wrapper = mountChart()
    await wrapper.setProps({ target: { label: 'Limit', value: 27 } })
    expect(rows(wrapper)).toContain('Compared with Limit: Reached')
    expect(wrapper.attributes('data-comparison')).toBe('reached')
    await wrapper.setProps({ locale: 'de-DE', segments: [platform] })
    await wrapper.setProps({ segments: [{ ...platform, value: 1234.5 }] })
    expect(rows(wrapper)[0]).toBe('Platform: 1.234,5')
    await wrapper.setProps({ formatValue: (value) => `$${String(value)}` })
    expect(rows(wrapper)[0]).toBe('Platform: $1234.5')
    await wrapper.setProps({
      messages: { over: (value: string) => `${value} extra` },
    })
    expect(rows(wrapper)).toContain('Compared with Limit: $1207.5 extra')
  })

  it('gives each segment a pattern that its sample defines', () => {
    const wrapper = mountChart({
      segments: [platform, design, { ...design, key: 'x', pattern: 'dots' }],
    })
    const patterns = (name: string) =>
      parts(wrapper, name).map((part) => part.attributes('data-pattern'))
    expect(patterns('segment')).toEqual(patterns('sample'))
    expect(patterns('segment')[0]).toBe('solid')
    expect(patterns('segment')[2]).toBe('dots')
    const fill = parts(wrapper, 'segment')[1]?.get('rect').attributes('fill')
    const id = wrapper.get('pattern').attributes('id')
    expect(fill).toBe(`url(#${String(id)})`)
  })

  it('hides the table from view only, with details="hidden"', () => {
    const wrapper = mountChart({ details: 'hidden' })
    expect(rows(wrapper)).toHaveLength(5)
    const table = wrapper.get('table').element
    expect(table.parentElement?.style.position).toBe('absolute')
    expect(table.closest('[aria-hidden], [hidden]')).toBeNull()
  })

  it('passes native attributes to the root', () => {
    const wrapper = mount(GhostBulletChart, {
      props: { label: 'Closed', segments: [platform] },
      attrs: { id: 'closed', class: 'closed' },
    })
    expect(wrapper.attributes()).toMatchObject({
      id: 'closed',
      class: 'ghost-bullet-chart closed',
      'data-part': 'root',
    })
  })

  it('hydrates server markup without changes', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const app = () =>
      createSSRApp({
        render: () =>
          h(GhostBulletChart, {
            label: 'Closed',
            segments: [platform, { ...design, value: null }],
            target,
            ranges,
          }),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    const markup = container.innerHTML
    const instance = app()
    instance.mount(container)
    await nextTick()
    expect(warnings()).toEqual([])
    expect(error).not.toHaveBeenCalled()
    expect(container.innerHTML).toBe(markup)
    instance.unmount()
  })

  describe('development warnings', () => {
    it('reports ignored input once', async () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountChart({ max: -1 })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST232')
      expect(warnings()[0]).toContain('max, because -1')
      await wrapper.setProps({ segments: [platform] })
      expect(warnings()).toHaveLength(1)
    })

    it('reports a total and a target beyond max', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const wrapper = mountChart({ max: 20 })
      expect(warnings()).toHaveLength(2)
      expect(warnings()[0]).toContain('GHOST233')
      expect(warnings()[0]).toContain('The total of')
      expect(warnings()[1]).toContain('The target of')
      expect(parts(wrapper, 'target')).toHaveLength(0)
    })

    it('reports the first negative segment', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      mountChart({
        segments: [
          { ...platform, value: -1 },
          { ...design, value: -2 },
        ],
      })
      expect(warnings()).toHaveLength(1)
      expect(warnings()[0]).toContain('GHOST234')
      expect(warnings()[0]).toContain('"platform"')
    })
  })
})
