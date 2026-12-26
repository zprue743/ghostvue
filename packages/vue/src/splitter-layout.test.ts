import { describe, expect, it } from 'vitest'

import {
  getSplitterLimits,
  measureLength,
  resolveSplitterSize,
  roundSplitterSize,
  toSplitterCss,
} from './splitter-layout'

describe('splitter layout', () => {
  it('takes the first usable size, within 0 to 100', () => {
    expect(resolveSplitterSize(30, 50)).toBe(30)
    expect(resolveSplitterSize(Number.NaN, 40)).toBe(40)
    expect(resolveSplitterSize('30', null)).toBe(50)
    expect(resolveSplitterSize(Infinity, 20)).toBe(20)
    expect(resolveSplitterSize(140, 50)).toBe(100)
    expect(resolveSplitterSize(-3, 50)).toBe(0)
  })

  it('reads lengths, and treats a broken one as no limit', () => {
    expect(toSplitterCss(10)).toBe('10%')
    expect(toSplitterCss('200px')).toBe('200px')
    expect(toSplitterCss(-5)).toBe('0%')
    expect(toSplitterCss(Number.NaN)).toBe('0%')
  })

  it('applies both limits and the size of the handle', () => {
    expect(getSplitterLimits(50, 10, '300px', 1000, 10)).toEqual({
      now: 50,
      min: 10,
      max: 69,
    })
    expect(getSplitterLimits(90, 10, '300px', 1000, 10).now).toBe(69)
    expect(getSplitterLimits(2, '100px', 10, 1000, 0).now).toBe(10)
  })

  it('shares the space in proportion when both limits do not fit', () => {
    expect(getSplitterLimits(80, '300px', '100px', 200, 0)).toEqual({
      now: 75,
      min: 75,
      max: 75,
    })
    expect(getSplitterLimits(80, 80, 80, 1000, 20).now).toBeCloseTo(49)
  })

  it('does not know pixel limits before it is measured', () => {
    expect(getSplitterLimits(80, '300px', 10, 0, 0)).toEqual({
      now: 80,
      min: 0,
      max: 90,
    })
  })

  it('rounds to two decimals without leaving the limits', () => {
    const limits = { now: 50, min: 33.333, max: 66.668 }
    expect(roundSplitterSize(41.23456, limits)).toBe(41.23)
    expect(roundSplitterSize(10, limits)).toBe(33.34)
    expect(roundSplitterSize(90, limits)).toBe(66.66)
    expect(
      roundSplitterSize(90, { now: 33.333, min: 33.333, max: 33.333 }),
    ).toBe(33.333)
  })

  it('measures with and without padding and borders, for both box models', () => {
    const element = document.createElement('div')
    document.body.append(element)
    element.style.cssText =
      'width: 100px; height: 50px; padding: 5px 10px; border: 1px solid'
    expect(measureLength(element, true)).toEqual({ inner: 100, outer: 122 })
    expect(measureLength(element, false)).toEqual({ inner: 50, outer: 62 })
    element.style.boxSizing = 'border-box'
    expect(measureLength(element, true)).toEqual({ inner: 78, outer: 100 })
    element.remove()
  })
})
