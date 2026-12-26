import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostSlider from './GhostSlider.vue'
import type { GhostSliderModelValue, GhostSliderValue } from './ghost-slider'
import { useGhostSlider } from './use-ghost-slider'

type Accept = (next: GhostSliderValue) => void

let unmount: (() => void) | undefined
afterEach(() => {
  unmount?.()
  unmount = undefined
})

/** A controlled slider from 0 to 100, one pixel per unit. */
function setup(
  initial: GhostSliderValue,
  options: {
    /** What the parent does with an update. Stores it when omitted. */
    onUpdate?: (accept: Accept, next: GhostSliderValue) => void
    props?: Record<string, unknown>
  } = {},
) {
  const model = shallowRef<GhostSliderValue>(initial)
  const disabled = ref(false)
  const log: [string, GhostSliderValue][] = []
  const accept: Accept = (next) => {
    model.value = next
  }
  const wrapper = mount(
    defineComponent(
      () => () =>
        h(GhostSlider<boolean>, {
          'aria-label': 'Price',
          ...options.props,
          range: Array.isArray(model.value),
          modelValue: model.value,
          disabled: disabled.value,
          'onUpdate:modelValue': (next: GhostSliderModelValue<boolean>) => {
            log.push(['update', next])
            if (options.onUpdate) options.onUpdate(accept, next)
            else accept(next)
          },
          onCommit: (next: GhostSliderModelValue<boolean>) => {
            log.push(['commit', next])
          },
        }),
    ),
    { attachTo: document.body },
  )
  unmount = () => {
    wrapper.unmount()
  }
  const track = wrapper.get('[data-part="track"]').element
  track.getBoundingClientRect = () => new DOMRect(0, 0, 100, 8)
  const thumbs = wrapper
    .findAll<HTMLElement>('[role="slider"]')
    .map((thumb) => thumb.element)
  let captured: Element = track
  for (const thumb of thumbs) {
    thumb.setPointerCapture = () => {
      captured = thumb
    }
    thumb.releasePointerCapture = vi.fn()
  }
  const pointer = async (target: Element, type: string, clientX: number) => {
    target.dispatchEvent(
      new PointerEvent(type, { clientX, bubbles: true, pointerId: 1 }),
    )
    await nextTick()
  }
  const key = async (type: string, name: string, thumb = 0) => {
    thumbs[thumb]?.dispatchEvent(
      new KeyboardEvent(type, { key: name, bubbles: true }),
    )
    await nextTick()
  }
  return {
    model,
    disabled,
    log,
    root: wrapper.element as HTMLElement,
    thumbs,
    commits: () =>
      log.filter(([name]) => name === 'commit').map(([, value]) => value),
    pressTrack: (x: number) => pointer(track, 'pointerdown', x),
    pressThumb: (x: number, thumb = 0) =>
      pointer(thumbs[thumb] ?? track, 'pointerdown', x),
    move: (x: number) => pointer(captured, 'pointermove', x),
    release: (x: number) => pointer(captured, 'pointerup', x),
    cancel: () => pointer(captured, 'pointercancel', 0),
    keydown: (name: string, thumb = 0) => key('keydown', name, thumb),
    keyup: (name: string, thumb = 0) => key('keyup', name, thumb),
  }
}

