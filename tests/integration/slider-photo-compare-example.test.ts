import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import PhotoCompare from '../../examples/slider/photo-compare.vue'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * slider/photo-compare: the comparison keeps useGhostSlider's thumb
 * semantics and keyboard, and owns pointer input on the whole photo. jsdom
 * has no layout, so the frame is given a 200px-wide box at x = 100; a pointer
 * at x = 150 is then 25% across. Real touch panning and pointer capture are
 * covered in tests/e2e/docs-slider-photo-compare.spec.ts.
 */

type Wrapper = ReturnType<typeof mount<typeof PhotoCompare>>

const FRAME = { left: 100, width: 200, top: 0, height: 112 }

function mountExample(): Wrapper {
  const wrapper = mount(PhotoCompare, { attachTo: document.body })
  const frame = wrapper.get('.photo-compare__frame').element
  vi.spyOn(frame, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({
      x: FRAME.left,
      y: FRAME.top,
      width: FRAME.width,
      height: FRAME.height,
    }),
  )
  return wrapper
}

function compareThumb(wrapper: Wrapper) {
  return wrapper.get('.photo-compare__handle')
}

function warmthThumb(wrapper: Wrapper) {
  return wrapper.get('.photo-compare__thumb')
}

function editedClip(wrapper: Wrapper): string {
  return (
    wrapper.get<SVGElement>('[data-layer="edited"]').element.style.clipPath ||
    ''
  )
}

/** Client x at `percent` of the stubbed frame. */
function xAt(percent: number): number {
  return FRAME.left + (FRAME.width * percent) / 100
}

async function pointer(
  wrapper: Wrapper,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: PointerEventInit,
): Promise<PointerEvent> {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    pointerId: 1,
    button: type === 'pointermove' ? -1 : 0,
    ...init,
  })
  wrapper.get('.photo-compare__frame').element.dispatchEvent(event)
  await wrapper.vm.$nextTick()
  return event
}

