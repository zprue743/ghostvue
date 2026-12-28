import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  type Component,
  type DefineComponent,
} from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { LineChartExposed } from './ghost-line-chart'
import GhostBarChart from './GhostBarChart.vue'
import GhostComboChart from './GhostComboChart.vue'
import GhostConfigProvider from './GhostConfigProvider.vue'
import GhostLineChart from './GhostLineChart.vue'
import GhostScatterChart from './GhostScatterChart.vue'

/*
 * What the charts with a grid share about their values table and legend
 * (docs/components/line-chart-spec.md#values-table-amendment). Focus in a real
 * browser is covered by tests/e2e/chart-values-table.spec.ts.
 */

const points = ['Week 1', 'Week 2', 'Week 3'].map((label, i) => ({
  key: `w${String(i + 1)}`,
  label,
}))
const entry = (key: string, label: string, values: readonly number[]) => ({
  key,
  label,
  values: values.map((value, i) => ({ pointKey: `w${String(i + 1)}`, value })),
})
const platform = entry('platform', 'Platform', [4, 5, 6])
const design = entry('design', 'Design', [2, 1, 3])
const dots = ({ key, label, values }: typeof platform) => ({
  key,
  label,
  points: values.map(({ value }, i) => ({
    key: `w${String(i + 1)}`,
    label: `${label} ${String(i + 1)}`,
    x: i,
    y: value,
  })),
})

/* Two series in every chart; `only` is the data with the first one alone. */
const line = {
  component: GhostLineChart as unknown,
  data: { points, series: [platform, design] },
  only: { series: [platform] },
}
const bar = { ...line, component: GhostBarChart as unknown }
const combo = {
  component: GhostComboChart as unknown,
  data: { points, bars: [platform], lines: [design] },
  only: { lines: [] },
}
const scatter = {
  component: GhostScatterChart as unknown,
  data: {
    xLabel: 'Week',
    yLabel: 'Closed',
    series: [dots(platform), dots(design)],
  },
  only: { series: [dots(platform)] },
}
interface Chart {
  readonly component: unknown
  readonly data: Record<string, unknown>
  readonly only: Record<string, unknown>
}
const named = (charts: Record<string, Chart>) => Object.entries(charts)
const allCharts = named({ line, bar, combo, scatter })

let wrapper: VueWrapper | undefined
afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.restoreAllMocks()
})

function setup({ component, data }: Chart, props: Record<string, unknown>) {
  const mounted: VueWrapper = mount(
    component as DefineComponent<Record<string, unknown>>,
    {
      props: { label: 'Closures', activatable: true, ...data, ...props },
      attachTo: document.body,
    },
  )
  wrapper = mounted
  const all = (name: string) => mounted.findAll(`[data-part="${name}"]`)
  return {
    mounted,
    all,
    one: (name: string) =>
      mounted.get<HTMLElement>(`[data-part="${name}"]`).element,
    chart: mounted.vm as unknown as LineChartExposed,
  }
}

const focusedPart = () => document.activeElement?.getAttribute('data-part')

describe.each(allCharts)('%s chart without a values table', (_name, chart) => {
  it('leaves out only the button and the table', async () => {
    const { mounted, one, all } = setup(chart, {})
    const complete = one('root').cloneNode(true) as HTMLElement
    complete.querySelector('[data-part="table-toggle"]')?.remove()

    await mounted.setProps({ valuesTable: 'none' })
    expect(one('root').innerHTML.replaceAll('<!--v-if-->', '')).toBe(
      complete.innerHTML.replaceAll('<!--v-if-->', ''),
    )
    expect(all('cell')).toHaveLength(6)
    expect(mounted.html()).not.toContain('aria-controls')
    // The plot is the chart's only Tab stop.
    expect(mounted.findAll('button, a, [tabindex="0"]')).toHaveLength(1)
  })

  it('ignores both open states and emits none', async () => {
    const { mounted, all } = setup(chart, {
      valuesTable: 'none',
      defaultValuesTableOpen: true,
    })
    expect(all('table')).toHaveLength(0)
    await mounted.setProps({ valuesTableOpen: true })
    expect(all('table')).toHaveLength(0)
    expect(mounted.emitted('update:valuesTableOpen')).toBeUndefined()
  })

  it('sends focusPoint from the table to the plot', () => {
    const { chart: exposed, mounted } = setup(chart, { valuesTable: 'none' })
    const ref = { seriesKey: 'platform', pointKey: 'w2' }
    expect(exposed.focusPoint(ref, { origin: 'table' })).toBe(true)
    expect(focusedPart()).toBe('cell')
    mounted
      .get('[role="grid"]')
      .element.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
      )
    expect(mounted.emitted('activate')).toMatchObject([
      [{ ...ref, origin: 'plot' }],
    ])
  })

  it('keeps focus in the chart when the table goes away', async () => {
    const {
      mounted,
      one,
      chart: exposed,
    } = setup(chart, {
      defaultValuesTableOpen: true,
    })
    const ref = { seriesKey: 'platform', pointKey: 'w2' }
    exposed.focusPoint(ref)
    const stop = document.activeElement

    one('table-toggle').focus()
    await mounted.setProps({ valuesTable: 'none' })
    expect(document.activeElement).toBe(stop)

    await mounted.setProps({ valuesTable: 'toggle' })
    exposed.focusPoint(ref, { origin: 'table' })
    expect(focusedPart()).toBe('table-button')
    await mounted.setProps({ valuesTable: 'none' })
    expect(document.activeElement).toBe(stop)

    // The button also goes away when the table is always shown.
    await mounted.setProps({ valuesTable: 'toggle' })
    one('table-toggle').focus()
    await mounted.setProps({ valuesTable: 'visible' })
    expect(document.activeElement).toBe(stop)
  })
})

