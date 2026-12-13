import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  startPointerDragSession,
  type PointerDragAxis,
  type PointerDragPoint,
  type PointerDragSession,
  type PointerDragSessionOptions,
  type PointerDragZone,
} from './pointer-drag-session'

/*
 * Behavior of the shared drag session (docs/plans/pointer-drag-session.md),
 * run for each axis with fake timers and synthetic events. jsdom has no
 * layout, scrolling or pointer capture, so the container fakes a scroll
 * range and capture, and the zone is a fixed 1000 × 1000 box.
 */

const PRESS = 500
const ZONE: PointerDragZone = { left: 0, right: 1000, top: 0, bottom: 1000 }
const MAX_SCROLL = 400

/*
 * A container with a clamped scroll range on both axes that records every
 * scroll write, and fake pointer capture.
 */
function makeContainer() {
  const element = document.createElement('div')
  document.body.append(element)
  const writes = { left: [] as number[], top: [] as number[] }
  let left = 100
  let top = 100
  let held: number | null = null
  const clamp = (value: number) => Math.max(0, Math.min(MAX_SCROLL, value))
  Object.defineProperties(element, {
    scrollLeft: {
      get: () => left,
      set: (value: number) => {
        writes.left.push(value)
        left = clamp(value)
      },
    },
    scrollTop: {
      get: () => top,
      set: (value: number) => {
        writes.top.push(value)
        top = clamp(value)
      },
    },
  })
  const capture = {
    set: vi.fn((id: number) => {
      held = id
    }),
    has: vi.fn((id: number) => held === id),
    release: vi.fn(() => {
      held = null
    }),
    /** The pointer holding capture, if any. */
    held: () => held,
  }
  element.setPointerCapture = capture.set
  element.hasPointerCapture = capture.has
  element.releasePointerCapture = capture.release
  return { container: element, writes, capture }
}

function pointer(
  type: string,
  init: PointerEventInit = {},
  target: EventTarget = window,
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    button: 0,
    buttons: type === 'pointerup' ? 0 : 1,
    pointerId: 1,
    pointerType: 'mouse',
    clientX: PRESS,
    clientY: PRESS,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

/* Movement of `distance` along the axis (horizontal for `both`). */
function along(axis: PointerDragAxis, distance: number) {
  return axis === 'y'
    ? { clientX: PRESS, clientY: PRESS + distance }
    : { clientX: PRESS + distance, clientY: PRESS }
}

/* Movement of `distance` on the axis the session ignores, if any. */
function across(axis: PointerDragAxis, distance: number) {
  return axis === 'y'
    ? { clientX: PRESS + distance, clientY: PRESS }
    : { clientX: PRESS, clientY: PRESS + distance }
}

type Listener = [EventTarget, string, unknown, boolean]

/* The unspied methods, kept so a second tracker never wraps the first. */
const originals = new WeakMap<
  EventTarget,
  {
    add: EventTarget['addEventListener']
    remove: EventTarget['removeEventListener']
  }
>()

function originalsOf(target: EventTarget) {
  let methods = originals.get(target)
  if (!methods) {
    methods = {
      add: target.addEventListener.bind(target),
      remove: target.removeEventListener.bind(target),
    }
    originals.set(target, methods)
  }
  return methods
}

/* Records adds and removes on the window, the document and the container. */
function trackListeners(...targets: EventTarget[]) {
  const added: Listener[] = []
  const removed: Listener[] = []
  const captureOf = (options: unknown) =>
    typeof options === 'boolean'
      ? options
      : Boolean((options as AddEventListenerOptions | undefined)?.capture)
  for (const target of targets) {
    const { add, remove } = originalsOf(target)
    vi.spyOn(target, 'addEventListener').mockImplementation(
      (type, listener, options) => {
        added.push([target, type, listener, captureOf(options)])
        add(type, listener, options)
      },
    )
    vi.spyOn(target, 'removeEventListener').mockImplementation(
      (type, listener, options) => {
        removed.push([target, type, listener, captureOf(options)])
        remove(type, listener, options)
      },
    )
  }
  const same = (a: Listener, b: Listener) =>
    a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3]
  return {
    added,
    /** Types added and never removed with the same listener and capture flag. */
    leftover: () =>
      added
        .filter((entry) => !removed.some((other) => same(entry, other)))
        .map(([, type]) => type),
    types: () => added.map(([target, type]) => [target, type] as const),
  }
}

