/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import {
  addValues,
  findRecoveryTarget,
  rangeValues,
  removeValues,
  toggleAllValues,
  toggleValue,
} from './listbox-selection'

const ORDER = ['a', 'b', 'c', 'd', 'e']
const enabledExceptC = (value: string) => value !== 'c'

describe('listbox selection math', () => {
  it('computes an inclusive range from anchor to focus in both directions', () => {
    expect(rangeValues(ORDER, 'b', 'd', () => true)).toEqual(['b', 'c', 'd'])
    expect(rangeValues(ORDER, 'd', 'b', () => true)).toEqual(['b', 'c', 'd'])
  })

  it('skips disabled options inside a range but keeps a disabled end as a position', () => {
    expect(rangeValues(ORDER, 'a', 'e', enabledExceptC)).toEqual([
      'a',
      'b',
      'd',
      'e',
    ])
    expect(rangeValues(ORDER, 'c', 'e', enabledExceptC)).toEqual(['d', 'e'])
  })

  it('returns no range when an end is not mounted', () => {
    expect(rangeValues(ORDER, 'gone', 'b', () => true)).toEqual([])
  })

  it('appends new values in the given order without duplicates', () => {
    expect(addValues(['d', 'a'], ['a', 'b', 'c'])).toEqual(['d', 'a', 'b', 'c'])
  })

  it('removes values in place and collapses duplicates', () => {
    expect(removeValues(['a', 'b', 'a', 'c'], ['b'])).toEqual(['a', 'c'])
  })

  it('toggles by appending or removing every occurrence', () => {
    expect(toggleValue(['b'], 'a')).toEqual(['b', 'a'])
    expect(toggleValue(['a', 'b', 'a'], 'a')).toEqual(['b'])
  })

  it('selects every enabled mounted option and keeps unmounted members', () => {
    expect(toggleAllValues(['hidden', 'c'], ['a', 'b', 'c'])).toEqual([
      'hidden',
      'c',
      'a',
      'b',
    ])
  })

  it('deselects them all when every one is selected, keeping unmounted members', () => {
    expect(toggleAllValues(['b', 'hidden', 'a'], ['a', 'b'])).toEqual([
      'hidden',
    ])
  })

  it('treats an empty enabled list as select-all of nothing', () => {
    expect(toggleAllValues(['x'], [])).toEqual(['x'])
  })

  it('never mutates its inputs, including frozen arrays', () => {
    const current = Object.freeze(['a'])
    expect(toggleValue(current, 'b')).toEqual(['a', 'b'])
    expect(current).toEqual(['a'])
  })

  describe('focus recovery target', () => {
    const all = () => true

    it('picks the first survivor after the removed option', () => {
      const ordered = ['a', 'b', 'd', 'e']
      expect(findRecoveryTarget(ORDER, 2, ordered, all)).toBe('d')
    })

    it('skips several removed options at once', () => {
      expect(findRecoveryTarget(ORDER, 1, ['a', 'e'], all)).toBe('e')
    })

    it('skips an unavailable successor to the next one after it', () => {
      const ordered = ['a', 'b', 'd', 'e']
      expect(findRecoveryTarget(ORDER, 2, ordered, (v) => v !== 'd')).toBe('e')
    })

    it('falls back to the nearest survivor before it', () => {
      expect(findRecoveryTarget(ORDER, 3, ['a', 'b'], all)).toBe('b')
    })

    it('prefers new entries contiguously before the successor', () => {
      expect(findRecoveryTarget(['a', 'b', 'd'], 1, ['a', 'c', 'd'], all)).toBe(
        'c',
      )
      expect(
        findRecoveryTarget(['a', 'b', 'd'], 1, ['a', 'x', 'c', 'd'], all),
      ).toBe('x')
    })

    it('follows the successor when survivors are reordered', () => {
      expect(findRecoveryTarget(['a', 'b', 'c'], 1, ['c', 'a'], all)).toBe('c')
    })

    it('prefers new entries directly after the predecessor when no successor survives', () => {
      expect(findRecoveryTarget(['a', 'b'], 1, ['a', 'c'], all)).toBe('c')
      expect(
        findRecoveryTarget(['a', 'b'], 1, ['a', 'c'], (v) => v !== 'c'),
      ).toBe('a')
    })

    it('returns undefined (entry rule, else the root) when nothing from before survives', () => {
      expect(findRecoveryTarget(['b'], 0, ['c'], all)).toBeUndefined()
      expect(findRecoveryTarget(ORDER, 0, [], all)).toBeUndefined()
    })
  })
})
