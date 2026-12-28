import { effectScope, nextTick, reactive, ref, shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { formatGhostCodeMessage } from './dev-codes'
import type {
  GhostStepperNavigation,
  GhostStepperStep,
  UseGhostStepperOptions,
} from './ghost-stepper'
import { useGhostStepper } from './use-ghost-stepper'

const wizard = (
  completed: readonly string[] = [],
  extra: Partial<Record<string, Partial<GhostStepperStep>>> = {},
): GhostStepperStep[] =>
  ['dates', 'guests', 'room', 'contact', 'review'].map((value) => ({
    value,
    label: value,
    completed: completed.includes(value),
    ...extra[value],
  }))

function run<TStep extends GhostStepperStep>(
  options: UseGhostStepperOptions<TStep>,
) {
  const scope = effectScope()
  const stepper = scope.run(() => useGhostStepper(options))
  if (!stepper) throw new Error('scope did not run')
  return {
    ...stepper,
    stop: () => {
      scope.stop()
    },
  }
}

const navigable = (stepper: {
  items: { value: readonly { navigable: boolean }[] }
}) => stepper.items.value.map((item) => item.navigable)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useGhostStepper', () => {
  it('resolves current > complete > incomplete with independent invalid and disabled flags', () => {
    const stepper = run({
      steps: wizard(['dates', 'guests'], {
        guests: { invalid: true },
        room: { disabled: true },
      }),
      modelValue: 'guests',
    })
    const items = stepper.items.value
    expect(items.map((item) => item.state)).toEqual([
      'complete',
      'current',
      'incomplete',
      'incomplete',
      'incomplete',
    ])
    expect(items[1]).toMatchObject({
      current: true,
      completed: true,
      invalid: true,
      disabled: false,
      position: 2,
      count: 5,
      index: 1,
    })
    expect(items[2]).toMatchObject({ disabled: true, navigable: false })
    expect(stepper.currentIndex.value).toBe(1)
    expect(stepper.currentValue.value).toBe('guests')
  })

  describe('linear reachability', () => {
    it('reaches only step 1 on a fresh wizard', () => {
      const stepper = run({ steps: wizard(), modelValue: 'dates' })
      expect(navigable(stepper)).toEqual([true, false, false, false, false])
    })

    it('reaches earlier steps, completed steps and the frontier after each completion', () => {
      const steps = ref(wizard())
      const current = ref('dates')
      const stepper = run({ steps, modelValue: current })

      steps.value = wizard(['dates'])
      current.value = 'guests'
      expect(navigable(stepper)).toEqual([true, true, false, false, false])

      steps.value = wizard(['dates', 'guests'])
      current.value = 'room'
      expect(navigable(stepper)).toEqual([true, true, true, false, false])
    })

    it('keeps the frontier reachable after going back', () => {
      const stepper = run({ steps: wizard(['dates']), modelValue: 'dates' })
      expect(navigable(stepper)).toEqual([true, true, false, false, false])
    })

    it('lets the user jump to a completed step ahead of the current one', () => {
      const stepper = run({
        steps: wizard(['dates', 'guests', 'room']),
        modelValue: 'dates',
      })
      expect(navigable(stepper)).toEqual([true, true, true, true, false])
    })

    it('does not let a disabled incomplete step block the frontier', () => {
      const stepper = run({
        steps: wizard(['dates'], { guests: { disabled: true } }),
        modelValue: 'dates',
      })
      expect(navigable(stepper)).toEqual([true, false, true, false, false])
    })

    it('keeps an invalid step reachable', () => {
      const stepper = run({
        steps: wizard(['dates', 'guests', 'room', 'contact'], {
          contact: { invalid: true },
        }),
        modelValue: 'review',
      })
      expect(navigable(stepper)).toEqual([true, true, true, true, true])
      expect(stepper.items.value[3]?.state).toBe('complete')
    })

    it('treats an unmatched current value as index -1', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const stepper = run({ steps: wizard(['dates']), modelValue: 'gone' })
      expect(stepper.currentIndex.value).toBe(-1)
      expect(stepper.currentValue.value).toBeUndefined()
      expect(stepper.items.value.some((item) => item.current)).toBe(false)
      expect(navigable(stepper)).toEqual([true, true, false, false, false])
    })
  })

  it.each<[GhostStepperNavigation, boolean[]]>([
    ['free', [true, true, false, true, true]],
    ['none', [false, false, false, false, false]],
  ])('navigation=%s', (navigation, expected) => {
    const stepper = run({
      steps: wizard([], { room: { disabled: true } }),
      modelValue: 'guests',
      navigation,
    })
    expect(navigable(stepper)).toEqual(expected)
  })

  it('makes no step navigable when the root is disabled, and keeps states', () => {
    const stepper = run({
      steps: wizard(['dates']),
      modelValue: 'guests',
      disabled: true,
    })
    expect(navigable(stepper)).toEqual([false, false, false, false, false])
    expect(stepper.items.value.map((item) => item.disabled)).toEqual([
      true,
      true,
      true,
      true,
      true,
    ])
    expect(stepper.items.value[1]?.state).toBe('current')
  })

  describe('select', () => {
    it('returns false for the current, disabled or unreachable step', () => {
      const onUpdate = vi.fn()
      const stepper = run({
        steps: wizard(['dates'], { dates: { disabled: true } }),
        modelValue: 'guests',
        onUpdateModelValue: onUpdate,
      })
      expect(stepper.select('guests')).toBe(false)
      expect(stepper.select('dates')).toBe(false)
      expect(stepper.select('room')).toBe(false)
      expect(stepper.select('missing')).toBe(false)
      expect(onUpdate).not.toHaveBeenCalled()
    })

    it('emits without changing the value when controlled', () => {
      const onUpdate = vi.fn()
      const stepper = run({
        steps: wizard(['dates']),
        modelValue: 'dates',
        onUpdateModelValue: onUpdate,
      })
      expect(stepper.select('guests')).toBe(true)
      expect(onUpdate).toHaveBeenCalledExactlyOnceWith('guests')
      expect(stepper.currentValue.value).toBe('dates')
    })

    it('updates local state when uncontrolled', () => {
      const onUpdate = vi.fn()
      const stepper = run({
        steps: wizard(),
        modelValue: undefined,
        navigation: 'free',
        onUpdateModelValue: onUpdate,
      })
      expect(stepper.currentValue.value).toBe('dates')
      expect(stepper.select('room')).toBe(true)
      expect(onUpdate).toHaveBeenCalledExactlyOnceWith('room')
      expect(stepper.currentValue.value).toBe('room')
    })
  })

  it('reads defaultValue once at setup', () => {
    const stepper = run({
      steps: wizard(),
      modelValue: undefined,
      defaultValue: 'room',
    })
    expect(stepper.currentValue.value).toBe('room')
  })

  it('resolves the first step of steps that arrive after setup, with no warning and no emit', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const onUpdate = vi.fn()
    const steps = shallowRef<GhostStepperStep[]>([])
    const stepper = run({
      steps,
      modelValue: undefined,
      onUpdateModelValue: onUpdate,
    })
    expect(stepper.currentIndex.value).toBe(-1)
    expect(stepper.items.value).toEqual([])

    steps.value = wizard()
    await nextTick()
    expect(stepper.currentValue.value).toBe('dates')
    expect(stepper.items.value[0]?.state).toBe('current')
    expect(warn).not.toHaveBeenCalled()
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('follows a reactive step object mutated in place', () => {
    const steps = reactive(wizard())
    const stepper = run({ steps: () => steps, modelValue: 'dates' })
    expect(navigable(stepper)).toEqual([true, false, false, false, false])
    const first = steps[0]
    if (!first) throw new Error('missing step')
    ;(first as { completed?: boolean }).completed = true
    expect(navigable(stepper)).toEqual([true, true, false, false, false])
  })

  describe('development warnings', () => {
    it('warns once for a duplicate value and uses the first step', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const steps = [
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
        { value: 'a', label: 'A again' },
      ]
      const stepper = run({ steps, modelValue: 'a' })
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        formatGhostCodeMessage('GHOST026', { value: 'a' }),
      )
      expect(stepper.items.value.map((item) => item.current)).toEqual([
        true,
        false,
        false,
      ])
    })

    it('warns for empty steps that name a current value and does not throw', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const stepper = run({
        steps: [] as GhostStepperStep[],
        modelValue: 'dates',
      })
      expect(stepper.items.value).toEqual([])
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        formatGhostCodeMessage('GHOST025', { value: 'dates' }),
      )
    })

    it('warns once per unmatched value', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const value = ref('gone')
      run({ steps: wizard(), modelValue: value })
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        formatGhostCodeMessage('GHOST027', { value: 'gone' }),
      )
      value.value = 'dates'
      await nextTick()
      value.value = 'gone'
      await nextTick()
      expect(warn).toHaveBeenCalledTimes(2)
    })
  })

  it('has no current step for null in a status display, without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const value = ref<string | null>(null)
    const stepper = run({
      steps: wizard(['dates', 'guests', 'room', 'contact', 'review']),
      modelValue: value,
      navigation: 'none',
    })
    expect(stepper.currentValue.value).toBeUndefined()
    expect(stepper.currentIndex.value).toBe(-1)
    expect(stepper.items.value.map((item) => item.state)).toEqual(
      Array.from({ length: 5 }, () => 'complete'),
    )
    value.value = 'review'
    await nextTick()
    expect(stepper.currentIndex.value).toBe(4)
    value.value = null
    await nextTick()
    expect(stepper.currentIndex.value).toBe(-1)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(['linear', 'free'] as const)(
    'keeps the first step current for null with %s navigation',
    (navigation) => {
      const stepper = run({ steps: wizard(), modelValue: null, navigation })
      expect(stepper.currentValue.value).toBe('dates')
      expect(navigable(stepper)[0]).toBe(true)
    },
  )
})
