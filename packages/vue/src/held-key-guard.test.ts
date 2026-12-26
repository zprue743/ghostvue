import { describe, expect, it } from 'vitest'

import { createHeldKeyGuard } from './held-key-guard'

function press(target: EventTarget, key: string, repeat = false): boolean {
  return target.dispatchEvent(
    new KeyboardEvent('keydown', { key, repeat, cancelable: true }),
  )
}

describe('createHeldKeyGuard', () => {
  it('stops a Space that went down on another button', () => {
    const guard = createHeldKeyGuard()
    const [first, second] = [new EventTarget(), new EventTarget()]
    for (const target of [first, second]) {
      target.addEventListener('keydown', (event) => {
        guard(event as KeyboardEvent)
      })
    }
    expect(press(first, ' ')).toBe(true)
    expect(press(first, ' ', true)).toBe(true)
    expect(press(second, ' ', true)).toBe(false)
    // Its own press works again.
    expect(press(second, ' ')).toBe(true)
    expect(press(second, ' ', true)).toBe(true)
    expect(press(second, 'Enter', true)).toBe(false)
  })
})
