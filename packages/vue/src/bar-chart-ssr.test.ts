/** @vitest-environment node */

import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it } from 'vitest'

import { scans, severitySeries } from '../test-fixtures/bar-chart-findings'
import GhostBarChart from './GhostBarChart.vue'

/*
 * Server rendering (docs/components/bar-chart-spec.md): no browser globals
 * during setup, layout at `initialSize`, and LTR without `dir`.
 */

function render(props: Record<string, unknown> = {}) {
  return renderToString(
    createSSRApp({
      render: () =>
        h(GhostBarChart, {
          label: 'Findings by severity',
          series: severitySeries(),
          points: scans,
          activatable: true,
          ...props,
        }),
    }),
  )
}

describe('GhostBarChart SSR', () => {
  it('renders without browser globals at the initial size', async () => {
    expect(typeof window).toBe('undefined')
    const html = await render()
    expect(html).toContain('viewBox="0 0 640 320"')
    expect(html).toContain('data-dir="ltr"')
    expect(html).toContain('data-orientation="vertical"')
    expect(html).toContain('aria-label="High, Scan 2, Dec 2: 6, total 18"')
    expect(html.match(/role="gridcell"/g)).toHaveLength(12)
    expect(html).not.toContain('<table')
  })

  it('uses initialSize, orientation and an explicit dir', async () => {
    const html = await render({
      initialSize: { width: 375, height: 300 },
      orientation: 'horizontal',
      dir: 'rtl',
    })
    expect(html).toContain('viewBox="0 0 375 300"')
    expect(html).toContain('data-dir="rtl"')
    expect(html).toContain('data-orientation="horizontal"')
  })

  it('renders the same markup on every pass', async () => {
    expect(await render()).toBe(await render())
  })
})
