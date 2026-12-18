import { describe, expect, it } from 'vitest'

import {
  isScrollSpyScrollable,
  resolveScrollSpyActiveIndex,
  resolveScrollSpyProgress,
  resolveScrollSpyProbeY,
  resolveScrollSpySegmentProgress,
  resolveScrollSpyTravelDirection,
} from './scroll-spy-motion'

describe('resolveScrollSpyProbeY', () => {
  it('treats values in (0, 1] as a viewport fraction', () => {
    expect(resolveScrollSpyProbeY(100, 0.4)).toBe(40)
  })

  it('treats zero and values above one as pixel offsets', () => {
    expect(resolveScrollSpyProbeY(100, 0)).toBe(0)
    expect(resolveScrollSpyProbeY(100, 48)).toBe(48)
  })
})

describe('resolveScrollSpyProgress', () => {
  it('clamps at 0 and 1', () => {
    expect(resolveScrollSpyProgress(-10, 1000, 200)).toBe(0)
    expect(resolveScrollSpyProgress(1000, 1000, 200)).toBe(1)
  })

  it('returns 0 when the container is not scrollable', () => {
    expect(resolveScrollSpyProgress(0, 200, 400)).toBe(0)
  })
})

describe('resolveScrollSpyActiveIndex', () => {
  it('selects the last crossing section for both scroll directions', () => {
    const probe = 160
    const atTop = [probe + 40, probe + 80, probe + 120]
    expect(resolveScrollSpyActiveIndex(atTop, 400, 0.05, 0.4)).toBe(0)

    const midPage = [40, 10, -40]
    expect(resolveScrollSpyActiveIndex(midPage, 400, 0.5, 0.4)).toBe(2)

    const atEnd = [40, 10, -40]
    expect(resolveScrollSpyActiveIndex(atEnd, 400, 0.995, 0.4)).toBe(2)
  })

  it('forces the final section active at endThreshold', () => {
    const tops = [300, 200, 100]
    expect(resolveScrollSpyActiveIndex(tops, 400, 0.995)).toBe(2)
  })

  it('returns 0 for empty targets', () => {
    expect(resolveScrollSpyActiveIndex([], 400, 0.5)).toBe(0)
  })
})

/*
 * A 400px viewport with the default 0.4 probe puts the reading line at 160px.
 * A 400px hero sits above three sections whose document offsets are 400, 800
 * and 1200, so their tops at scroll offset `s` are `offset - s`.
 */
function heroTops(scrollTop: number): number[] {
  return [400, 800, 1200].map((offset) => offset - scrollTop)
}

describe('resolveScrollSpyActiveIndex with beforeFirst', () => {
  it('keeps the first section active above it by default and with first', () => {
    expect(resolveScrollSpyActiveIndex(heroTops(0), 400, 0)).toBe(0)
    expect(
      resolveScrollSpyActiveIndex(heroTops(0), 400, 0, 0.4, 0.995, 'first'),
    ).toBe(0)
    expect(resolveScrollSpyActiveIndex([], 400, 0, 0.4, 0.995, 'first')).toBe(0)
  })

  it('returns -1 with none until the first start edge reaches the probe line', () => {
    expect(
      resolveScrollSpyActiveIndex(heroTops(0), 400, 0, 0.4, 0.995, 'none'),
    ).toBe(-1)
    expect(
      resolveScrollSpyActiveIndex(heroTops(239), 400, 0.2, 0.4, 0.995, 'none'),
    ).toBe(-1)
    // The probe comparison is inclusive, as it is for later sections.
    expect(
      resolveScrollSpyActiveIndex(heroTops(240), 400, 0.2, 0.4, 0.995, 'none'),
    ).toBe(0)
    expect(
      resolveScrollSpyActiveIndex(heroTops(700), 400, 0.6, 0.4, 0.995, 'none'),
    ).toBe(1)
  })

  it('returns -1 after scrolling back above the first section', () => {
    const down = resolveScrollSpyActiveIndex(
      heroTops(1100),
      400,
      0.9,
      0.4,
      0.995,
      'none',
    )
    const up = resolveScrollSpyActiveIndex(
      heroTops(100),
      400,
      0.1,
      0.4,
      0.995,
      'none',
    )
    expect([down, up]).toEqual([2, -1])
  })

  it('still activates the last section at endThreshold with none', () => {
    expect(
      resolveScrollSpyActiveIndex(heroTops(0), 400, 0.995, 0.4, 0.995, 'none'),
    ).toBe(2)
  })

  it('uses pixel probe offsets with none', () => {
    expect(
      resolveScrollSpyActiveIndex([65, 300], 400, 0.1, 64, 0.995, 'none'),
    ).toBe(-1)
    expect(
      resolveScrollSpyActiveIndex([64, 300], 400, 0.1, 64, 0.995, 'none'),
    ).toBe(0)
  })

  it('returns -1 for empty targets with none', () => {
    expect(resolveScrollSpyActiveIndex([], 400, 0.5, 0.4, 0.995, 'none')).toBe(
      -1,
    )
  })
})

