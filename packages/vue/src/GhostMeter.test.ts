import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostMeterExposed,
  GhostMeterLevel,
  GhostMeterProps,
} from './ghost-meter'
import GhostMeter from './GhostMeter.vue'

let warnings: string[] = []

beforeEach(() => {
  warnings = []
  vi.spyOn(console, 'warn').mockImplementation((message: string) => {
    warnings.push(message)
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

function mountMeter(
  props: GhostMeterProps,
  attrs: Record<string, unknown> = { 'aria-label': 'Storage' },
) {
  return mount(GhostMeter, { props, attrs })
}

describe('GhostMeter', () => {
  it('renders a named meter with a rounded percentage and a filled indicator', () => {
    const wrapper = mountMeter(
      { value: 1, max: 3 },
      { 'aria-labelledby': 'storage', class: 'mine', id: 'meter' },
    )
    expect(wrapper.attributes()).toMatchObject({
      id: 'meter',
      role: 'meter',
      'aria-labelledby': 'storage',
      'aria-valuemin': '0',
      'aria-valuemax': '3',
      'aria-valuenow': '1',
      'aria-valuetext': '33%',
      'data-part': 'root',
    })
    expect(wrapper.classes().sort()).toEqual(['ghost-meter', 'mine'])
    for (const name of ['data-level', 'data-state', 'aria-hidden']) {
      expect(wrapper.attributes(name)).toBeUndefined()
    }
    const width = wrapper
      .get<HTMLElement>('[data-part="indicator"]')
      .element.style.getPropertyValue('inline-size')
    expect(Number.parseFloat(width)).toBeCloseTo(33.333, 2)
    expect(warnings).toEqual([])
  })

  it('measures the default percentage from min, also in a negative range', () => {
    expect(
      mountMeter({ value: 30, min: 20, max: 40 }).attributes('aria-valuetext'),
    ).toBe('50%')
    const cold = mountMeter({ value: -30, min: -40, max: 0 })
    expect(cold.attributes()).toMatchObject({
      'aria-valuemin': '-40',
      'aria-valuemax': '0',
      'aria-valuenow': '-30',
      'aria-valuetext': '25%',
    })
  })

  it.each([
    { value: -5, now: '0', width: '0%' },
    { value: 0, now: '0', width: '0%' },
    { value: 50, now: '50', width: '100%' },
    { value: 52, now: '50', width: '100%' },
  ])(
    'clamps the bar for $value of 50 and gives the text the real number',
    ({ value, now, width }) => {
      const wrapper = mountMeter({
        value,
        max: 50,
        valueText: (context) => `${String(context.value)} of 50`,
      })
      expect(wrapper.attributes('aria-valuenow')).toBe(now)
      expect(wrapper.attributes('aria-valuetext')).toBe(
        `${String(value)} of 50`,
      )
      expect(
        wrapper
          .get<HTMLElement>('[data-part="indicator"]')
          .element.style.getPropertyValue('inline-size'),
      ).toBe(width)
    },
  )

  // The rules of the HTML standard for <meter low="35" high="45" max="50">.
  it.each<[number | undefined, [number, GhostMeterLevel][]]>([
    [
      0,
      [
        [0, 'optimum'],
        [35, 'optimum'],
        [35.1, 'suboptimum'],
        [45, 'suboptimum'],
        [45.1, 'critical'],
        [52, 'critical'],
      ],
    ],
    [
      50,
      [
        [34.9, 'critical'],
        [35, 'suboptimum'],
        [44.9, 'suboptimum'],
        [45, 'optimum'],
        [52, 'optimum'],
      ],
    ],
    [
      40,
      [
        [34.9, 'suboptimum'],
        [35, 'optimum'],
        [45, 'optimum'],
        [45.1, 'suboptimum'],
      ],
    ],
    // On a threshold the best value is in the middle part.
    [
      35,
      [
        [34.9, 'suboptimum'],
        [35, 'optimum'],
        [45, 'optimum'],
      ],
    ],
    [
      45,
      [
        [35, 'optimum'],
        [45.1, 'suboptimum'],
      ],
    ],
    // The middle of the range, 25, is below `low`.
    [
      undefined,
      [
        [35, 'optimum'],
        [45, 'suboptimum'],
        [46, 'critical'],
      ],
    ],
  ])('with optimum %s has the level of the native meter', (optimum, rows) => {
    for (const [value, level] of rows) {
      const wrapper = mountMeter({ value, max: 50, low: 35, high: 45, optimum })
      expect(wrapper.attributes('data-level'), String(value)).toBe(level)
    }
  })

  it('has a level with one threshold, and clamps thresholds to the range', () => {
    const level = (props: GhostMeterProps) =>
      mountMeter(props).attributes('data-level')
    expect(level({ value: 90, high: 80 })).toBe('suboptimum')
    expect(level({ value: 90, high: 80, optimum: 0 })).toBe('suboptimum')
    expect(level({ value: 10, low: 20, optimum: 100 })).toBe('suboptimum')
    // `high` below `low` moves up to it, as in the native element.
    expect(level({ value: 60, low: 60, high: 40, optimum: 0 })).toBe('optimum')
    expect(level({ value: 61, low: 60, high: 40, optimum: 0 })).toBe('critical')
    expect(level({ value: 0, low: -20, optimum: -50 })).toBe('optimum')
  })

  it('takes a string value text, and falls back for an empty one', async () => {
    const wrapper = mountMeter({ value: 40, valueText: 'Strong' })
    expect(wrapper.attributes('aria-valuetext')).toBe('Strong')
    await wrapper.setProps({ valueText: '' })
    expect(wrapper.attributes('aria-valuetext')).toBe('40%')
  })

  it.each([
    { value: Number.NaN },
    { value: Number.POSITIVE_INFINITY },
    { value: 1, max: Number.NaN },
    { value: 1, min: Number.NEGATIVE_INFINITY },
    { value: 1, min: 5, max: 5 },
    { value: 1, min: 10, max: 5 },
  ])('exposes no value for unusable input %o', (props) => {
    const wrapper = mountMeter({ ...props, low: 1, valueText: 'full' })
    expect(wrapper.attributes('data-state')).toBe('unknown')
    expect(wrapper.attributes('aria-hidden')).toBe('true')
    for (const name of [
      'role',
      'data-level',
      'aria-valuemin',
      'aria-valuemax',
      'aria-valuenow',
      'aria-valuetext',
    ]) {
      expect(wrapper.attributes(name), name).toBeUndefined()
    }
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('GHOST211')
  })

  it('leaves no stale value when a measurement goes missing and comes back', async () => {
    const wrapper = mountMeter({
      value: 90,
      high: 80,
      valueText: ({ value }) => `${String(value)} used`,
    })
    await wrapper.setProps({ value: Number.NaN })
    expect(wrapper.attributes('aria-valuetext')).toBeUndefined()
    expect(wrapper.attributes('data-level')).toBeUndefined()
    await wrapper.setProps({ value: 10 })
    expect(wrapper.attributes()).toMatchObject({
      role: 'meter',
      'aria-valuetext': '10 used',
      'data-level': 'optimum',
    })
    expect(wrapper.attributes('aria-hidden')).toBeUndefined()
    expect(wrapper.attributes('data-state')).toBeUndefined()
  })

  it('ignores a threshold that is not a number, and warns', () => {
    const wrapper = mountMeter({ value: 90, high: Number.NaN })
    expect(wrapper.attributes('role')).toBe('meter')
    expect(wrapper.attributes('data-level')).toBeUndefined()
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('high is NaN')
  })

  it('warns once without a name, but only while there is something to name', async () => {
    const wrapper = mountMeter({ value: Number.NaN }, {})
    await nextTick()
    expect(warnings.join()).not.toContain('GHOST210')
    await wrapper.setProps({ value: 1 })
    await wrapper.setProps({ value: 2 })
    expect(warnings.filter((text) => text.includes('GHOST210'))).toHaveLength(1)
  })

  it('keeps its own role, state and value attributes', () => {
    const wrapper = mountMeter(
      { value: 40 },
      {
        'aria-label': 'Storage',
        role: 'progressbar',
        'aria-valuenow': '1',
        'data-level': 'critical',
        'data-state': 'mine',
      },
    )
    expect(wrapper.attributes('role')).toBe('meter')
    expect(wrapper.attributes('aria-valuenow')).toBe('40')
    expect(wrapper.attributes('data-level')).toBeUndefined()
    expect(wrapper.attributes('data-state')).toBeUndefined()
  })

  it('exposes the root element', () => {
    const wrapper = mountMeter({ value: 40 })
    const exposed = wrapper.vm as unknown as GhostMeterExposed
    expect(exposed.element).toBe(wrapper.element)
  })

  it('renders the same markup on the server and hydrates it', async () => {
    const app = {
      render: () =>
        h(GhostMeter, {
          value: 47,
          max: 50,
          low: 35,
          high: 45,
          optimum: 0,
          'aria-label': 'Storage',
        }),
    }
    const html = await renderToString(createSSRApp(app))
    expect(html).toContain('data-level="critical"')
    expect(html).toContain('inline-size:94%')
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const container = document.createElement('div')
    container.innerHTML = html
    const client = createSSRApp(app)
    client.mount(container)
    await nextTick()
    expect(warnings).toEqual([])
    expect(error).not.toHaveBeenCalled()
    client.unmount()
  })
})