describe.each(allCharts)(
  '%s chart that starts with its table',
  (_name, chart) => {
    it('opens once, and the user can close it', async () => {
      const { mounted, all } = setup(chart, { defaultValuesTableOpen: true })
      const toggle = mounted.get('[data-part="table-toggle"]')
      expect(all('table')).toHaveLength(1)
      expect(toggle.attributes('aria-expanded')).toBe('true')
      await toggle.trigger('click')
      expect(all('table')).toHaveLength(0)
      expect(mounted.emitted('update:valuesTableOpen')).toEqual([[false]])
      // Read once: a later change does nothing.
      await mounted.setProps({ defaultValuesTableOpen: false })
      await mounted.setProps({ defaultValuesTableOpen: true })
      expect(all('table')).toHaveLength(0)
    })

    it('starts closed by default, and a bound model wins', () => {
      expect(setup(chart, {}).all('table')).toHaveLength(0)
      wrapper?.unmount()
      const bound = { valuesTableOpen: false, defaultValuesTableOpen: true }
      expect(setup(chart, bound).all('table')).toHaveLength(0)
    })

    it('is in the markup of the server and hydrates', async () => {
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const App = () =>
        h(chart.component as Component, {
          label: 'Closures',
          ...chart.data,
          defaultValuesTableOpen: true,
        })
      const host = document.createElement('div')
      host.innerHTML = await renderToString(createSSRApp(App))
      expect(host.querySelectorAll('[data-part="table"]')).toHaveLength(1)
      const app = createSSRApp(App)
      app.mount(host)
      await nextTick()
      expect(error).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
      app.unmount()
    })
  },
)

describe.each(named({ line, bar, combo }))(
  '%s chart legend for one series',
  (_name, chart) => {
    it('is left out, and the name stays everywhere else', async () => {
      const { mounted, all, one } = setup(chart, { valuesTable: 'visible' })
      expect(all('legend-item')).toHaveLength(2)
      await mounted.setProps(chart.only)
      expect(all('legend')).toHaveLength(0)
      expect(one('summary').textContent).toContain('Platform')
      expect(one('table').textContent).toContain('Platform')
      one('cell').focus()
      await nextTick()
      expect(one('cell').getAttribute('aria-label')).toContain('Platform')
      expect(one('readout').textContent).toContain('Platform')
    })

    it('counts hidden series', () => {
      const { all } = setup(chart, { hiddenSeries: ['design'] })
      expect(all('legend-item')).toHaveLength(2)
    })

    it('stays as a control that can show the only series again', async () => {
      const { mounted, all } = setup(chart, {
        interactiveLegend: true,
        defaultHiddenSeries: ['platform'],
      })
      await mounted.setProps(chart.only)
      expect(all('all-hidden')).toHaveLength(1)
      const item = mounted.get('[data-part="legend-item"]')
      expect(item.text()).toContain('Platform')
      expect(item.attributes('aria-pressed')).toBe('false')
      await item.trigger('click')
      expect(all('all-hidden')).toHaveLength(0)
      expect(all('cell')).toHaveLength(3)
    })
  },
)

it('keeps the legend of a scatter chart with one series', () => {
  const { all } = setup(scatter, scatter.only)
  expect(all('legend-item')).toHaveLength(1)
})

interface Value {
  readonly seriesKey: string
  readonly pointKey: string
}
const pathOf = ({ seriesKey, pointKey }: Value) => `/${seriesKey}/${pointKey}`