describe('resolveScrollSpySegmentProgress with beforeFirst', () => {
  const segment = (scrollTop: number, beforeFirst?: 'first' | 'none'): number =>
    resolveScrollSpySegmentProgress(
      heroTops(scrollTop),
      400,
      scrollTop,
      0.3,
      0.4,
      0.995,
      beforeFirst,
    )

  it('stays 0 above the first section with none', () => {
    expect(segment(0, 'none')).toBe(0)
    expect(segment(239, 'none')).toBe(0)
  })

  it('starts the first segment where the first section activates with none', () => {
    // Section 0 activates at 240 and section 1 at 640.
    expect(segment(240, 'none')).toBe(0)
    expect(segment(440, 'none')).toBe(0.25)
    expect(segment(640, 'none')).toBe(0.5)
  })

  it('is continuous from the first activation offset with none', () => {
    let previous = segment(0, 'none')
    for (let scrollTop = 1; scrollTop <= 1000; scrollTop += 1) {
      const next = segment(scrollTop, 'none')
      expect(next).toBeGreaterThanOrEqual(previous)
      expect(next - previous).toBeLessThan(0.01)
      previous = next
    }
  })

  it('keeps the default interpolation from the top of the container', () => {
    expect(segment(440)).toBe(segment(440, 'first'))
    expect(segment(440)).toBeCloseTo(440 / 640 / 2)
  })
})

describe('resolveScrollSpySegmentProgress', () => {
  it('clamps segment progress between 0 and 1', () => {
    const tops = [240, 120, 20]
    const viewport = 400
    const value = resolveScrollSpySegmentProgress(
      tops,
      viewport,
      50,
      resolveScrollSpyProgress(50, 2000, viewport),
    )
    expect(value).toBeGreaterThanOrEqual(0)
    expect(value).toBeLessThanOrEqual(1)
  })

  it('reaches 1 on the last section', () => {
    const tops = [400, 0]
    const viewport = 400
    expect(resolveScrollSpySegmentProgress(tops, viewport, 800, 1, 0.4)).toBe(1)
  })
})

describe('resolveScrollSpyTravelDirection', () => {
  it('ignores sub-pixel jitter', () => {
    expect(resolveScrollSpyTravelDirection(10, 10.25)).toBeUndefined()
  })

  it('reports down and up travel', () => {
    expect(resolveScrollSpyTravelDirection(0, 24)).toBe('down')
    expect(resolveScrollSpyTravelDirection(24, 0)).toBe('up')
  })
})

describe('isScrollSpyScrollable', () => {
  it('detects scrollable overflow', () => {
    expect(isScrollSpyScrollable(1000, 200)).toBe(true)
    expect(isScrollSpyScrollable(200, 400)).toBe(false)
  })
})
