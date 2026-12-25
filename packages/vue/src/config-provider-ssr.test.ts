/** @vitest-environment node */

import { CalendarDate } from '@internationalized/date'
import { createSSRApp, defineComponent, h, onServerPrefetch } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { expect, it } from 'vitest'

import { scans, severitySeries } from '../test-fixtures/bar-chart-findings'
import {
  GhostBarChart,
  GhostCalendar,
  GhostCalendarHeading,
  GhostConfigProvider,
  GhostDrawer,
  GhostDrawerContent,
  GhostNumberInput,
  GhostPopover,
  GhostPopoverContent,
  GhostPopoverTrigger,
  provideGhostConfig,
} from './index'

/** Lets another request run between a component's setup and its render. */
const Pause = defineComponent({
  setup(_props, { slots }) {
    onServerPrefetch(() => new Promise((resolve) => setTimeout(resolve, 0)))
    return () => slots['default']?.()
  },
})

function request(locale: string): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(Pause, null, () => [
        h(GhostNumberInput, { defaultValue: 1234.5 }),
        h(
          GhostCalendar,
          { defaultVisibleMonth: new CalendarDate(2024, 6, 1) },
          () => h(GhostCalendarHeading),
        ),
      ]),
  })
  provideGhostConfig({ locale }, app)
  return renderToString(app)
}

it('keeps two applications rendered at the same time apart', async () => {
  expect(typeof document).toBe('undefined')
  const [german, english] = await Promise.all([
    request('de-DE'),
    request('en-GB'),
  ])
  expect(german).toContain('1.234,5')
  expect(german).toContain('Juni 2024')
  expect(english).toContain('1,234.5')
  expect(english).toContain('June 2024')
})

it('renders direction from the provider where nothing is computed yet', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(GhostConfigProvider, { dir: 'rtl' }, () => [
          h(GhostBarChart, {
            label: 'Findings by severity',
            series: severitySeries(),
            points: scans,
          }),
          h(GhostPopover, { defaultOpen: true }, () => [
            h(GhostPopoverTrigger, null, () => 'Filters'),
            h(GhostPopoverContent, { 'aria-label': 'Filters' }, () => 'Body'),
          ]),
        ]),
    }),
  )
  expect(html).toContain('data-dir="rtl"')
  expect(html).toMatch(/<div[^>]*dir="rtl"[^>]*role="dialog"/)
})

it.each([{ portal: false }, { portalTo: null }])(
  'renders an inline drawer from the provider with %o',
  async (props) => {
    const html = await renderToString(
      createSSRApp({
        render: () =>
          h(GhostConfigProvider, { dir: 'rtl' }, () =>
            h(GhostDrawer, { defaultOpen: true }, () =>
              h(
                GhostDrawerContent,
                { 'aria-label': 'Filters', ...props },
                () => 'Body',
              ),
            ),
          ),
      }),
    )
    expect(html).toContain('data-dir="rtl"')
  },
)