function setup(
  axis: PointerDragAxis,
  press: PointerEventInit = {},
  overrides: Partial<PointerDragSessionOptions> = {},
) {
  const { container, writes, capture } = makeContainer()
  const listeners = trackListeners(window, document, container)
  const canActivate = vi.fn(() => true)
  const readZone = vi.fn((): PointerDragZone | null => ZONE)
  const onActivate = vi.fn()
  const onMove = vi.fn<(point: PointerDragPoint) => void>()
  const onFinish = vi.fn()
  const event = new PointerEvent('pointerdown', {
    pointerId: 1,
    pointerType: 'mouse',
    button: 0,
    buttons: 1,
    isPrimary: true,
    clientX: PRESS,
    clientY: PRESS,
    ...press,
  })
  const session = startPointerDragSession({
    event,
    container,
    axis,
    canActivate,
    readZone,
    onActivate,
    onMove,
    onFinish,
    ...overrides,
  })
  const pointerType = press.pointerType ?? 'mouse'
  const move = (init: PointerEventInit) =>
    pointer('pointermove', { pointerType, ...init })
  return {
    container,
    writes,
    capture,
    listeners,
    session,
    canActivate,
    readZone,
    onActivate,
    onMove,
    onFinish,
    move,
    /** Moves past the threshold on the axis and lets the first frame run. */
    activate: () => {
      move(along(axis, 10))
      vi.advanceTimersToNextFrame()
    },
  }
}

