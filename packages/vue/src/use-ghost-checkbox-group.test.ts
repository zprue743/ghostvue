/** @vitest-environment node */

import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref } from 'vue'

import { useGhostCheckboxGroup } from './use-ghost-checkbox-group'

describe('useGhostCheckboxGroup', () => {
  it('seeds uncontrolled state from a shallow copy of defaultValue', () => {
    const seed = ['mentions', 'assignments']
    const onValueChange = vi.fn()
    const group = useGhostCheckboxGroup({
      defaultValue: seed,
      onValueChange,
    })

    seed.push('digest')
    expect(group.selectedValues.value).toEqual(['mentions', 'assignments'])
    expect(group.selectedValues.value).not.toBe(seed)
    expect(group.isSelected('mentions')).toBe(true)
    expect(group.isSelected('digest')).toBe(false)
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('appends on check, filters all occurrences on uncheck, and preserves consumer arrays', () => {
    const frozen = Object.freeze(['digest', 'digest', 'legacy'])
    const onValueChange = vi.fn()
    const model = ref<readonly string[]>(frozen)

    const group = useGhostCheckboxGroup({
      modelValue: () => model.value,
      onValueChange: (next) => {
        onValueChange(next)
        model.value = next
      },
    })

    group.setSelected('mentions', true)
    expect(onValueChange).toHaveBeenLastCalledWith([
      'digest',
      'digest',
      'legacy',
      'mentions',
    ])
    expect(model.value).not.toBe(frozen)

    group.setSelected('digest', false)
    expect(onValueChange).toHaveBeenLastCalledWith(['legacy', 'mentions'])
  })

  it('ignores setSelected and toggle while disabled', () => {
    const onValueChange = vi.fn()
    const group = useGhostCheckboxGroup<'a' | 'b'>({
      defaultValue: ['a'],
      disabled: true,
      onValueChange,
    })

    group.setSelected('b', true)
    group.toggle('a')

    expect(group.selectedValues.value).toEqual(['a'])
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('restores baseline on applyFormReset and skips emit when already equal', async () => {
    const onValueChange = vi.fn()
    const defaultSeed = ['mentions']
    const group = useGhostCheckboxGroup({
      defaultValue: defaultSeed,
      onValueChange,
    })

    group.applyFormReset()
    expect(onValueChange).not.toHaveBeenCalled()

    group.toggle('digest')
    expect(onValueChange).toHaveBeenCalledTimes(1)

    group.applyFormReset()
    expect(onValueChange).toHaveBeenCalledTimes(2)
    const emitted = onValueChange.mock.calls[1]?.[0] as string[]
    expect(emitted).toEqual(['mentions'])
    expect(emitted).not.toBe(defaultSeed)

    // Controlled without defaultValue resets to [].
    const controlledModel = ref<string[]>(['a'])
    const controlledReset = vi.fn((next: string[]) => {
      controlledModel.value = next
    })
    const controlledGroup = useGhostCheckboxGroup({
      modelValue: () => controlledModel.value,
      onValueChange: controlledReset,
    })
    controlledGroup.applyFormReset()
    await nextTick()
    expect(controlledReset).toHaveBeenCalledWith([])
  })
})