describe('GhostSlider commit', () => {
  it('sends one after the last update of a drag', async () => {
    const slider = setup(20)
    await slider.pressThumb(20)
    for (let x = 21; x <= 40; x += 1) await slider.move(x)
    expect(slider.commits()).toEqual([])
    await slider.release(40)
    expect(slider.log).toHaveLength(21)
    expect(slider.log.at(-1)).toEqual(['commit', 40])
  })

  it('sends one for a press on the track', async () => {
    const slider = setup(20)
    await slider.pressTrack(60)
    expect(slider.commits()).toEqual([])
    await slider.release(60)
    expect(slider.log).toEqual([
      ['update', 60],
      ['commit', 60],
    ])
  })

  it('sends the pair for thumbs that share a value', async () => {
    const slider = setup([20, 20])
    await slider.pressThumb(20)
    await slider.move(60)
    await slider.release(60)
    expect(slider.commits()).toEqual([[20, 60]])
  })

  it('keeps the values of a gesture the browser cancels', async () => {
    const slider = setup(20)
    await slider.pressThumb(20)
    await slider.move(50)
    await slider.cancel()
    await slider.release(50)
    expect(slider.commits()).toEqual([50])
  })

  it('sends one for a held key, when it comes up', async () => {
    const slider = setup(20)
    slider.thumbs[0]?.focus()
    for (let press = 0; press < 5; press += 1) {
      await slider.keydown('ArrowRight')
    }
    await slider.keyup('Shift')
    expect(slider.commits()).toEqual([])
    await slider.keyup('ArrowRight')
    expect(slider.commits()).toEqual([25])
    await slider.keyup('ArrowRight')
    expect(slider.commits()).toEqual([25])
  })

  it('sends one when the thumb loses focus during a key press', async () => {
    const slider = setup([20, 60])
    slider.thumbs[0]?.focus()
    await slider.keydown('ArrowRight')
    slider.thumbs[1]?.focus()
    await nextTick()
    expect(slider.commits()).toEqual([[21, 60]])
    await slider.keyup('ArrowRight', 1)
    expect(slider.commits()).toEqual([[21, 60]])
  })

  it.each([
    [
      'a click on the thumb',
      20,
      async (slider: ReturnType<typeof setup>) => {
        await slider.pressThumb(20)
        await slider.release(20)
      },
    ],
    [
      'End at the maximum',
      100,
      async (slider: ReturnType<typeof setup>) => {
        await slider.keydown('End')
        await slider.keyup('End')
      },
    ],
    [
      'a drag that comes back',
      20,
      async (slider: ReturnType<typeof setup>) => {
        await slider.pressThumb(20)
        await slider.move(50)
        await slider.move(20)
        await slider.release(20)
      },
    ],
  ])('sends none for %s', async (_name, initial, act) => {
    const slider = setup(initial)
    await act(slider)
    expect(slider.commits()).toEqual([])
  })

  it('sends none when the parent refuses every update', async () => {
    const slider = setup(20, { onUpdate: () => undefined })
    await slider.pressThumb(20)
    await slider.move(50)
    await slider.release(50)
    await slider.keydown('ArrowRight')
    await slider.keyup('ArrowRight')
    expect(slider.log.map(([name]) => name)).toEqual(['update', 'update'])
  })

  it('sends the value the parent made of it', async () => {
    const slider = setup(20, {
      onUpdate: (accept, next) => {
        accept(Math.min(next as number, 30))
      },
    })
    await slider.pressThumb(20)
    await slider.move(50)
    await slider.release(50)
    expect(slider.commits()).toEqual([30])
  })

  it('counts a parent that answers late as one that refused', async () => {
    let answer: (() => void) | undefined
    const slider = setup(20, {
      onUpdate: (accept, next) => {
        answer = () => {
          accept(next)
        }
      },
    })
    await slider.keydown('ArrowRight')
    await slider.keyup('ArrowRight')
    answer?.()
    await nextTick()
    expect(slider.model.value).toBe(21)
    expect(slider.commits()).toEqual([])
  })

  it('reads the value after the last update has rendered', () => {
    const slider = setup(20)
    void slider.pressTrack(50)
    // The release arrives before the parent has rendered 50.
    return slider.release(50).then(() => {
      expect(slider.commits()).toEqual([50])
    })
  })

  it('sends none when only code moves the value during a press', async () => {
    const slider = setup(20)
    await slider.pressThumb(20)
    slider.model.value = 70
    await nextTick()
    await slider.release(20)
    expect(slider.commits()).toEqual([])
  })

  it('sends none for a form reset, also during a press', async () => {
    const onCommit = vi.fn()
    const wrapper = mount(
      () =>
        h('form', [
          h(GhostSlider, {
            'aria-label': 'Price',
            name: 'price',
            defaultValue: 20,
            onCommit,
          }),
        ]),
      { attachTo: document.body },
    )
    unmount = () => {
      wrapper.unmount()
    }
    const thumb = wrapper.get<HTMLElement>('[role="slider"]')
    await thumb.trigger('keydown', { key: 'End' })
    await thumb.trigger('keyup', { key: 'End' })
    expect(onCommit.mock.calls).toEqual([[100]])

    wrapper.get('[data-part="track"]').element.getBoundingClientRect = () =>
      new DOMRect(0, 0, 100, 8)
    const press = (type: string, clientX = 100) =>
      thumb.element.dispatchEvent(
        new PointerEvent(type, { clientX, bubbles: true, pointerId: 1 }),
      )
    const reset = async () => {
      wrapper.get<HTMLFormElement>('form').element.reset()
      await waitForFormResetDeferral()
      await nextTick()
      expect(thumb.attributes('aria-valuenow')).toBe('20')
    }
    press('pointerdown')
    await reset()
    press('pointerup')
    await nextTick()
    expect(onCommit).toHaveBeenCalledTimes(1)

    // A reset undoes the drag so far, and only what follows counts.
    thumb.element.setPointerCapture = vi.fn()
    await thumb.trigger('keydown', { key: 'End' })
    await thumb.trigger('keyup', { key: 'End' })
    expect(onCommit).toHaveBeenCalledTimes(2)
    for (const after of [undefined, 70]) {
      onCommit.mockClear()
      press('pointerdown')
      press('pointermove', 50)
      await nextTick()
      expect(thumb.attributes('aria-valuenow')).toBe('50')
      await reset()
      if (after) press('pointermove', after)
      press('pointerup', after)
      await nextTick()
      await nextTick()
      expect(onCommit.mock.calls).toEqual(after ? [[after]] : [])
    }
  })

  it('sends none after a reset when the parent refuses that and every update', async () => {
    const form = document.createElement('form')
    document.body.append(form)
    const slider = setup(100, {
      onUpdate: () => undefined,
      props: { defaultValue: 20 },
    })
    form.append(slider.root)
    await slider.pressThumb(100)
    await slider.move(50)
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    await slider.move(70)
    await slider.release(70)
    form.remove()
    expect(slider.log).toEqual([
      ['update', 50],
      ['update', 20],
      ['update', 70],
    ])
  })

  it.each(['pointer', 'key'])(
    'ends a %s change that disables the slider',
    async (kind) => {
      const slider = setup(20, {
        onUpdate: (accept, next) => {
          accept(next)
          slider.disabled.value = true
        },
      })
      if (kind === 'pointer') {
        await slider.pressTrack(50)
        await nextTick()
        expect(slider.commits()).toEqual([50])
        await slider.move(70)
        await slider.release(70)
        expect(slider.commits()).toEqual([50])
      } else {
        await slider.keydown('ArrowRight')
        await nextTick()
        expect(slider.commits()).toEqual([21])
        await slider.keydown('ArrowRight')
        await slider.keyup('ArrowRight')
        expect(slider.commits()).toEqual([21])
      }
    },
  )

  it('sends none when it unmounts during a change', async () => {
    const slider = setup(20)
    slider.thumbs[0]?.focus()
    await slider.keydown('ArrowRight')
    await slider.pressTrack(50)
    unmount?.()
    unmount = undefined
    await slider.release(50)
    expect(slider.commits()).toEqual([])
  })

  it('leaves `change` from controls in the slot alone', async () => {
    const onChange = vi.fn()
    const wrapper = mount(GhostSlider, {
      attrs: { 'aria-label': 'Price', onChange },
      slots: { default: '<input class="exact" />' },
    })
    await wrapper.get('.exact').trigger('change')
    expect(onChange).toHaveBeenCalledTimes(1)
    await wrapper.get('[role="slider"]').trigger('keydown', { key: 'End' })
    await wrapper.get('[role="slider"]').trigger('keyup', { key: 'End' })
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('reaches `onCommit` of the composable through the thumb bindings', async () => {
    const onCommit = vi.fn()
    const wrapper = mount(
      defineComponent(() => {
        const slider = useGhostSlider({ defaultValue: 20, onCommit })
        return () => h('div', h('span', slider.thumbProps.value[0]))
      }),
    )
    await wrapper.get('span').trigger('keydown', { key: 'ArrowUp' })
    expect(onCommit).not.toHaveBeenCalled()
    await wrapper.get('span').trigger('blur')
    expect(onCommit.mock.calls).toEqual([[21]])
  })

  it('does not reach `onCommit` of the composable after its component is gone', async () => {
    const onCommit = vi.fn()
    const wrapper = mount(
      defineComponent(() => {
        const slider = useGhostSlider({ defaultValue: 20, onCommit })
        return () => h('div', h('span', slider.thumbProps.value[0]))
      }),
    )
    const thumb = wrapper.get('span').element
    thumb.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    thumb.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }))
    // The commit waits for the next render, which never comes.
    wrapper.unmount()
    await nextTick()
    await nextTick()
    expect(onCommit).not.toHaveBeenCalled()
  })
})

