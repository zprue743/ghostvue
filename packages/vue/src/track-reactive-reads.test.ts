/** @vitest-environment node */

import { computed, ref, shallowRef } from 'vue'
import { describe, expect, it } from 'vitest'

import { trackReactiveReads } from './track-reactive-reads'

describe('trackReactiveReads', () => {
  it('re-runs a computed when a source changes even though its value is unused', () => {
    const version = ref(0)
    // A plain array stands in for a registry read outside Vue's reactivity.
    const registry = ['a']
    let runs = 0
    const items = computed(() => {
      runs += 1
      trackReactiveReads(version)
      return [...registry]
    })

    expect(items.value).toEqual(['a'])
    registry.push('b')
    expect(items.value).toEqual(['a'])

    version.value += 1
    expect(items.value).toEqual(['a', 'b'])
    expect(runs).toBe(2)
  })

  it('tracks every source it is given, including getters', () => {
    const first = shallowRef(0)
    const second = ref('x')
    let runs = 0
    const effect = computed(() => {
      runs += 1
      trackReactiveReads(first, () => second.value)
      return runs
    })

    expect(effect.value).toBe(1)
    first.value = 1
    expect(effect.value).toBe(2)
    second.value = 'y'
    expect(effect.value).toBe(3)
  })

  it('is a plain read outside an effect', () => {
    const version = ref(0)
    expect(() => {
      trackReactiveReads(version)
    }).not.toThrow()
  })
})
