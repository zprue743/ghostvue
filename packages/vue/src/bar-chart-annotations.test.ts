import { mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type { BarChartSeries } from './ghost-bar-chart'
import GhostBarChart from './GhostBarChart.vue'

/*
 * Value labels and reference lines and bands of GhostBarChart
 * (docs/components/bar-chart-spec.md, "0.9.0 additions"). jsdom has no layout,
 * so the chart keeps its 640 × 320 one: a vertical region of 600 × 252 at
 * (40, 40), a horizontal one of 532 × 252 at (96, 40). Text there has no size
 * either; `stubText` gives it 6 pixels a character and 12 in height.
 */

type Values = readonly (number | undefined)[]

const pointsFor = (rows: readonly Values[]) =>
  (rows[0] ?? []).map((_, i) => ({
    key: `p${String(i)}`,
    label: `P${String(i)}`,
  }))
const seriesFor = (rows: readonly Values[]): BarChartSeries[] =>
  rows.map((row, s) => ({
    key: `s${String(s)}`,
    label: `S${String(s)}`,
    values: row.flatMap((value, i) =>
      value === undefined ? [] : [{ pointKey: `p${String(i)}`, value }],
    ),
  }))

let mounted: VueWrapper | undefined
afterEach(() => {
  mounted?.unmount()
  mounted = undefined
  document.body.innerHTML = ''
  Reflect.deleteProperty(SVGElement.prototype, 'getBBox')
  vi.restoreAllMocks()
})

function stubText(perCharacter = 6) {
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    configurable: true,
    value(this: SVGElement) {
      return { width: this.textContent.length * perCharacter, height: 12 }
    },
  })
}

const findings = [
  [2, 1, undefined],
  [3, 6, 4],
]
const chartProps = (props: Record<string, unknown>, rows = findings) => ({
  label: 'Findings',
  series: seriesFor(rows),
  points: pointsFor(rows),
  ...props,
})
async function setup(
  props: Record<string, unknown> = {},
  rows: readonly Values[] = findings,
) {
  mounted = mount(GhostBarChart, {
    props: {
      ...chartProps(props),
      ...{ series: seriesFor(rows), points: pointsFor(rows) },
    },
    attachTo: document.body,
  })
  await nextTick()
  return mounted
}
const texts = (wrapper: VueWrapper, part: string) =>
  wrapper.findAll(`[data-part="${part}"]`).map((found) => found.text())

describe('GhostBarChart value labels', () => {
  it.each([
    ['stacked', {}, ['5', '7', '4, incomplete']],
    ['stacked without totals', { totals: false }, []],
    ['grouped', { layout: 'grouped' }, ['2', '1', '3', '6', '4']],
    ['percent', { layout: 'percent' }, []],
    ['one shown series', { hiddenSeries: ['s1'] }, ['2', '1']],
  ])('prints the values of %s', async (_, props, expected) => {
    stubText()
    const wrapper = await setup({ valueLabels: true, ...props })
    expect(texts(wrapper, 'value-label')).toEqual(expected)
  })

  it('names the series of a single bar, not of a stack', async () => {
    stubText()
    const wrapper = await setup({ valueLabels: true, layout: 'grouped' })
    const indices = () =>
      wrapper
        .findAll('[data-part="value-label"]')
        .map((found) => found.attributes('data-series-index'))
    expect(indices()).toEqual(['0', '0', '1', '1', '1'])
    await wrapper.setProps({ layout: 'stacked' })
    await nextTick()
    expect(indices()).toEqual([undefined, undefined, undefined])
    await wrapper.setProps({ hiddenSeries: ['s0'] })
    await nextTick()
    // The place in the full list, also while another one is hidden.
    expect(indices()).toEqual(['1', '1', '1'])
  })

  it('drops all labels when one does not fit, and brings them back', async () => {
    stubText()
    const wrapper = await setup({ valueLabels: true })
    const names = () =>
      wrapper
        .findAll('[role="gridcell"]')
        .map((cell) => cell.attributes('aria-label'))
    const before = names()
    expect(texts(wrapper, 'value-label')).toHaveLength(3)
    stubText(60)
    await wrapper.setProps({
      formatValue: (value: number) => `${String(value)} findings`,
    })
    await nextTick()
    expect(texts(wrapper, 'value-label')).toEqual([])
    stubText()
    await wrapper.setProps({ formatValue: undefined })
    await nextTick()
    expect(texts(wrapper, 'value-label')).toHaveLength(3)
    expect(names()).toEqual(before)
    // The measuring element is gone.
    expect(wrapper.findAll('[data-part="drawing"] > text')).toHaveLength(3)
  })

  it('has none in server markup or without a text size', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(GhostBarChart, chartProps({ valueLabels: true })),
      }),
    )
    expect(html).not.toContain('value-label')
    const wrapper = await setup({ valueLabels: true })
    expect(texts(wrapper, 'value-label')).toEqual([])
  })
})