beforeEach(() => {
  // jsdom implements neither; browsers capture the drag to the frame.
  HTMLElement.prototype.setPointerCapture = vi.fn()
  HTMLElement.prototype.releasePointerCapture = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('slider/photo-compare example', () => {
  it('server renders both sliders and hydrates without mismatches', async () => {
    await expectSsrHydration(PhotoCompare, {
      assertServerHtml(html) {
        expect(html.match(/role="slider"/g)).toHaveLength(2)
        expect(html).toContain('aria-valuetext="50 percent edited"')
        expect(html).toContain('aria-valuetext="40 percent"')
        expect(html).toContain('inset(0 50% 0 0)')
      },
    })
  })

  it('names each slider from its visible label', () => {
    const wrapper = mountExample()
    const compare = compareThumb(wrapper)
    const compareLabel = wrapper.get(
      `#${compare.attributes('aria-labelledby') ?? ''}`,
    )
    expect(compareLabel.text()).toBe('Compare edited photo')
    const warmth = warmthThumb(wrapper)
    expect(
      wrapper.get(`#${warmth.attributes('aria-labelledby') ?? ''}`).text(),
    ).toBe('Warmth')
    expect(compare.attributes('tabindex')).toBe('0')
    expect(warmth.attributes('tabindex')).toBe('0')
  })

  it('keeps keyboard stepping and moves the clip and divider with the value', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('51')
    await thumb.trigger('keydown', { key: 'PageUp' })
    expect(thumb.attributes('aria-valuenow')).toBe('61')
    await thumb.trigger('keydown', { key: 'Home' })
    expect(thumb.attributes('aria-valuenow')).toBe('0')
    expect(editedClip(wrapper)).toBe('inset(0px 100% 0px 0px)')
    await thumb.trigger('keydown', { key: 'End' })
    expect(thumb.attributes('aria-valuenow')).toBe('100')
    expect(thumb.attributes('aria-valuetext')).toBe('100 percent edited')
    expect(editedClip(wrapper)).toBe('inset(0px 0% 0px 0px)')
    const divider = wrapper.get<HTMLElement>('.photo-compare__divider')
    expect(divider.element.style.insetInlineStart).toBe('100%')
  })

  it('tints only the edited photo from the warmth slider', async () => {
    const wrapper = mountExample()
    const overlay = () =>
      wrapper.get('[data-layer="edited"] rect[fill="#ff8a3c"]')
    expect(overlay().attributes('opacity')).toBe('0.16')
    expect(
      wrapper.find('[data-layer="original"] rect[fill="#ff8a3c"]').exists(),
    ).toBe(false)
    await warmthThumb(wrapper).trigger('keydown', { key: 'End' })
    expect(overlay().attributes('opacity')).toBe('0.4')
    expect(wrapper.get('.photo-compare__readout').text()).toBe('100%')
    expect(
      wrapper.get<HTMLInputElement>('input[name="warmth"]').element.value,
    ).toBe('100')
  })

  it('drops the thumb pointer handler so the frame owns pointer input', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    // A press on the handle bubbles to the frame, which captures and drags.
    thumb.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        isPrimary: true,
        pointerId: 3,
        pointerType: 'mouse',
        button: 0,
        clientX: xAt(30),
      }),
    )
    await wrapper.vm.$nextTick()
    expect(thumb.attributes('aria-valuenow')).toBe('30')
    expect(document.activeElement).toBe(thumb.element)
  })

  it('drags with a mouse at once and stops on release', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    const down = await pointer(wrapper, 'pointerdown', {
      pointerType: 'mouse',
      clientX: xAt(20),
    })
    expect(down.defaultPrevented).toBe(true)
    expect(thumb.attributes('aria-valuenow')).toBe('20')
    expect(document.activeElement).toBe(thumb.element)
    await pointer(wrapper, 'pointermove', {
      pointerType: 'mouse',
      clientX: xAt(70),
    })
    expect(thumb.attributes('aria-valuenow')).toBe('70')
    await pointer(wrapper, 'pointerup', {
      pointerType: 'mouse',
      clientX: xAt(70),
    })
    await pointer(wrapper, 'pointermove', {
      pointerType: 'mouse',
      clientX: xAt(10),
    })
    expect(thumb.attributes('aria-valuenow')).toBe('70')
  })

  it('ignores secondary buttons and non-primary pointers', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    await pointer(wrapper, 'pointerdown', {
      pointerType: 'mouse',
      button: 2,
      clientX: xAt(10),
    })
    await pointer(wrapper, 'pointerdown', {
      pointerType: 'touch',
      isPrimary: false,
      pointerId: 2,
      clientX: xAt(10),
    })
    await pointer(wrapper, 'pointerup', {
      pointerType: 'touch',
      isPrimary: false,
      pointerId: 2,
      clientX: xAt(10),
    })
    expect(thumb.attributes('aria-valuenow')).toBe('50')
  })

  it('leaves a vertical touch to the browser and follows a sideways one', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    const down = await pointer(wrapper, 'pointerdown', {
      pointerType: 'touch',
      clientX: xAt(50),
      clientY: 50,
    })
    // Not cancelled, so nothing here can block the browser's pan.
    expect(down.defaultPrevented).toBe(false)
    // Mostly vertical travel, as at the start of a scroll, moves nothing.
    await pointer(wrapper, 'pointermove', {
      pointerType: 'touch',
      clientX: xAt(53),
      clientY: 30,
    })
    expect(thumb.attributes('aria-valuenow')).toBe('50')
    // The browser starts scrolling and cancels the pointer.
    await pointer(wrapper, 'pointercancel', { pointerType: 'touch' })
    await pointer(wrapper, 'pointermove', {
      pointerType: 'touch',
      clientX: xAt(90),
      clientY: 30,
    })
    expect(thumb.attributes('aria-valuenow')).toBe('50')

    await pointer(wrapper, 'pointerdown', {
      pointerType: 'touch',
      pointerId: 4,
      clientX: xAt(50),
      clientY: 50,
    })
    await pointer(wrapper, 'pointermove', {
      pointerType: 'touch',
      pointerId: 4,
      clientX: xAt(30),
      clientY: 52,
    })
    expect(thumb.attributes('aria-valuenow')).toBe('30')
    expect(document.activeElement).toBe(thumb.element)
    await pointer(wrapper, 'pointerup', {
      pointerType: 'touch',
      pointerId: 4,
      clientX: xAt(30),
    })
    expect(thumb.attributes('aria-valuenow')).toBe('30')
  })

  it('moves the divider to a tapped point', async () => {
    const wrapper = mountExample()
    const thumb = compareThumb(wrapper)
    await pointer(wrapper, 'pointerdown', {
      pointerType: 'touch',
      clientX: xAt(80),
      clientY: 40,
    })
    await pointer(wrapper, 'pointerup', {
      pointerType: 'touch',
      clientX: xAt(80),
      clientY: 40,
    })
    expect(thumb.attributes('aria-valuenow')).toBe('80')
  })

  it('mirrors the clip and pointer mapping in a right-to-left document', async () => {
    document.documentElement.dir = 'rtl'
    try {
      const wrapper = mountExample()
      await wrapper.vm.$nextTick()
      const thumb = compareThumb(wrapper)
      expect(editedClip(wrapper)).toBe('inset(0px 0px 0px 50%)')
      await pointer(wrapper, 'pointerdown', {
        pointerType: 'mouse',
        clientX: xAt(20),
      })
      expect(thumb.attributes('aria-valuenow')).toBe('80')
      expect(editedClip(wrapper)).toBe('inset(0px 0px 0px 20%)')
      await thumb.trigger('keydown', { key: 'ArrowLeft' })
      expect(thumb.attributes('aria-valuenow')).toBe('81')
    } finally {
      document.documentElement.dir = ''
    }
  })
})
