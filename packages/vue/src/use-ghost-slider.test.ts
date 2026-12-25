import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import type { GhostSliderValue } from './ghost-slider'
import GhostSlider from './GhostSlider.vue'
import { useGhostSlider } from './use-ghost-slider'

describe('useGhostSlider (via GhostSlider)', () => {
  it('snaps pointer-free writes to the configured step', async () => {
    let modelValue = 0
    const wrapper = mount(GhostSlider, {
      props: {
        modelValue,
        step: 5,
        'onUpdate:modelValue': (next: GhostSliderValue) => {
          if (typeof next === 'number') {
            modelValue = next
            void wrapper.setProps({ modelValue: next })
          }
        },
      },
      attrs: { 'aria-label': 'Gain' },
    })

    const thumb = wrapper.get('[role="slider"]')
    await thumb.trigger('keydown', { key: 'End' })
    expect(thumb.attributes('aria-valuenow')).toBe('100')
    await thumb.trigger('keydown', { key: 'ArrowLeft' })
    expect(thumb.attributes('aria-valuenow')).toBe('95')
  })

  it('does not let the low range thumb pass the high thumb', async () => {
    const modelValue: GhostSliderValue = [20, 80]
    const wrapper = mount(GhostSlider, {
      props: {
        range: true,
        modelValue,
        step: 5,
        'onUpdate:modelValue': (next: GhostSliderValue) => {
          if (Array.isArray(next)) {
            void wrapper.setProps({ modelValue: [next[0], next[1]] as const })
          }
        },
      },
      attrs: { 'aria-label': 'Band' },
    })

    const low = wrapper.findAll('[role="slider"]')[0]
    await low?.trigger('keydown', { key: 'End' })
    const high = wrapper.findAll('[role="slider"]')[1]
    expect(low?.attributes('aria-valuenow')).toBe('80')
    expect(high?.attributes('aria-valuenow')).toBe('80')
  })

  /** Presses keys on one uncontrolled thumb and reads the value after each. */
  async function valuesAfter(
    props: { min: number; max: number; step: number; defaultValue: number },
    keys: readonly string[],
  ): Promise<number[]> {
    const wrapper = mount(GhostSlider, {
      props,
      attrs: { 'aria-label': 'Point' },
    })
    const thumb = wrapper.get('[role="slider"]')
    const values: number[] = []
    for (const key of keys) {
      await thumb.trigger('keydown', { key })
      values.push(Number(thumb.attributes('aria-valuenow')))
    }
    return values
  }

  it('keeps one-unit steps at the scale of millisecond timestamps', async () => {
    const min = 1_700_000_000_000
    const max = min + 100
    expect(
      await valuesAfter({ min, max, step: 1, defaultValue: min }, [
        'ArrowLeft',
        'ArrowRight',
        'ArrowRight',
        'ArrowLeft',
        'End',
        'ArrowRight',
        'ArrowLeft',
        'Home',
      ]),
    ).toEqual([min, min + 1, min + 2, min + 1, max, max, max - 1, min])
  })

  it('keeps one-unit steps up to the largest safe integer', async () => {
    const max = Number.MAX_SAFE_INTEGER
    expect(
      await valuesAfter({ min: max - 3, max, step: 1, defaultValue: max }, [
        'ArrowLeft',
        'ArrowLeft',
        'ArrowRight',
      ]),
    ).toEqual([max - 1, max - 2, max - 1])
  })

  it('keeps large integers in a range with controlled values', () => {
    const min = 1_700_000_000_000
    const wrapper = mount(GhostSlider, {
      props: {
        range: true,
        min,
        max: min + 100,
        modelValue: [min + 1, min + 99] as const,
      },
      attrs: { 'aria-label': 'Window' },
    })
    expect(
      wrapper
        .findAll('[role="slider"]')
        .map((thumb) => Number(thumb.attributes('aria-valuenow'))),
    ).toEqual([min + 1, min + 99])
  })

  it('keeps fractional steps free of floating-point noise', async () => {
    const right = ['ArrowRight', 'ArrowRight', 'ArrowRight']
    expect(
      await valuesAfter({ min: 0, max: 1, step: 0.1, defaultValue: 0 }, right),
    ).toEqual([0.1, 0.2, 0.3])
    // The minimum can carry more decimals than the step.
    expect(
      await valuesAfter(
        { min: 0.05, max: 1, step: 0.1, defaultValue: 0.05 },
        right,
      ),
    ).toEqual([0.15, 0.25, 0.35])
    // Exponent notation has no decimal point to count from.
    expect(
      await valuesAfter(
        { min: 0, max: 1e-6, step: 1e-7, defaultValue: 0 },
        right,
      ),
    ).toEqual([1e-7, 2e-7, 3e-7])
    // Fractional seconds since the epoch need 13 significant digits.
    expect(
      await valuesAfter(
        {
          min: 1_700_000_000,
          max: 1_700_000_001,
          step: 0.001,
          defaultValue: 1_700_000_000,
        },
        right,
      ),
    ).toEqual([1_700_000_000.001, 1_700_000_000.002, 1_700_000_000.003])
    // A computed step brings its own noise, which rounding still removes.
    expect(
      await valuesAfter(
        { min: 0, max: 3, step: 0.1 + 0.2, defaultValue: 0 },
        right,
      ),
    ).toEqual([0.3, 0.6, 0.9])
  })

  it('ends on the last step below a maximum that is off the grid', async () => {
    expect(
      await valuesAfter({ min: 0, max: 1, step: 0.3, defaultValue: 0.9 }, [
        'End',
        'ArrowLeft',
      ]),
    ).toEqual([0.9, 0.6])
  })

  it('updates only its own hidden inputs, wherever the app renders them', async () => {
    const model = ref<GhostSliderValue>([10, 90])
    const other = (name: string, value: string) =>
      h('input', { type: 'hidden', name, value })
    const wrapper = mount(
      defineComponent({
        setup() {
          const root = ref<HTMLElement | null>(null)
          const slider = useGhostSlider({
            modelValue: model,
            range: true,
            name: 'low',
            nameMax: 'high',
            root,
          })
          return () =>
            h('div', { ref: root }, [
              other('before', 'a'),
              ...slider.inputProps.value.map((props) => h('input', props)),
              other('after', 'b'),
            ])
        },
      }),
    )
    model.value = [20, 80]
    await nextTick()
    await nextTick()

    expect(
      wrapper
        .findAll<HTMLInputElement>('input')
        .map(({ element }) => [element.name, element.value]),
    ).toEqual([
      ['before', 'a'],
      ['low', '20'],
      ['high', '80'],
      ['after', 'b'],
    ])
  })
})
