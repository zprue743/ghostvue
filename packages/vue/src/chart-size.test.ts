import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import GhostBarChart from './GhostBarChart.vue'
import GhostComboChart from './GhostComboChart.vue'
import GhostLineChart from './GhostLineChart.vue'

/*
 * Element counts at half the supported size and at it, and the development
 * warning above it (docs/components/line-chart-spec.md#line-chart-additions-scale).
 * The guides state these counts. Render and key times are measured by
 * `pnpm bench:line-chart`, and the browser part is tests/e2e/chart-size.spec.ts.
 */

function dataOfSize(pointCount: number, seriesCount = 8) {
  const points = Array.from({ length: pointCount }, (_, i) => ({
    key: `p${String(i)}`,
    label: `Point ${String(i + 1)}`,
  }))
  const series = Array.from({ length: seriesCount }, (_, s) => ({
    key: `s${String(s)}`,
    label: `Series ${String(s + 1)}`,
    values: points.map(({ key }, i) => ({
      pointKey: key,
      value: ((i * (s + 3)) % 17) + s,
    })),
  }))
  return { points, series }
}

/** The size warnings so far. Eight bar series also repeat patterns. */
function watchWarnings(): () => string[] {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  return () =>
    warn.mock.calls.flatMap(([message]) =>
      String(message).includes('GHOST256') ? [String(message)] : [],
    )
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('chart size', () => {
  it.each([
    // At most two elements for each value, and one for each point.
    ['GhostLineChart', GhostLineChart, 130, 2300],
    ['GhostLineChart', GhostLineChart, 260, 4500],
    ['GhostBarChart', GhostBarChart, 30, 650],
    ['GhostBarChart', GhostBarChart, 60, 1150],
  ])(
    '%s has a bounded number of elements (%#)',
    (_, component, pointCount, most) => {
      const { points, series } = dataOfSize(pointCount)
      const wrapper = mount(component, {
        attachTo: document.body,
        props: { label: 'Sizes', points, series },
      })
      const root = document.querySelector('[data-part="root"]')
      const elements = root?.querySelectorAll('*').length ?? 0
      expect(elements).toBeGreaterThan(8 * pointCount * 2)
      expect(elements).toBeLessThanOrEqual(most)
      wrapper.unmount()
    },
  )

  it('warns once above the supported size, and still draws every value', async () => {
    const atLimit = dataOfSize(60)
    const above = dataOfSize(61)
    const warnings = watchWarnings()
    const wrapper = mount(GhostBarChart, {
      props: { label: 'Sizes', ...atLimit },
    })
    expect(warnings()).toEqual([])
    await wrapper.setProps(above)
    await wrapper.setProps(dataOfSize(62))
    expect(warnings()).toEqual([
      expect.stringContaining(
        'GhostBarChart draws 488 values. It is made for up to 480',
      ),
    ])
    await nextTick()
    expect(wrapper.findAll('[role="gridcell"]')).toHaveLength(8 * 62)
  })

  it('counts bars and lines together, and lines alone up to 260 points', () => {
    const { points, series } = dataOfSize(61)
    const warnings = watchWarnings()
    mount(GhostLineChart, { props: { label: 'Sizes', points, series } })
    expect(warnings()).toEqual([])
    mount(GhostComboChart, {
      props: {
        label: 'Sizes',
        points,
        bars: series.slice(0, 5),
        lines: series.slice(5),
      },
    })
    expect(warnings()).toEqual([
      expect.stringContaining('GhostComboChart draws 488 values'),
    ])
  })
})
