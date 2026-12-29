import { mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useGhostInteractiveSurface } from './use-ghost-interactive-surface'

const attached: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubPointerMedia(options: {
  reducedMotion?: boolean
  coarsePointer?: boolean
}) {
  const reduced = {
    matches: options.reducedMotion === true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  const coarse = {
    matches: options.coarsePointer === true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }
  vi.stubGlobal('matchMedia', (query: string) => {
    if (query.includes('prefers-reduced-motion')) return reduced
    if (query.includes('pointer: coarse')) return coarse
    return {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }
  })
  class IdleObserver {
    observe(): void {
      return undefined
    }
    disconnect(): void {
      return undefined
    }
  }
  vi.stubGlobal('IntersectionObserver', IdleObserver)
  vi.stubGlobal('ResizeObserver', IdleObserver)
  return { reduced, coarse }
}

function mountSurface(
  setup: () => unknown,
  render: () => ReturnType<typeof h>,
) {
  const wrapper = mount(
    defineComponent({
      setup() {
        setup()
        return render
      },
    }),
    { attachTo: document.body },
  )
  attached.push(wrapper)
  return wrapper
}

describe('useGhostInteractiveSurface', () => {
  it('starts idle and moves to tracking then idle on pointer enter/leave', async () => {
    stubPointerMedia({})
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    expect(rootProps.value['data-state']).toBe('idle')
    expect(rootProps.value['data-interactive']).toBe('spotlight')
    expect(rootProps.value['data-part']).toBe('root')

    const element = wrapper.get('div').element
    element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON() {
        return {}
      },
    })

    element.dispatchEvent(
      new PointerEvent('pointerenter', { clientX: 40, clientY: 25 }),
    )
    await nextTick()

    expect(rootProps.value['data-state']).toBe('tracking')
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('40px')
    expect(element.style.getPropertyValue('--ghost-pointer-y')).toBe('25px')
    expect(element.style.getPropertyValue('--ghost-pointer-nx')).toBe('-0.3')
    expect(element.style.getPropertyValue('--ghost-pointer-ny')).toBe('-0.25')

    element.dispatchEvent(new PointerEvent('pointerleave'))
    await nextTick()

    expect(rootProps.value['data-state']).toBe('idle')
    // The glow fades where the pointer left; a tilt on nx/ny settles flat.
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('40px')
    expect(element.style.getPropertyValue('--ghost-pointer-y')).toBe('25px')
    expect(element.style.getPropertyValue('--ghost-pointer-nx')).toBe('0')
    expect(element.style.getPropertyValue('--ghost-pointer-ny')).toBe('0')
  })

  type ListenerArguments = [
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ]

  /** Net listeners by event type added to `target` from now on. */
  function countListeners(target: EventTarget) {
    const counts = new Map<string, number>()
    const change = (type: string, by: number) => {
      counts.set(type, (counts.get(type) ?? 0) + by)
    }
    const add = target.addEventListener.bind(target)
    const remove = target.removeEventListener.bind(target)
    vi.spyOn(target, 'addEventListener').mockImplementation(
      (type: string, ...rest: ListenerArguments) => {
        change(type, 1)
        add(type, ...rest)
      },
    )
    vi.spyOn(target, 'removeEventListener').mockImplementation(
      (type: string, ...rest: ListenerArguments) => {
        change(type, -1)
        remove(type, ...rest)
      },
    )
    return (type: string) => counts.get(type) ?? 0
  }

  it('watches the page only while the pointer is over a surface', async () => {
    stubPointerMedia({})
    const onWindow = countListeners(window)
    const onDocument = countListeners(document)
    const pageListeners = () => [
      onWindow('scroll'),
      onWindow('resize'),
      onDocument('visibilitychange'),
    ]
    const Surface = defineComponent({
      setup() {
        const host = ref<HTMLElement | null>(null)
        const { rootProps } = useGhostInteractiveSurface(host)
        return () => h('div', { ref: host, ...rootProps.value }, 'Card')
      },
    })
    const wrapper = mountSurface(
      () => undefined,
      () =>
        h(
          'section',
          [...Array(50).keys()].map((key) => h(Surface, { key })),
        ),
    )
    await nextTick()
    const surfaces = wrapper.findAll('div').map(({ element }) => element)
    expect(surfaces).toHaveLength(50)
    expect(pageListeners()).toEqual([0, 0, 0])

    for (const element of surfaces) {
      element.dispatchEvent(new PointerEvent('pointerenter'))
      element.dispatchEvent(new PointerEvent('pointermove'))
      expect(pageListeners()).toEqual([1, 1, 1])
      element.dispatchEvent(new PointerEvent('pointerleave'))
      expect(pageListeners()).toEqual([0, 0, 0])
    }

    // Unmounting under the pointer never sees a pointerleave.
    surfaces[0]?.dispatchEvent(new PointerEvent('pointerenter'))
    expect(pageListeners()).toEqual([1, 1, 1])
    wrapper.unmount()
    attached.length = 0
    expect(pageListeners()).toEqual([0, 0, 0])
  })

  it('moves the glow when the page scrolls under a still pointer', async () => {
    stubPointerMedia({})
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']
    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()
    const element = wrapper.get('div').element
    let top = 100
    element.getBoundingClientRect = () => new DOMRect(0, top, 200, 100)

    element.dispatchEvent(
      new PointerEvent('pointerenter', { clientX: 40, clientY: 125 }),
    )
    expect(element.style.getPropertyValue('--ghost-pointer-y')).toBe('25px')

    top = 70
    document.dispatchEvent(new Event('scroll'))
    window.dispatchEvent(new Event('scroll'))
    // Several scroll events share one frame.
    expect(frames).toHaveLength(1)
    frames[0]?.(0)
    expect(element.style.getPropertyValue('--ghost-pointer-y')).toBe('55px')

    element.dispatchEvent(new PointerEvent('pointerleave'))
    top = 0
    window.dispatchEvent(new Event('scroll'))
    expect(frames).toHaveLength(1)
    expect(element.style.getPropertyValue('--ghost-pointer-y')).toBe('55px')
  })

  it('keeps the sample under a still pointer when the host resizes', async () => {
    stubPointerMedia({})
    const resized: ResizeObserverCallback[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: ResizeObserverCallback) {
          resized.push(callback)
        }
        observe(): void {
          return undefined
        }
        disconnect(): void {
          return undefined
        }
      },
    )
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']
    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()
    const element = wrapper.get('div').element
    let left = 0
    let width = 200
    element.getBoundingClientRect = () => new DOMRect(left, 0, width, 100)

    element.dispatchEvent(
      new PointerEvent('pointerenter', { clientX: 150, clientY: 50 }),
    )
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('150px')

    // The left edge moves under the pointer and the box narrows.
    left = 40
    width = 160
    resized[0]?.([], {} as ResizeObserver)
    expect(frames).toHaveLength(1)
    frames[0]?.(0)
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('110px')
    expect(element.style.getPropertyValue('--ghost-pointer-nx')).toBe(
      String(110 / 160 - 0.5),
    )

    // A window resize re-samples the same way.
    left = 20
    window.dispatchEvent(new Event('resize'))
    expect(frames).toHaveLength(2)
    frames[1]?.(0)
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('130px')
  })

  it('reads layout on entry, not on each move, and renders nothing per sample', async () => {
    stubPointerMedia({})
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
      frames.push(callback),
    )
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const host = ref<HTMLElement | null>(null)
    let renders = 0
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']
    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host, {
          effects: ['x-ray', 'spotlight', 'edge-light', 'magnetic', 'tilt'],
        }))
      },
      () => {
        renders += 1
        return h('div', { ref: host, ...rootProps.value }, 'Card')
      },
    )
    await nextTick()
    const element = wrapper.get('div').element
    const measure = vi.fn(() => new DOMRect(0, 0, 200, 100))
    element.getBoundingClientRect = measure

    element.dispatchEvent(new PointerEvent('pointerenter'))
    await nextTick()
    expect(measure).toHaveBeenCalledTimes(1)
    const rendersWhileTracking = renders

    for (let x = 1; x <= 30; x++) {
      element.dispatchEvent(
        new PointerEvent('pointermove', { clientX: x, clientY: 50 }),
      )
      // Every other move shares the frame of the one before it.
      if (x % 2 === 0) frames.at(-1)?.(0)
    }
    await nextTick()

    expect(frames).toHaveLength(15)
    expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('30px')
    expect(measure).toHaveBeenCalledTimes(1)
    expect(renders).toBe(rendersWhileTracking)
  })

  it.each(['the surface leaves view', 'the tab is hidden'])(
    'drops the pending sample and stops watching when %s',
    async (reason) => {
      stubPointerMedia({})
      let intersect: IntersectionObserverCallback | undefined
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: IntersectionObserverCallback) {
            intersect = callback
          }
          observe(): void {
            return undefined
          }
          disconnect(): void {
            return undefined
          }
        },
      )
      const frames: FrameRequestCallback[] = []
      vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
        frames.push(callback),
      )
      const cancel = vi.fn()
      vi.stubGlobal('cancelAnimationFrame', cancel)
      const onWindow = countListeners(window)
      const onDocument = countListeners(document)
      const host = ref<HTMLElement | null>(null)
      let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']
      const wrapper = mountSurface(
        () => {
          ;({ rootProps } = useGhostInteractiveSurface(host))
        },
        () => h('div', { ref: host, ...rootProps.value }, 'Card'),
      )
      await nextTick()
      const element = wrapper.get('div').element
      element.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100)
      element.dispatchEvent(
        new PointerEvent('pointerenter', { clientX: 40, clientY: 25 }),
      )
      element.dispatchEvent(
        new PointerEvent('pointermove', { clientX: 90, clientY: 60 }),
      )
      expect(frames).toHaveLength(1)

      if (reason === 'the tab is hidden') {
        vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
        document.dispatchEvent(new Event('visibilitychange'))
      } else {
        intersect?.(
          [{ isIntersecting: false } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        )
      }

      expect(rootProps.value['data-state']).toBe('idle')
      expect(cancel).toHaveBeenCalledTimes(1)
      expect(onWindow('scroll')).toBe(0)
      expect(onWindow('resize')).toBe(0)
      expect(onDocument('visibilitychange')).toBe(0)
      expect(element.style.getPropertyValue('--ghost-pointer-x')).toBe('40px')
      expect(element.style.getPropertyValue('--ghost-pointer-nx')).toBe('0')
    },
  )

  it('turns off when reduced motion starts during tracking', async () => {
    const { reduced } = stubPointerMedia({})
    const onWindow = countListeners(window)
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']
    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()
    const element = wrapper.get('div').element
    element.dispatchEvent(new PointerEvent('pointerenter'))
    expect(onWindow('scroll')).toBe(1)

    reduced.matches = true
    const [, onChange] = reduced.addEventListener.mock.calls[0] as [
      string,
      () => void,
    ]
    onChange()
    expect(rootProps.value['data-state']).toBe('off')
    expect(onWindow('scroll')).toBe(0)
    element.dispatchEvent(new PointerEvent('pointermove'))
    expect(rootProps.value['data-state']).toBe('off')
    expect(onWindow('scroll')).toBe(0)
  })

  it('stays off under prefers-reduced-motion', async () => {
    stubPointerMedia({ reducedMotion: true })
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    expect(rootProps.value['data-state']).toBe('off')
    wrapper
      .get('div')
      .element.dispatchEvent(
        new PointerEvent('pointerenter', { clientX: 8, clientY: 8 }),
      )
    await nextTick()
    expect(rootProps.value['data-state']).toBe('off')
  })

  it('stays off under coarse pointers', async () => {
    stubPointerMedia({ coarsePointer: true })
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    expect(rootProps.value['data-state']).toBe('off')
    wrapper
      .get('div')
      .element.dispatchEvent(
        new PointerEvent('pointermove', { clientX: 12, clientY: 12 }),
      )
    await nextTick()
    expect(rootProps.value['data-state']).toBe('off')
  })

  it('omits tracking when effects is an empty list', async () => {
    stubPointerMedia({})
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host, { effects: [] }))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    expect(rootProps.value['data-interactive']).toBe('')
    expect(rootProps.value['data-state']).toBe('off')
    expect(rootProps.value['data-interactive-state']).toBeUndefined()
    wrapper
      .get('div')
      .element.dispatchEvent(
        new PointerEvent('pointerenter', { clientX: 8, clientY: 8 }),
      )
    await nextTick()
    expect(rootProps.value['data-state']).toBe('off')
  })

  it('writes data-interactive-state when asked, leaving data-state free', async () => {
    stubPointerMedia({})
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host, {
          stateAttribute: 'data-interactive-state',
        }))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    expect(rootProps.value['data-interactive-state']).toBe('idle')
    expect(rootProps.value['data-state']).toBeUndefined()
  })

  it('removes listeners on unmount', async () => {
    stubPointerMedia({})
    const host = ref<HTMLElement | null>(null)
    let rootProps!: ReturnType<typeof useGhostInteractiveSurface>['rootProps']

    const wrapper = mountSurface(
      () => {
        ;({ rootProps } = useGhostInteractiveSurface(host))
      },
      () => h('div', { ref: host, ...rootProps.value }, 'Card'),
    )
    await nextTick()

    const element = wrapper.get('div').element
    const remove = vi.spyOn(element, 'removeEventListener')
    wrapper.unmount()
    attached.length = 0

    expect(remove).toHaveBeenCalledWith('pointerenter', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('pointermove', expect.any(Function))
    expect(remove).toHaveBeenCalledWith('pointerleave', expect.any(Function))
    expect(rootProps.value['data-state']).toBe('off')
  })

  it('does not touch window during setup so SSR stays side-effect free', async () => {
    const matchMedia = vi.fn()
    vi.stubGlobal('matchMedia', matchMedia)

    const Comp = defineComponent({
      setup() {
        const host = ref<HTMLElement | null>(null)
        useGhostInteractiveSurface(host)
        return () => h('div', { ref: host }, 'Card')
      },
    })

    const html = await renderToString(createSSRApp(Comp))
    expect(html).toContain('Card')
    expect(matchMedia).not.toHaveBeenCalled()
  })
})
