/** @vitest-environment node */

import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'

import { teamSeries, weeks } from '../test-fixtures/line-chart-weekly-closures'
import { chartToPng, chartToSvg } from './chart-export'
import type { LineChartExposed } from './ghost-line-chart'
import GhostLineChart from './GhostLineChart.vue'

/*
 * Server rendering (docs/components/line-chart-spec.md, "SSR and
 * hydration"): no browser globals during setup, layout at `initialSize`,
 * LTR without `dir`, and an empty status element.
 */

function render(props: Record<string, unknown> = {}) {
  return renderToString(
    createSSRApp({
      render: () =>
        h(GhostLineChart, {
          label: 'Weekly issue closures by team',
          series: teamSeries(),
          points: weeks,
          activatable: true,
          ...props,
        }),
    }),
  )
}

describe('GhostLineChart SSR', () => {
  it('renders without browser globals at the initial size', async () => {
    expect(typeof window).toBe('undefined')
    const html = await render()
    expect(html).toContain('role="grid"')
    expect(html).toContain('viewBox="0 0 640 320"')
    expect(html).toContain('data-dir="ltr"')
    expect(html).toContain('data-layout="wide"')
    expect(html).toContain('aria-label="Platform, Week 4, Jan 25 to Jan 31: 6"')
    expect(html.match(/role="gridcell"/g)).toHaveLength(104)
    expect(html).not.toContain('<table')
    expect(html).toMatch(
      /data-part="status"[^>]*>(<!--\[-->)?\s*(<!--\]-->)?<\/span>/,
    )
  })

  it('uses initialSize and an explicit dir', async () => {
    const html = await render({
      initialSize: { width: 375, height: 300 },
      dir: 'rtl',
    })
    expect(html).toContain('viewBox="0 0 375 300"')
    expect(html).toContain('data-layout="narrow"')
    expect(html).toContain('data-dir="rtl"')
  })

  it('renders reference lines and their text', async () => {
    const html = await render({
      referenceLines: [{ value: 20, label: 'Capacity' }],
    })
    expect(html.match(/data-part="reference-line"/g)).toHaveLength(1)
    expect(html).toMatch(/data-part="reference-label"[^>]*>Capacity<\/text>/)
    expect(html).toContain('Reference line: Capacity at 20.')
  })

  it('renders the same markup on every pass', async () => {
    expect(await render()).toBe(await render())
  })
})

describe('image export on the server', () => {
  it('can be imported, and throws a readable error', async () => {
    const missing = null as unknown as LineChartExposed
    expect(() => chartToSvg(missing)).toThrow('Nothing to export')
    await expect(chartToPng(missing)).rejects.toThrow('Nothing to export')
  })
})