const frame = () => vi.advanceTimersToNextFrame()

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe.each(['x', 'y', 'both'] as const)(
  'pointer drag session (%s)',
  (axis) => {
    const single = axis !== 'both'
    /*
     * Cases that exist for one kind of axis only are registered only there,
     * rather than reported as skipped on the others.
     */
    const itOnSingleAxis = (name: string, test: () => void) => {
      if (single) it(name, test)
    }
    const itOnBothAxes = (name: string, test: () => void) => {
      if (!single) it(name, test)
    }

    it('activates at 4 px on the axis, then captures on the container', () => {
      const s = setup(axis)
      s.move(along(axis, 3))
      expect(s.onActivate).not.toHaveBeenCalled()
      s.move(along(axis, -3))
      expect(s.onActivate).not.toHaveBeenCalled()
      expect(s.capture.set).not.toHaveBeenCalled()
      s.move(along(axis, 4))
      expect(s.canActivate).toHaveBeenCalledTimes(1)
      expect(s.capture.set).toHaveBeenCalledWith(1)
      expect(s.onActivate).toHaveBeenCalledTimes(1)
      // `canActivate` runs before capture, `onActivate` after it.
      const order = [
        s.canActivate.mock.invocationCallOrder[0],
        s.capture.set.mock.invocationCallOrder[0],
        s.onActivate.mock.invocationCallOrder[0],
      ]
      expect(order).toEqual([...order].sort((a, b) => (a ?? 0) - (b ?? 0)))
      // Reported once synchronously at activation, since the point moved.
      expect(s.onMove).toHaveBeenCalledTimes(1)
      expect(s.onMove).toHaveBeenLastCalledWith({
        ...along(axis, 4),
        scrollX: 0,
        scrollY: 0,
      })
    })

    it('measures the threshold by distance on both axes, and by one axis otherwise', () => {
      const s = setup(axis)
      // 3 px by 3 px is 4.24 px.
      s.move({ clientX: PRESS + 3, clientY: PRESS + 3 })
      expect(s.onActivate).toHaveBeenCalledTimes(single ? 0 : 1)
    })

    itOnSingleAxis('ignores movement off the axis', () => {
      const s = setup(axis)
      s.move(across(axis, 50))
      expect(s.onActivate).not.toHaveBeenCalled()
      s.activate()
      s.onMove.mockClear()
      s.move({
        ...along(axis, 10),
        ...(axis === 'x' ? { clientY: 900 } : { clientX: 900 }),
      })
      frame()
      expect(s.onMove).not.toHaveBeenCalled()
      pointer('pointerup', {
        ...along(axis, 10),
        ...(axis === 'x' ? { clientY: 900 } : { clientX: 900 }),
      })
      expect(s.onFinish).toHaveBeenCalledWith({
        type: 'release',
        point: { ...along(axis, 10), scrollX: 0, scrollY: 0 },
      })
    })

    it('cancels a pending mouse press whose button was released elsewhere', () => {
      const s = setup(axis)
      s.move({ ...along(axis, 10), buttons: 0 })
      expect(s.onActivate).not.toHaveBeenCalled()
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
    })

    it('treats a release before activation as a click, without capture', () => {
      const s = setup(axis)
      s.move(along(axis, 2))
      pointer('pointerup', along(axis, 2))
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'click' })
      expect(s.capture.set).not.toHaveBeenCalled()
      expect(s.listeners.leftover()).toEqual([])
    })

    it('activates a touch press after a 500 ms hold with under 8 px of movement', () => {
      const s = setup(axis, { pointerType: 'touch' })
      // Touch never activates by distance; 7 px on both axes stays in the hold.
      s.move({ clientX: PRESS + 4, clientY: PRESS + 5 })
      vi.advanceTimersByTime(499)
      expect(s.onActivate).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(s.onActivate).toHaveBeenCalledTimes(1)
      expect(s.capture.set).toHaveBeenCalledWith(1)
    })

    it('abandons a touch hold at 8 px of movement on either axis', () => {
      for (const offset of [along(axis, 8), across(axis, 8)]) {
        const s = setup(axis, { pointerType: 'touch' })
        s.move(offset)
        expect(s.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
        vi.advanceTimersByTime(600)
        expect(s.onActivate).not.toHaveBeenCalled()
        expect(vi.getTimerCount()).toBe(0)
      }
    })

    it('treats a touch released before the hold as a click', () => {
      const s = setup(axis, { pointerType: 'touch' })
      vi.advanceTimersByTime(300)
      pointer('pointerup', { pointerType: 'touch' })
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'click' })
      vi.advanceTimersByTime(600)
      expect(s.onActivate).not.toHaveBeenCalled()
    })

    it('cancels without capture when canActivate returns false', () => {
      const s = setup(axis, {}, { canActivate: () => false })
      s.move(along(axis, 10))
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
      expect(s.onActivate).not.toHaveBeenCalled()
      expect(s.capture.set).not.toHaveBeenCalled()
      expect(s.listeners.leftover()).toEqual([])
    })

    it('ignores a throwing setPointerCapture', () => {
      const s = setup(axis)
      s.capture.set.mockImplementation(() => {
        throw new DOMException('gone', 'NotFoundError')
      })
      s.activate()
      expect(s.onActivate).toHaveBeenCalledTimes(1)
      pointer('pointerup', along(axis, 10))
      expect(s.onFinish).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'release' }),
      )
    })

    it('reports at most once per frame, only on change, and releases at the pointerup position', () => {
      const s = setup(axis)
      s.activate()
      s.onMove.mockClear()
      s.move(along(axis, 20))
      s.move(along(axis, 30))
      s.move(along(axis, 40))
      expect(s.onMove).not.toHaveBeenCalled()
      frame()
      expect(s.onMove).toHaveBeenCalledTimes(1)
      expect(s.onMove).toHaveBeenLastCalledWith({
        ...along(axis, 40),
        scrollX: 0,
        scrollY: 0,
      })
      // An unchanged point is not reported again.
      s.move(along(axis, 40))
      frame()
      expect(s.onMove).toHaveBeenCalledTimes(1)
      pointer('pointerup', along(axis, 55))
      expect(s.onFinish).toHaveBeenCalledTimes(1)
      expect(s.onFinish).toHaveBeenCalledWith({
        type: 'release',
        point: { ...along(axis, 55), scrollX: 0, scrollY: 0 },
      })
      expect(s.capture.release).toHaveBeenCalledWith(1)
    })

    it('follows container scroll by other means, measured from activation', () => {
      const s = setup(axis)
      // Scroll before activation is not part of the drag.
      s.container.scrollLeft = 150
      s.container.scrollTop = 150
      s.activate()
      s.onMove.mockClear()
      s.container.scrollLeft = 180
      s.container.scrollTop = 170
      s.container.dispatchEvent(new Event('scroll'))
      frame()
      expect(s.onMove).toHaveBeenCalledTimes(1)
      expect(s.onMove).toHaveBeenLastCalledWith({
        ...along(axis, 10),
        scrollX: axis === 'y' ? 0 : 30,
        scrollY: axis === 'x' ? 0 : 20,
      })
      pointer('pointerup', along(axis, 10))
      expect(s.onFinish).toHaveBeenCalledWith({
        type: 'release',
        point: {
          ...along(axis, 10),
          scrollX: axis === 'y' ? 0 : 30,
          scrollY: axis === 'x' ? 0 : 20,
        },
      })
    })

    itOnSingleAxis('does not report container scroll on the other axis', () => {
      const s = setup(axis)
      s.activate()
      s.onMove.mockClear()
      if (axis === 'x') s.container.scrollTop = 250
      else s.container.scrollLeft = 250
      s.container.dispatchEvent(new Event('scroll'))
      frame()
      expect(s.onMove).not.toHaveBeenCalled()
    })

    /* Puts the pointer `distance` inside the end edge (right or bottom). */
    const nearEnd = (distance: number) =>
      axis === 'y'
        ? { clientX: PRESS, clientY: ZONE.bottom - distance }
        : { clientX: ZONE.right - distance, clientY: PRESS }

    const scrolled = (s: ReturnType<typeof setup>) =>
      axis === 'y' ? s.container.scrollTop : s.container.scrollLeft

    it.each([
      [32, 0],
      [31, 1],
      [16, 8],
      [0, 16],
      [-20, 16],
    ])(
      'auto-scrolls %s px from the end edge by %s px a frame',
      (distance, step) => {
        const s = setup(axis)
        s.activate()
        s.move(nearEnd(distance))
        frame()
        expect(scrolled(s)).toBe(100 + step)
      },
    )

    it('auto-scrolls toward the start edge, and the nearer edge wins', () => {
      const s = setup(axis)
      s.activate()
      s.readZone.mockReturnValue({
        left: 400,
        right: 440,
        top: 400,
        bottom: 440,
      })
      // 10 px from the start edge and 30 px from the end edge.
      s.move(
        axis === 'y'
          ? { clientX: PRESS, clientY: 410 }
          : { clientX: 410, clientY: PRESS },
      )
      frame()
      expect(scrolled(s)).toBe(100 - 11)
      // Equally near both edges: the end edge wins.
      s.move(
        axis === 'y'
          ? { clientX: PRESS, clientY: 420 }
          : { clientX: 420, clientY: PRESS },
      )
      frame()
      expect(scrolled(s)).toBe(100 - 11 + 6)
    })

    it('stops at the scroll limit and requests no more frames', () => {
      const s = setup(axis)
      s.activate()
      s.move(nearEnd(0))
      for (let index = 0; index < 40; index += 1) frame()
      expect(scrolled(s)).toBe(MAX_SCROLL)
      const calls = s.readZone.mock.calls.length
      expect(vi.getTimerCount()).toBe(0)
      frame()
      expect(s.readZone).toHaveBeenCalledTimes(calls)
    })

    itOnBothAxes('scrolls both axes near a corner', () => {
      const s = setup(axis)
      s.activate()
      s.move({ clientX: ZONE.right - 16, clientY: ZONE.top + 16 })
      frame()
      expect(s.container.scrollLeft).toBe(108)
      expect(s.container.scrollTop).toBe(92)
    })

    itOnSingleAxis('never auto-scrolls the other axis', () => {
      const s = setup(axis)
      s.activate()
      s.move(
        axis === 'x'
          ? { clientX: PRESS + 10, clientY: ZONE.bottom }
          : { clientX: ZONE.right, clientY: PRESS + 10 },
      )
      frame()
      expect(axis === 'x' ? s.writes.top : s.writes.left).toEqual([])
    })

    it('calls readZone once per frame, and null means no step', () => {
      const s = setup(axis)
      s.readZone.mockReturnValue(null)
      s.activate()
      expect(s.readZone).toHaveBeenCalledTimes(1)
      s.move(nearEnd(0))
      frame()
      expect(s.readZone).toHaveBeenCalledTimes(2)
      expect(s.writes).toEqual({ left: [], top: [] })
      s.readZone.mockReturnValue(ZONE)
      s.move(nearEnd(1))
      frame()
      expect(s.readZone).toHaveBeenCalledTimes(3)
      expect(scrolled(s)).toBe(116)
    })

    it('never scrolls the window', () => {
      const scrollTo = vi
        .spyOn(window, 'scrollTo')
        .mockImplementation(() => undefined)
      const scrollBy = vi
        .spyOn(window, 'scrollBy')
        .mockImplementation(() => undefined)
      const s = setup(axis)
      s.activate()
      s.move(nearEnd(0))
      for (let index = 0; index < 5; index += 1) frame()
      expect(scrollTo).not.toHaveBeenCalled()
      expect(scrollBy).not.toHaveBeenCalled()
      expect(window.scrollX).toBe(0)
      expect(window.scrollY).toBe(0)
    })

    const interruptions: readonly [
      string,
      'pending and active' | 'active only',
      (s: ReturnType<typeof setup>) => void,
    ][] = [
      ['pointercancel', 'pending and active', () => pointer('pointercancel')],
      [
        "the container's lost capture",
        'active only',
        (s) =>
          s.container.dispatchEvent(
            new PointerEvent('lostpointercapture', { pointerId: 1 }),
          ),
      ],
      [
        'window blur',
        'pending and active',
        () => window.dispatchEvent(new Event('blur')),
      ],
      [
        'a hidden page',
        'pending and active',
        () => {
          const hidden = vi
            .spyOn(document, 'visibilityState', 'get')
            .mockReturnValue('hidden')
          document.dispatchEvent(new Event('visibilitychange'))
          hidden.mockRestore()
        },
      ],
      [
        'a second touch',
        'pending and active',
        () =>
          pointer(
            'pointerdown',
            { pointerId: 2, pointerType: 'touch', isPrimary: false },
            document.body,
          ),
      ],
      [
        'Escape',
        'active only',
        () =>
          window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }),
          ),
      ],
    ]

    it.each(interruptions)('cancels on %s (%s)', (_name, phases, interrupt) => {
      const pending = setup(axis)
      interrupt(pending)
      if (phases === 'pending and active') {
        expect(pending.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
        expect(pending.listeners.leftover()).toEqual([])
      } else {
        expect(pending.onFinish).not.toHaveBeenCalled()
        pending.session.dispose()
      }
      vi.restoreAllMocks()

      const active = setup(axis, { pointerType: 'touch' })
      vi.advanceTimersByTime(500)
      expect(active.onActivate).toHaveBeenCalledTimes(1)
      active.move({ clientX: PRESS + 20, clientY: PRESS + 20 })
      interrupt(active)
      expect(active.onFinish).toHaveBeenCalledTimes(1)
      expect(active.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
      expect(active.capture.held()).toBeNull()
      expect(active.listeners.leftover()).toEqual([])
      expect(vi.getTimerCount()).toBe(0)
      // A later release ends nothing twice.
      pointer('pointerup', { pointerType: 'touch' })
      expect(active.onFinish).toHaveBeenCalledTimes(1)
    })

    it('prevents Escape only while active', () => {
      const s = setup(axis)
      const early = new KeyboardEvent('keydown', {
        key: 'Escape',
        cancelable: true,
      })
      window.dispatchEvent(early)
      expect(early.defaultPrevented).toBe(false)
      expect(s.onFinish).not.toHaveBeenCalled()
      s.activate()
      const other = new KeyboardEvent('keydown', {
        key: 'Enter',
        cancelable: true,
      })
      window.dispatchEvent(other)
      expect(other.defaultPrevented).toBe(false)
      const escape = new KeyboardEvent('keydown', {
        key: 'Escape',
        cancelable: true,
      })
      window.dispatchEvent(escape)
      expect(escape.defaultPrevented).toBe(true)
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
      const after = new KeyboardEvent('keydown', {
        key: 'Escape',
        cancelable: true,
      })
      window.dispatchEvent(after)
      expect(after.defaultPrevented).toBe(false)
    })

    it("ignores the pressed element's bubbled capture loss and another pointer's", () => {
      const s = setup(axis, { pointerType: 'touch' })
      const pressed = document.createElement('div')
      s.container.append(pressed)
      vi.advanceTimersByTime(500)
      pressed.dispatchEvent(
        new PointerEvent('lostpointercapture', { pointerId: 1, bubbles: true }),
      )
      s.container.dispatchEvent(
        new PointerEvent('lostpointercapture', { pointerId: 7 }),
      )
      expect(s.onFinish).not.toHaveBeenCalled()
      s.container.dispatchEvent(
        new PointerEvent('lostpointercapture', { pointerId: 1 }),
      )
      expect(s.onFinish).toHaveBeenCalledWith({ type: 'cancel' })
    })

    it('ignores events of other pointers and a second mouse press', () => {
      const s = setup(axis)
      s.move({ ...along(axis, 50), pointerId: 9 })
      pointer('pointerup', { pointerId: 9 })
      pointer('pointercancel', { pointerId: 9 })
      pointer(
        'pointerdown',
        { pointerId: 9, pointerType: 'mouse' },
        document.body,
      )
      expect(s.onActivate).not.toHaveBeenCalled()
      expect(s.onFinish).not.toHaveBeenCalled()
    })

    it('blocks touchmove for touch sessions only, only while active, only when cancelable', () => {
      const touchmove = (cancelable = true) => {
        const event = new TouchEvent('touchmove', { bubbles: true, cancelable })
        document.body.dispatchEvent(event)
        return event.defaultPrevented
      }
      const mouse = setup(axis)
      mouse.activate()
      expect(touchmove()).toBe(false)
      mouse.session.dispose()

      const touch = setup(axis, { pointerType: 'touch' })
      expect(touchmove()).toBe(false)
      vi.advanceTimersByTime(500)
      expect(touchmove()).toBe(true)
      expect(touchmove(false)).toBe(false)
      pointer('pointerup', { pointerType: 'touch' })
      expect(touch.onFinish).toHaveBeenCalledWith({
        type: 'release',
        point: { clientX: PRESS, clientY: PRESS, scrollX: 0, scrollY: 0 },
      })
      expect(touchmove()).toBe(false)
    })

    it('dispose() is silent and idempotent in each phase', () => {
      const pending = setup(axis, { pointerType: 'touch' })
      pending.session.dispose()
      pending.session.dispose()
      vi.advanceTimersByTime(600)
      expect(pending.onActivate).not.toHaveBeenCalled()
      expect(pending.onFinish).not.toHaveBeenCalled()
      expect(pending.listeners.leftover()).toEqual([])
      vi.restoreAllMocks()

      const active = setup(axis)
      active.activate()
      active.move(nearEnd(0))
      active.session.dispose()
      active.session.dispose()
      expect(vi.getTimerCount()).toBe(0)
      expect(active.capture.held()).toBeNull()
      expect(active.listeners.leftover()).toEqual([])
      pointer('pointerup', along(axis, 10))
      expect(active.onFinish).not.toHaveBeenCalled()

      const ended = setup(axis)
      pointer('pointerup')
      ended.session.dispose()
      expect(ended.onFinish).toHaveBeenCalledTimes(1)
    })

    describe('dispose() inside a callback', () => {
      function expectSilentEnd(s: ReturnType<typeof setup>, writes: number) {
        expect(vi.getTimerCount()).toBe(0)
        expect(s.writes.left.length + s.writes.top.length).toBe(writes)
        expect(s.listeners.leftover()).toEqual([])
        expect(s.capture.held()).toBeNull()
        const counts = [
          s.onActivate.mock.calls.length,
          s.onMove.mock.calls.length,
          s.readZone.mock.calls.length,
        ]
        s.move(nearEnd(0))
        s.container.dispatchEvent(new Event('scroll'))
        frame()
        pointer('pointerup', nearEnd(0))
        expect([
          s.onActivate.mock.calls.length,
          s.onMove.mock.calls.length,
          s.readZone.mock.calls.length,
        ]).toEqual(counts)
        expect(s.onFinish).not.toHaveBeenCalled()
      }

      it('canActivate: its answer is ignored and onFinish is not called', () => {
        const held: { session?: PointerDragSession } = {}
        const s = setup(
          axis,
          {},
          {
            canActivate: () => {
              held.session?.dispose()
              return true
            },
          },
        )
        held.session = s.session
        s.move(along(axis, 10))
        expect(s.onActivate).not.toHaveBeenCalled()
        expect(s.capture.set).not.toHaveBeenCalled()
        expectSilentEnd(s, 0)
      })

      it('onActivate: no report and no frame follow', () => {
        const held: { session?: PointerDragSession } = {}
        const s = setup(axis, {}, { onActivate: () => held.session?.dispose() })
        held.session = s.session
        s.move(nearEnd(0))
        expect(s.readZone).not.toHaveBeenCalled()
        expectSilentEnd(s, 0)
      })

      it('onMove: no frame and no scroll write follow', () => {
        const held: { session?: PointerDragSession } = {}
        const onMove = vi.fn(() => {
          if (onMove.mock.calls.length === 2) held.session?.dispose()
        })
        const s = setup(axis, {}, { onMove })
        held.session = s.session
        s.move(along(axis, 10))
        s.move(nearEnd(0))
        // This frame scrolls once, then reports; the report disposes.
        frame()
        expect(onMove).toHaveBeenCalledTimes(2)
        expectSilentEnd(s, 1)
      })

      it('readZone: no scroll write and no report follow', () => {
        const held: { session?: PointerDragSession } = {}
        const readZone = vi.fn(() => {
          held.session?.dispose()
          return ZONE
        })
        const s = setup(axis, {}, { readZone })
        held.session = s.session
        s.move(along(axis, 10))
        s.onMove.mockClear()
        s.move(nearEnd(0))
        frame()
        expect(readZone).toHaveBeenCalledTimes(1)
        expect(s.onMove).not.toHaveBeenCalled()
        expectSilentEnd(s, 0)
      })
    })

    it('adds the pending listeners at the press, the rest at activation, and removes all on each exit', () => {
      const s = setup(axis, { pointerType: 'touch' })
      const pendingTypes = s.listeners
        .types()
        .map(([, type]) => type)
        .sort()
      expect(pendingTypes).toEqual(
        [
          'blur',
          'pointercancel',
          'pointerdown',
          'pointermove',
          'pointerup',
          'visibilitychange',
        ].sort(),
      )
      vi.advanceTimersByTime(500)
      const activeTypes = s.listeners
        .types()
        .slice(pendingTypes.length)
        .map(
          ([target, type]) =>
            `${target === s.container ? 'container' : target === window ? 'window' : 'document'} ${type}`,
        )
        .sort()
      expect(activeTypes).toEqual(
        [
          'window keydown',
          'container lostpointercapture',
          'container scroll',
          'window touchmove',
        ].sort(),
      )
      pointer('pointerup', { pointerType: 'touch' })
      expect(s.listeners.leftover()).toEqual([])

      // Mouse sessions add no touchmove blocker.
      const mouse = setup(axis)
      mouse.activate()
      expect(mouse.listeners.types().map(([, type]) => type)).not.toContain(
        'touchmove',
      )
    })
  },
)