describe('GhostSlider formatValue', () => {
  const valueTexts = (wrapper: Pick<VueWrapper, 'findAll'>) =>
    wrapper
      .findAll('[role="slider"]')
      .map((thumb) => thumb.attributes('aria-valuetext'))

  it('gives each thumb the text of its own value', () => {
    const wrapper = mount(GhostSlider<true>, {
      attrs: { 'aria-label': 'Price' },
      props: {
        range: true,
        modelValue: [80, 90],
        valueText: 'ignored',
        formatValue: (value) => `$${String(value)}`,
      },
    })
    expect(valueTexts(wrapper)).toEqual(['$80', '$90'])
    expect(
      wrapper
        .findAll('[role="slider"]')
        .map((thumb) => thumb.attributes('aria-valuenow')),
    ).toEqual(['80', '90'])
  })

  it('lets valueText win with one thumb', async () => {
    const wrapper = mount(GhostSlider, {
      attrs: { 'aria-label': 'Price' },
      props: {
        modelValue: 80,
        formatValue: (value: number) => `$${String(value)}`,
      },
    })
    expect(valueTexts(wrapper)).toEqual(['$80'])
    await wrapper.setProps({ valueText: 'Cheap' })
    expect(valueTexts(wrapper)).toEqual(['Cheap'])
  })

  it('follows reactive state, and sets no attribute for an empty text', async () => {
    const unit = ref('$')
    const wrapper = mount(GhostSlider, {
      attrs: { 'aria-label': 'Price' },
      props: {
        modelValue: 80,
        formatValue: (value: number) =>
          unit.value && `${unit.value}${String(value)}`,
      },
    })
    unit.value = '€'
    await nextTick()
    expect(valueTexts(wrapper)).toEqual(['€80'])
    unit.value = ''
    await nextTick()
    expect(valueTexts(wrapper)).toEqual([undefined])
  })
})
