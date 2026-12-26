/** @vitest-environment node */

import { afterEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'

import { useGhostMeter } from './use-ghost-meter'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useGhostMeter', () => {
  it('follows refs and getters, and gives the app the level it renders', () => {
    const value = ref(10)
    const max = ref(50)
    const { context, rootProps, indicatorProps } = useGhostMeter({
      value,
      max: () => max.value,
      high: 40,
      optimum: 0,
      valueText: ({ percent, level }) => `${String(percent)} ${String(level)}`,
    })
    expect(context.value).toEqual({
      value: 10,
      min: 0,
      max: 50,
      percent: 20,
      level: 'optimum',
    })
    value.value = 60
    expect(context.value).toMatchObject({
      value: 60,
      percent: 100,
      level: 'suboptimum',
    })
    expect(rootProps.value['aria-valuetext']).toBe('100 suboptimum')
    max.value = 120
    expect(indicatorProps.value.style.inlineSize).toBe('50%')
  })

  it('has no context for input that cannot be measured', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const valueText = vi.fn(() => 'text')
    const { context, rootProps } = useGhostMeter({
      value: Number.NaN,
      valueText,
    })
    expect(context.value).toBeNull()
    expect(rootProps.value.role).toBeUndefined()
    expect(valueText).not.toHaveBeenCalled()
  })

  it('takes a ref with a value text', () => {
    const valueText = ref('Weak')
    const { rootProps } = useGhostMeter({ value: 1, max: 4, valueText })
    expect(rootProps.value['aria-valuetext']).toBe('Weak')
    valueText.value = 'Strong'
    expect(rootProps.value['aria-valuetext']).toBe('Strong')
  })
})
