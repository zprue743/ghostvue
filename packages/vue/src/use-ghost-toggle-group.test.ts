/** @vitest-environment node */

import { ref } from 'vue'
import { describe, expect, it } from 'vitest'

import { useGhostToggleGroup } from './use-ghost-toggle-group'

describe('useGhostToggleGroup', () => {
  it('defaults multiple mode to an empty array', () => {
    const group = useGhostToggleGroup({ type: 'multiple' })
    expect(group.modelValue.value).toEqual([])
  })

  it('rejects toggling disabled registry entries', () => {
    const updates: unknown[] = []
    const group = useGhostToggleGroup({
      type: 'single',
      defaultValue: 'a',
      onValueChange: (value) => {
        updates.push(value)
      },
    })
    group.registerItem('a', false)
    group.registerItem('b', true)
    group.toggle('b')
    expect(updates).toHaveLength(0)
    expect(group.modelValue.value).toBe('a')
  })

  it('appends newly pressed values in press order, not registration order, in multiple mode', () => {
    const updates: string[][] = []
    const group = useGhostToggleGroup({
      type: 'multiple',
      onValueChange: (value) => {
        if (Array.isArray(value)) {
          updates.push(value)
        }
      },
    })
    group.registerItem('b', false)
    group.registerItem('a', false)
    group.toggle('a')
    group.toggle('b')
    expect(updates.at(-1)).toEqual(['a', 'b'])
  })

  it('clears controlled single selection to undefined', () => {
    const model = ref<string | undefined>('a')
    const updates: (string | string[] | undefined)[] = []
    const group = useGhostToggleGroup({
      type: 'single',
      modelValue: () => model.value,
      onValueChange: (next) => {
        updates.push(next)
        model.value = typeof next === 'string' ? next : undefined
      },
    })

    group.registerItem('a', false)
    group.registerItem('b', false)
    expect(group.isPressed('a')).toBe(true)

    group.toggle('a')
    expect(updates).toEqual([undefined])
    expect(model.value).toBeUndefined()
    expect(group.modelValue.value).toBeUndefined()
    expect(group.isPressed('a')).toBe(false)
  })
})