describe('GhostBarChart reference lines and bands', () => {
  const references = {
    referenceLines: [
      { value: 10, label: 'Target' },
      { value: 2, label: 'Minimum' },
    ],
    referenceBands: [{ from: 3, to: 12.5, label: 'Usual' }],
  }

  it('names them once in the summary and once in the caption', async () => {
    const wrapper = await setup({
      ...references,
      valuesTable: 'visible',
      activatable: true,
      hiddenSeries: ['s1'],
    })
    expect(wrapper.get('[data-part="summary"]').text()).toMatch(
      /Press Enter to open a value\. Reference lines: Target at 10, Minimum at 2\. Reference band: Usual from 3 to 12\.5\. Hidden: S1\.$/,
    )
    expect(wrapper.get('caption').text()).toBe(
      'Findings, exact values Reference lines: Target at 10, Minimum at 2. Reference band: Usual from 3 to 12.5.',
    )
    expect(wrapper.get('[role="grid"]').text()).not.toContain('Target')
  })

  it('draws bands behind the bars and lines over them, with a casing', async () => {
    const wrapper = await setup(references)
    const order = wrapper
      .findAll('[data-part="drawing"] [data-part]')
      .map((found) => found.attributes('data-part') ?? '')
      .filter((part) => /reference|series/.test(part))
    expect(order).toEqual([
      'reference-band',
      'reference-band-label',
      'series',
      'series',
      'reference-line-casing',
      'reference-line',
      'reference-label',
      'reference-line-casing',
      'reference-line',
      'reference-label',
    ])
    const ends = (part: string) => {
      const { x1, x2, y1, y2 } = wrapper
        .get(`[data-part="${part}"]`)
        .attributes()
      return { x1, x2, y1, y2 }
    }
    expect(ends('reference-line-casing')).toEqual(ends('reference-line'))
    // Whole numbers keep whole ticks beside a line between them.
    expect(texts(wrapper, 'tick').slice(0, 4)).toEqual(['0', '5', '10', '15'])
  })

  it('reads shares as percents', async () => {
    const wrapper = await setup({
      layout: 'percent',
      referenceLines: [{ value: 0.995, label: 'Goal' }],
      referenceBands: [{ from: 0.2, to: 0.4, label: 'Usual' }],
    })
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: Goal at 99.5%. Reference band: Usual from 20% to 40%.',
    )
  })

  it('keeps the readout band below the labels of a row chart', async () => {
    const wrapper = await setup({ orientation: 'horizontal', ...references })
    const style = (part: string) =>
      wrapper.get<HTMLElement>(`[data-part="${part}"]`).element.style
    expect(parseFloat(style('readout-band').height)).toBeCloseTo(12.5)
    expect(parseFloat(style('grid').top)).toBeCloseTo((56 / 320) * 100)
  })

  it('warns about entries it drops and lines it cannot show', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const messages = (code: string) =>
      warn.mock.calls.map(String).filter((text) => text.includes(code))
    const wrapper = await setup({
      valueDomain: [0, 10],
      referenceLines: [
        { value: NaN, label: 'A' },
        { value: 3, label: ' ' },
        { value: 11, label: 'High' },
      ],
      referenceBands: [
        { from: 4, to: 4, label: 'B' },
        { from: 1, to: 2, label: '' },
      ],
    })
    expect(messages('GHOST158')).toHaveLength(4)
    expect(messages('GHOST158').join()).toMatch(
      /Lines\[0\] has a value .*NaN.*Lines\[1\] has an empty label.*Bands\[0\] has ends .*from 4 to 4.*Bands\[1\] has an empty label/s,
    )
    expect(messages('GHOST159').join()).toMatch(/"High" at 11 .*\[0, 10\]/)
    expect(texts(wrapper, 'reference-label')).toEqual([])
    expect(wrapper.get('[data-part="summary"]').text()).toContain(
      'Reference line: High at 11.',
    )
  })
})