describe.each(allCharts)('%s chart with links in the table', (_name, chart) => {
  it('links the values that can be opened, and no others', () => {
    const asked: string[] = []
    const { mounted, all } = setup(chart, {
      valuesTable: 'visible',
      activatable: (value: Value) => value.pointKey !== 'w3',
      getValueHref: (value: Value) => {
        asked.push(pathOf(value))
        if (value.pointKey === 'w2') {
          return value.seriesKey === 'design' ? '' : undefined
        }
        return pathOf(value)
      },
    })
    expect(new Set(asked)).toEqual(
      new Set(['/platform/w1', '/platform/w2', '/design/w1', '/design/w2']),
    )
    const links = mounted.findAll('a')
    expect(links.map((link) => link.attributes('href')).sort()).toEqual([
      '/design/w1',
      '/platform/w1',
    ])
    for (const link of links) {
      expect(link.attributes('data-part')).toBe('table-button')
      expect(link.attributes('tabindex')).toBeUndefined()
      expect(link.attributes('type')).toBeUndefined()
    }
    // No address keeps the button; a value that cannot be opened stays text.
    expect(all('table-button')).toHaveLength(4)
    expect(mounted.findAll('td button, th button')).toHaveLength(2)
  })

  it('asks for addresses only while the table is rendered', async () => {
    const getValueHref = vi.fn(pathOf)
    const { mounted } = setup(chart, { getValueHref })
    expect(getValueHref).not.toHaveBeenCalled()
    await mounted.get('[data-part="table-toggle"]').trigger('click')
    expect(getValueHref).toHaveBeenCalled()
  })

  it('has the name and the state of the button', async () => {
    const openedPoint = { seriesKey: 'platform', pointKey: 'w2' }
    const { mounted, all } = setup(chart, {
      valuesTable: 'visible',
      openedPoint,
    })
    const read = () =>
      all('table-button').map((item) => [
        item.element.textContent,
        item.attributes('aria-current'),
        item.attributes('data-opened'),
      ])
    const buttons = read()
    await mounted.setProps({ getValueHref: pathOf })
    expect(mounted.findAll('td a, th a')).toHaveLength(6)
    expect(read()).toEqual(buttons)
    const opened = mounted.get('a[data-opened]')
    expect(opened.attributes('href')).toBe('/platform/w2')
    expect(opened.attributes('aria-current')).toBe('true')
  })

  it('leaves a press on a link to the browser', async () => {
    const { mounted, chart: exposed } = setup(chart, {
      valuesTable: 'visible',
      getValueHref: pathOf,
    })
    const press = new MouseEvent('click', { bubbles: true, cancelable: true })
    let prevented: boolean | undefined
    const stop = (event: Event) => {
      prevented = event.defaultPrevented
      event.preventDefault()
    }
    document.addEventListener('click', stop, { once: true })
    mounted.get('a').element.dispatchEvent(press)
    expect(prevented).toBe(false)
    expect(mounted.emitted('activate')).toBeUndefined()

    // The plot still emits, so the app goes to the same address there.
    exposed.focusPoint({ seriesKey: 'platform', pointKey: 'w2' })
    await mounted.get('[role="grid"]').trigger('keydown', { key: 'Enter' })
    expect(mounted.emitted('activate')).toMatchObject([
      [{ seriesKey: 'platform', pointKey: 'w2', origin: 'plot' }],
    ])
  })

  it('keeps focus in the cell when a link turns into a button, or back', async () => {
    const { mounted, chart: exposed } = setup(chart, {
      valuesTable: 'visible',
      getValueHref: pathOf,
    })
    const ref = { seriesKey: 'design', pointKey: 'w2' }
    expect(exposed.focusPoint(ref, { origin: 'table' })).toBe(true)
    const link = document.activeElement
    const cell = link?.parentElement
    expect(link?.getAttribute('href')).toBe('/design/w2')

    await mounted.setProps({ getValueHref: undefined })
    expect(document.activeElement?.tagName).toBe('BUTTON')
    expect(document.activeElement?.parentElement).toBe(cell)

    await mounted.setProps({ getValueHref: pathOf })
    expect(document.activeElement?.getAttribute('href')).toBe('/design/w2')
    expect(document.activeElement?.parentElement).toBe(cell)
  })

  it('uses the link of the config provider, and can focus it', () => {
    const RouterLink = defineComponent({
      props: { to: { type: String, required: true } },
      setup: (props, { slots }) => {
        return () => h('a', { href: `/app${props.to}` }, slots['default']?.())
      },
    })
    const mounted = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostConfigProvider,
            { resolveLink: (href: string) => ({ as: RouterLink, to: href }) },
            () =>
              h(chart.component as Component, {
                label: 'Closures',
                activatable: true,
                ...chart.data,
                valuesTable: 'visible',
                getValueHref: pathOf,
              }),
          ),
      }),
      { attachTo: document.body },
    )
    wrapper = mounted
    const exposed = mounted.getComponent(chart.component as DefineComponent)
      .vm as unknown as LineChartExposed
    const ref = { seriesKey: 'platform', pointKey: 'w3' }
    expect(exposed.focusPoint(ref, { origin: 'table' })).toBe(true)
    expect(document.activeElement?.getAttribute('href')).toBe(
      '/app/platform/w3',
    )
    expect(focusedPart()).toBe('table-button')
  })

  it.each([{ valuesTable: 'visible' }, { defaultValuesTableOpen: true }])(
    'has the links in the markup of the server: %o',
    async (table) => {
      const html = await renderToString(
        createSSRApp(() =>
          h(chart.component as Component, {
            label: 'Closures',
            activatable: true,
            ...chart.data,
            ...table,
            getValueHref: pathOf,
          }),
        ),
      )
      const host = document.createElement('div')
      host.innerHTML = html
      expect(host.querySelectorAll('td a[href], th a[href]')).toHaveLength(6)
      expect(host.querySelectorAll('td button, th button')).toHaveLength(0)
    },
  )
})
