import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, useTemplateRef } from 'vue'

import { chartToPng, chartToSvg } from './chart-export'
import type { LineChartExposed } from './ghost-line-chart'
import GhostLineChart from './GhostLineChart.vue'

/*
 * What the image functions accept and refuse, and the text of the file
 * (docs/components/line-chart-spec.md#line-chart-additions-export). jsdom has
 * no layout, so every element gets the same box here. Looks are compared in
 * tests/e2e/chart-export.spec.ts.
 */

const points = [
  { key: 'a', label: 'First <script>alert(1)</script>' },
  { key: 'b', label: 'Second & "last"' },
]
const series = [
  {
    key: 'one',
    label: 'One\u0000\uD800 & only',
    values: [
      { pointKey: 'a', value: 1 },
      { pointKey: 'b', value: 3 },
    ],
  },
]

function measured() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 640, 320),
  )
  // Without it nothing can be measured, so no text is broken.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
}

function mountChart(props: Record<string, unknown> = {}): Element {
  mount(GhostLineChart, {
    attachTo: document.body,
    props: { label: 'Closed "issues"', points, series, ...props },
  })
  const root = document.querySelector('[data-part="root"]')
  if (!root) throw new Error('Not mounted')
  return root
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('chartToSvg and chartToPng', () => {
  it('writes well-formed XML from any label', () => {
    measured()
    const svg = chartToSvg(mountChart(), { title: 'A < B & "C"' })
    const file = new DOMParser().parseFromString(svg, 'image/svg+xml')
    expect(file.querySelector('parsererror')).toBeNull()
    expect(file.documentElement.getAttribute('role')).toBe('img')
    expect(file.querySelector('title')?.textContent).toBe('A < B & "C"')
    expect(file.querySelector('script')).toBeNull()
    expect(file.documentElement.textContent).toContain(
      'First <script>alert(1)</script>',
    )
    expect(file.documentElement.textContent).toMatch(/One\s+& only/)
  })

  it('names the file after the chart when there is no title, and draws no title', () => {
    measured()
    const svg = chartToSvg(mountChart(), { legend: false })
    expect(svg).toContain('<title>Closed &#34;issues&#34;</title>')
    expect(svg).toContain('viewBox="0 0 640 320"')
    expect(svg.match(/Closed/g)).toHaveLength(1)
  })

  it('takes the template ref of a chart', async () => {
    measured()
    let svg = ''
    mount(
      defineComponent({
        setup() {
          const chart = useTemplateRef<LineChartExposed>('chart')
          void nextTick(() => {
            if (chart.value) svg = chartToSvg(chart.value)
          })
          return () =>
            h(GhostLineChart, { ref: 'chart', label: 'Closed', points, series })
        },
      }),
      { attachTo: document.body },
    )
    await nextTick()
    await nextTick()
    expect(svg).toContain('<title>Closed</title>')
  })

  it.each([
    ['without points', { points: [] }],
    ['with every series hidden', { hiddenSeries: ['one'] }],
  ])('throws %s', async (_, props) => {
    measured()
    const element = mountChart(props)
    expect(() => chartToSvg(element)).toThrow('Nothing to export')
    await expect(chartToPng(element)).rejects.toThrow('Nothing to export')
  })

  it('throws before the chart is mounted and while it is not shown', async () => {
    const missing = null as unknown as LineChartExposed
    expect(() => chartToSvg(missing)).toThrow('Nothing to export')
    await expect(chartToPng(missing)).rejects.toThrow('Nothing to export')
    // jsdom measures 0 pixels, like a browser does under `display: none`.
    expect(() => chartToSvg(mountChart())).toThrow('Nothing to export')
  })
})
