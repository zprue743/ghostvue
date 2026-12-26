/** @vitest-environment node */

import { describe, expect, it } from 'vitest'

import { createPointerTravel } from './pointer-travel'

const panel = { left: 0, right: 600, top: 50, bottom: 300 }

function travel(...points: [x: number, y: number, time: number][]) {
  const result = createPointerTravel()
  for (const [clientX, clientY, timeStamp] of points) {
    result.add({ clientX, clientY, timeStamp } as PointerEvent)
  }
  return result
}

describe('createPointerTravel', () => {
  it('sees a pointer on its way to each corner', () => {
    for (const [x, y] of [
      [600, 50],
      [600, 300],
      [0, 50],
      [0, 300],
    ] as const) {
      const at = (part: number, time: number): [number, number, number] => [
        300 + (x - 300) * part,
        20 + (y - 20) * part,
        time,
      ]
      expect(travel(at(0, 0), at(0.1, 20)).isToward(panel)).toBe(true)
    }
  })

  it('does not take a move along the row or away for one', () => {
    expect(travel([50, 20, 0], [90, 20, 20]).isToward(panel)).toBe(false)
    expect(travel([50, 48, 0], [90, 48, 20]).isToward(panel)).toBe(false)
    expect(travel([50, 20, 0], [60, 10, 20]).isToward(panel)).toBe(false)
    expect(travel([700, 20, 0], [760, 30, 20]).isToward(panel)).toBe(false)
    // This one comes closer, but goes on past the panel.
    expect(travel([700, 20, 0], [640, 20, 20]).isToward(panel)).toBe(false)
  })

  it('reads a slow diagonal from single steps', () => {
    const steps: [number, number, number][] = []
    for (let step = 0; step < 20; step += 1) {
      steps.push([
        50 + Math.ceil(step / 2),
        20 + Math.floor(step / 2),
        step * 16,
      ])
    }
    // The last step alone goes to the side.
    steps.push([61, 29, 320])
    expect(travel(...steps).isToward(panel)).toBe(true)
  })

  it('forgets where the pointer came from', () => {
    const steps = travel([50, 0, 0], [50, 30, 20], [60, 30, 400], [90, 30, 420])
    expect(steps.isToward(panel)).toBe(false)
  })

  it('knows nothing from one point, or after clear', () => {
    const steps = travel([50, 0, 0])
    expect(steps.isToward(panel)).toBe(false)
    steps.add({ clientX: 50, clientY: 20, timeStamp: 10 } as PointerEvent)
    expect(steps.isToward(panel)).toBe(true)
    steps.clear()
    expect(steps.isToward(panel)).toBe(false)
  })
})
