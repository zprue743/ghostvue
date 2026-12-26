import { flushPromises, mount } from '@vue/test-utils'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostSlider from './GhostSlider.vue'
import type { GhostSliderExposed } from './ghost-slider'

describe('GhostSlider', () => {
  it('exposes slider thumbs with APG value attributes', () => {
    const wrapper = mount(GhostSlider, {
      props: { modelValue: 40, min: 0, max: 100 },
      attrs: { 'aria-label': 'Amount' },
    })

    const root = wrapper.get('[data-part="root"]')
    expect(root.classes()).toContain('ghost-slider')
    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('aria-valuemin')).toBe('0')
    expect(thumb.attributes('aria-valuemax')).toBe('100')
    expect(thumb.attributes('aria-valuenow')).toBe('40')
    expect(thumb.attributes('tabindex')).toBe('0')
  })

  it('updates from keyboard arrows', async () => {
    const model = ref(50)
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostSlider, {
            'aria-label': 'Amount',
            modelValue: model.value,
            step: 10,
            'onUpdate:modelValue': (next) => {
              if (typeof next === 'number') model.value = next
            },
          })
      },
    })

    const thumb = wrapper.get('[role="slider"]')
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(model.value).toBe(60)
    await thumb.trigger('keydown', { key: 'Home' })
    expect(model.value).toBe(0)
    await thumb.trigger('keydown', { key: 'End' })
    expect(model.value).toBe(100)
  })

  it('keeps range thumbs ordered', async () => {
    const model = ref<readonly [number, number]>([30, 70])
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostSlider, {
            'aria-label': 'Band',
            range: true,
            step: 10,
            modelValue: model.value,
            'onUpdate:modelValue': (next) => {
              if (Array.isArray(next)) model.value = [next[0], next[1]]
            },
          })
      },
    })

    const thumbs = wrapper.findAll('[role="slider"]')
    expect(thumbs).toHaveLength(2)
    expect(thumbs[0]?.attributes('aria-valuenow')).toBe('30')
    expect(thumbs[1]?.attributes('aria-valuenow')).toBe('70')
    await thumbs[1]?.trigger('keydown', { key: 'ArrowLeft' })
    expect(model.value[1]).toBe(60)
    expect(model.value[0]).toBeLessThanOrEqual(model.value[1])
  })

  // The narrowed `update:modelValue` type (a number unless `range`) relies on
  // these: the emitted shape follows `range`, never the bound value's shape.
  it('emits a number from a single slider given a tuple modelValue', async () => {
    const emitted: unknown[] = []
    const wrapper = mount(GhostSlider, {
      props: {
        modelValue: [30, 70],
        step: 10,
        'onUpdate:modelValue': (next: unknown) => {
          emitted.push(next)
        },
      },
      attrs: { 'aria-label': 'Amount' },
    })

    await wrapper.get('[role="slider"]').trigger('keydown', {
      key: 'ArrowRight',
    })
    expect(emitted).toEqual([40])
  })

  it('emits nothing when range switches, then the new shape on the next change', async () => {
    const emitted: unknown[] = []
    const wrapper = mount(GhostSlider, {
      props: {
        modelValue: 40,
        step: 10,
        range: false,
        'onUpdate:modelValue': (next: unknown) => {
          emitted.push(next)
        },
      },
      attrs: { 'aria-label': 'Amount' },
    })

    await wrapper.setProps({ range: true })
    await nextTick()
    expect(emitted).toEqual([])

    const thumbs = wrapper.findAll('[role="slider"]')
    expect(thumbs).toHaveLength(2)
    await thumbs[1]?.trigger('keydown', { key: 'ArrowLeft' })
    expect(emitted).toHaveLength(1)
    const [first] = emitted
    expect(Array.isArray(first)).toBe(true)
    expect(first).toHaveLength(2)

    await wrapper.setProps({ range: false })
    await nextTick()
    expect(emitted).toHaveLength(1)
    await wrapper.get('[role="slider"]').trigger('keydown', { key: 'Home' })
    expect(emitted).toHaveLength(2)
    expect(emitted[1]).toBe(0)
  })

  it('restores the mounted default on native form reset', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostSlider, {
                'aria-label': 'Amount',
                name: 'amount',
                defaultValue: 25,
              }),
            ])
        },
      },
      { attachTo: document.body },
    )

    const thumb = wrapper.get('[role="slider"]')
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('26')

    const form = wrapper.find('form').element as HTMLFormElement
    form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(thumb.attributes('aria-valuenow')).toBe('25')
    expect(new FormData(form).get('amount')).toBe('25')
    wrapper.unmount()
  })

  it('marks disabled thumbs inert for assistive technology', () => {
    const wrapper = mount(GhostSlider, {
      props: { disabled: true },
      attrs: { 'aria-label': 'Amount' },
    })
    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('tabindex')).toBe('-1')
    expect(thumb.attributes('aria-disabled')).toBe('true')
    expect(thumb.attributes('aria-label')).toBe('Amount')
  })

  it('ignores keys while a fieldset disables it', async () => {
    const disabled = ref(true)
    const wrapper = mount(
      defineComponent(
        () => () =>
          h('fieldset', { disabled: disabled.value }, [
            h(GhostSlider, { defaultValue: 10, 'aria-label': 'Volume' }),
          ]),
      ),
    )
    const thumb = wrapper.get('[role="slider"]')
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('10')

    disabled.value = false
    await nextTick()
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('11')
  })

  it('shows and announces a disabled fieldset, also a nested one', async () => {
    const disabled = ref(true)
    const wrapper = mount(
      defineComponent(
        () => () =>
          h('fieldset', { disabled: disabled.value }, [
            h('legend', 'Sound'),
            h('fieldset', [
              h(GhostSlider, {
                range: true,
                name: 'low',
                'aria-label': 'Volume',
              }),
            ]),
          ]),
      ),
      { attachTo: document.body },
    )
    const states = () =>
      wrapper
        .findAll('[role="slider"]')
        .map((thumb) => [
          thumb.attributes('tabindex'),
          thumb.attributes('aria-disabled'),
        ])
    const off = [
      ['-1', 'true'],
      ['-1', 'true'],
    ]
    const on = [
      ['0', undefined],
      ['0', undefined],
    ]
    await nextTick()
    expect(states()).toEqual(off)
    // The browser leaves the inputs out of the form data by its own rules.
    expect(
      wrapper.get<HTMLInputElement>('input[type="hidden"]').element.disabled,
    ).toBe(false)
    disabled.value = false
    await flushPromises()
    expect(states()).toEqual(on)
    disabled.value = true
    await flushPromises()
    expect(states()).toEqual(off)
    wrapper.unmount()
  })

  it('hydrates in a disabled fieldset without mismatches', async () => {
    const app = () =>
      createSSRApp({
        render: () =>
          h('fieldset', { disabled: true }, [
            h(GhostSlider, { 'aria-label': 'Volume' }),
          ]),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(app())
    document.body.append(container)
    const thumb = container.querySelector('[role="slider"]')
    expect(thumb?.getAttribute('aria-disabled')).toBeNull()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const instance = app()
    instance.mount(container)
    await nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(thumb?.getAttribute('aria-disabled')).toBe('true')
    instance.unmount()
    container.remove()
    warn.mockRestore()
    error.mockRestore()
  })

  it.each([
    [
      'its slot holds a disabled control',
      () =>
        h(GhostSlider, { defaultValue: 10, 'aria-label': 'Volume' }, () =>
          h('input', { type: 'hidden', disabled: true }),
        ),
    ],
    [
      'it sits in the legend of a disabled fieldset',
      () =>
        h('fieldset', { disabled: true }, [
          h('legend', [
            h(GhostSlider, { defaultValue: 10, 'aria-label': 'Volume' }),
          ]),
        ]),
    ],
  ])('still changes when %s', async (_case, render) => {
    const thumb = mount(defineComponent(() => render)).get('[role="slider"]')
    await nextTick()
    expect(thumb.attributes('tabindex')).toBe('0')
    expect(thumb.attributes('aria-disabled')).toBeUndefined()
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('11')
  })

  it('keeps aria-label when valueText is set', () => {
    const wrapper = mount(GhostSlider, {
      props: { valueText: '72 percent match', modelValue: 72 },
      attrs: { 'aria-label': 'Match quality' },
    })
    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('aria-label')).toBe('Match quality')
    expect(thumb.attributes('aria-valuetext')).toBe('72 percent match')
  })

  it('forwards aria-labelledby to the thumb', () => {
    const wrapper = mount(GhostSlider, {
      attrs: { 'aria-labelledby': 'price-label', id: 'price-slider' },
    })
    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('aria-labelledby')).toBe('price-label')
    expect(thumb.attributes('aria-label')).toBeUndefined()
    expect(
      wrapper.get('[data-part="root"]').attributes('aria-labelledby'),
    ).toBe(undefined)
  })

  it('distinguishes range thumbs when aria-labelledby is set', () => {
    const wrapper = mount(GhostSlider, {
      props: { range: true, modelValue: [25, 75] as const },
      attrs: { 'aria-labelledby': 'price-range-label' },
    })
    const [low, high] = wrapper.findAll('[role="slider"]')
    const minHintId = wrapper
      .findAll('span')
      .find((node) => node.text() === 'minimum')
      ?.attributes('id')
    const maxHintId = wrapper
      .findAll('span')
      .find((node) => node.text() === 'maximum')
      ?.attributes('id')
    if (!minHintId || !maxHintId) {
      throw new Error('expected visually hidden range end label ids')
    }
    expect(low?.attributes('aria-labelledby')).toBe(
      `price-range-label ${minHintId}`,
    )
    expect(high?.attributes('aria-labelledby')).toBe(
      `price-range-label ${maxHintId}`,
    )
    expect(low?.attributes('aria-label')).toBeUndefined()
    expect(high?.attributes('aria-label')).toBeUndefined()
  })

  it('uses aria-label suffixes for range thumbs without aria-labelledby', () => {
    const wrapper = mount(GhostSlider, {
      props: { range: true, modelValue: [20, 80] as const },
      attrs: { 'aria-label': 'Price range' },
    })
    const [low, high] = wrapper.findAll('[role="slider"]')
    expect(low?.attributes('aria-label')).toBe('Price range minimum')
    expect(high?.attributes('aria-label')).toBe('Price range maximum')
    expect(
      wrapper.findAll('span').filter((node) => node.text() === 'minimum'),
    ).toHaveLength(0)
  })

  it.each(['altKey', 'ctrlKey', 'metaKey'])(
    'leaves %s combinations to the browser',
    async (modifier) => {
      const wrapper = mount(GhostSlider, {
        props: { defaultValue: 50 },
        attrs: { 'aria-label': 'Volume' },
      })
      const thumb = wrapper.get<HTMLElement>('[role="slider"]')
      for (const key of [
        'ArrowLeft',
        'ArrowRight',
        'PageUp',
        'PageDown',
        'Home',
        'End',
      ]) {
        const event = new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
          [modifier]: true,
        })
        thumb.element.dispatchEvent(event)
        await nextTick()
        expect(event.defaultPrevented, key).toBe(false)
      }
      expect(thumb.attributes('aria-valuenow')).toBe('50')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    },
  )

  it.each([
    ['horizontal', 'ltr'],
    ['horizontal', 'rtl'],
    ['vertical', 'ltr'],
    ['vertical', 'rtl'],
  ] as const)(
    'steps with all four arrow keys, %s in %s',
    async (orientation, dir) => {
      const wrapper = mount(GhostSlider, {
        attrs: { 'aria-label': 'Amount', dir },
        props: { defaultValue: 50, orientation },
      })
      const thumb = wrapper.get('[role="slider"]')
      const towardMax = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
      const towardMin = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
      for (const [key, value] of [
        ['ArrowUp', '51'],
        [towardMax, '52'],
        ['ArrowDown', '51'],
        [towardMin, '50'],
      ] as const) {
        await thumb.trigger('keydown', { key })
        expect(thumb.attributes('aria-valuenow'), key).toBe(value)
      }
    },
  )

  it('maps vertical arrow keys to value changes', async () => {
    const model = ref(50)
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostSlider, {
            'aria-label': 'Gain',
            orientation: 'vertical',
            modelValue: model.value,
            'onUpdate:modelValue': (next) => {
              if (typeof next === 'number') model.value = next
            },
          })
      },
    })
    await wrapper.get('[role="slider"]').trigger('keydown', { key: 'ArrowUp' })
    expect(model.value).toBe(51)
  })

  it('applies root aria-label to thumb sliders', () => {
    const wrapper = mount(GhostSlider, {
      attrs: { 'aria-label': 'Price' },
    })
    expect(wrapper.get('[role="slider"]').attributes('aria-label')).toBe(
      'Price',
    )
  })

  it('focuses the dragged thumb after track press for keyboard input', async () => {
    const model = ref(50)
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostSlider, {
            'aria-label': 'Price',
            modelValue: model.value,
            step: 1,
            'onUpdate:modelValue': (next) => {
              if (typeof next === 'number') model.value = next
            },
          })
      },
      attachTo: document.body,
    })

    const track = wrapper.get('[data-part="track"]')
    const thumb = wrapper.get('[role="slider"]')
    track.element.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 200,
      height: 8,
      right: 200,
      bottom: 8,
      toJSON: () => ({}),
    })
    thumb.element.setPointerCapture = vi.fn()
    thumb.element.releasePointerCapture = vi.fn()

    const focusSpy = vi.spyOn(thumb.element as HTMLElement, 'focus')
    track.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        clientX: 100,
        clientY: 4,
        button: 0,
        bubbles: true,
        pointerId: 1,
      }),
    )
    await nextTick()
    expect(focusSpy).toHaveBeenCalled()

    HTMLElement.prototype.focus.call(thumb.element)
    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(model.value).toBe(51)
    wrapper.unmount()
  })

  it('updates from track pointer coordinates', async () => {
    const wrapper = mount(GhostSlider, {
      attachTo: document.body,
      attrs: { 'aria-label': 'Price' },
      props: { min: 0, max: 100, step: 1 },
    })
    const track = wrapper.get('[data-part="track"]')
    track.element.getBoundingClientRect = () => ({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      width: 200,
      height: 8,
      right: 200,
      bottom: 8,
      toJSON: () => ({}),
    })

    const thumb = wrapper.get('[role="slider"]')
    thumb.element.setPointerCapture = vi.fn()
    thumb.element.releasePointerCapture = vi.fn()
    track.element.dispatchEvent(
      new PointerEvent('pointerdown', {
        clientX: 120,
        clientY: 4,
        button: 0,
        bubbles: true,
        pointerId: 1,
      }),
    )
    thumb.element.dispatchEvent(
      new PointerEvent('pointermove', {
        clientX: 160,
        clientY: 4,
        button: 0,
        bubbles: true,
        pointerId: 1,
      }),
    )
    await nextTick()
    expect(thumb.attributes('aria-valuenow')).toBe('80')
    wrapper.unmount()
  })

  describe('thumbs that share a value', () => {
    type Part = 'track' | 'low' | 'high'
    function setupRange(defaultValue: readonly [number, number]) {
      const onUpdate = vi.fn()
      const wrapper = mount(GhostSlider<true>, {
        attachTo: document.body,
        props: { range: true, defaultValue, 'onUpdate:modelValue': onUpdate },
        attrs: { 'aria-label': 'Price' },
      })
      const parts = {
        track: wrapper.get('[data-part="track"]').element,
        low: wrapper.findAll('[role="slider"]')[0]?.element as HTMLElement,
        high: wrapper.findAll('[role="slider"]')[1]?.element as HTMLElement,
      }
      // One pixel per unit.
      parts.track.getBoundingClientRect = () => new DOMRect(0, 0, 100, 8)
      let captured: Element = parts.low
      for (const thumb of [parts.low, parts.high]) {
        thumb.setPointerCapture = () => {
          captured = thumb
        }
        thumb.releasePointerCapture = vi.fn()
      }
      const send = (target: Element, type: string, clientX: number) =>
        target.dispatchEvent(
          new PointerEvent(type, { clientX, bubbles: true, pointerId: 1 }),
        )
      return {
        onUpdate,
        parts,
        press: (part: Part, x: number) => send(parts[part], 'pointerdown', x),
        move: (x: number) => send(captured, 'pointermove', x),
        release: (x: number) => send(captured, 'pointerup', x),
        done: () => {
          wrapper.unmount()
        },
      }
    }

    it.each<[Part, number, number, [number, number], 'low' | 'high']>([
      ['track', 20, 60, [20, 60], 'high'],
      ['track', 20, 10, [10, 20], 'low'],
      ['low', 20, 60, [20, 60], 'high'],
      ['high', 20, 10, [10, 20], 'low'],
      ['low', 0, 30, [0, 30], 'high'],
      ['high', 0, 30, [0, 30], 'high'],
      ['low', 100, 70, [70, 100], 'low'],
      ['high', 100, 70, [70, 100], 'low'],
    ])(
      'from the %s, both at %i, a press moved to %i gives %j',
      async (part, shared, to, expected, focused) => {
        const slider = setupRange([shared, shared])
        slider.press(part, shared)
        await nextTick()
        // Nothing moves until the pointer reaches another value.
        expect(slider.onUpdate).not.toHaveBeenCalled()
        expect(document.activeElement).toBe(
          slider.parts[part === 'high' ? 'high' : 'low'],
        )
        slider.move(to)
        await nextTick()
        expect(slider.onUpdate.mock.calls).toEqual([[expected]])
        expect(document.activeElement).toBe(slider.parts[focused])
        slider.release(to)
        slider.done()
      },
    )

    it('takes a track press beside the pair at once', async () => {
      const slider = setupRange([20, 20])
      slider.press('track', 60)
      await nextTick()
      expect(slider.onUpdate.mock.calls).toEqual([[[20, 60]]])
      expect(document.activeElement).toBe(slider.parts.high)
      // The picked thumb keeps the drag, and stops at the other one.
      slider.move(5)
      await nextTick()
      expect(slider.onUpdate).toHaveBeenLastCalledWith([20, 20])
      expect(document.activeElement).toBe(slider.parts.high)
      slider.done()
    })

    it('leaves a drag that started apart with its thumb', async () => {
      const slider = setupRange([20, 60])
      slider.press('low', 20)
      slider.move(60)
      slider.move(80)
      await nextTick()
      expect(slider.onUpdate.mock.calls).toEqual([[[60, 60]]])
      expect(document.activeElement).toBe(slider.parts.low)
      slider.done()
    })
  })

  it('flips horizontal arrows in rtl', async () => {
    const model = ref(50)
    const wrapper = mount({
      setup() {
        return () =>
          h(
            'div',
            { dir: 'rtl' },
            h(GhostSlider, {
              'aria-label': 'Amount',
              modelValue: model.value,
              'onUpdate:modelValue': (next) => {
                if (typeof next === 'number') model.value = next
              },
            }),
          )
      },
    })
    await wrapper
      .get('[role="slider"]')
      .trigger('keydown', { key: 'ArrowLeft' })
    expect(model.value).toBe(51)
  })

  it('submits range values through paired hidden inputs', () => {
    const wrapper = mount(GhostSlider, {
      props: {
        range: true,
        modelValue: [10, 90] as const,
        name: 'min',
        nameMax: 'max',
      },
      attrs: { 'aria-label': 'Band' },
    })
    const inputs = wrapper.findAll('input[type="hidden"]')
    expect(inputs).toHaveLength(2)
    expect(inputs[0]?.attributes('name')).toBe('min')
    expect(inputs[0]?.attributes('value')).toBe('10')
    expect(inputs[1]?.attributes('name')).toBe('max')
    expect(inputs[1]?.attributes('value')).toBe('90')
  })

  it('does not write its value into hidden inputs from the slot', async () => {
    const wrapper = mount(GhostSlider, {
      props: {
        range: true,
        modelValue: [10, 90] as const,
        name: 'min',
        nameMax: 'max',
      },
      attrs: { 'aria-label': 'Band' },
      slots: {
        default: () => [
          h('input', { type: 'hidden', name: 'unit', value: 'kg' }),
          h('span', h('input', { type: 'hidden', name: 'id', value: 'a1' })),
        ],
      },
    })
    await wrapper.setProps({ modelValue: [20, 80] })
    await nextTick()

    expect(
      wrapper
        .findAll<HTMLInputElement>('input[type="hidden"]')
        .map(({ element }) => [element.name, element.value]),
    ).toEqual([
      ['unit', 'kg'],
      ['id', 'a1'],
      ['min', '20'],
      ['max', '80'],
    ])
  })

  it('exposes the root element from a template ref', () => {
    const host = ref<GhostSliderExposed | null>(null)
    const wrapper = mount({
      setup() {
        return () =>
          h(GhostSlider, {
            ref: host,
            'aria-label': 'Amount',
          })
      },
    })
    expect(host.value?.element).toBe(wrapper.get('[data-part="root"]').element)
  })

  it('preserves fractional defaultValue and restores it on form reset for single sliders', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostSlider, {
                'aria-label': 'Opacity',
                name: 'opacity',
                min: 0,
                max: 1,
                step: 0.1,
                defaultValue: 0.2,
              }),
            ])
        },
      },
      { attachTo: document.body },
    )

    const form = wrapper.find('form').element as HTMLFormElement
    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('aria-valuenow')).toBe('0.2')
    expect(new FormData(form).get('opacity')).toBe('0.2')

    await thumb.trigger('keydown', { key: 'ArrowRight' })
    expect(thumb.attributes('aria-valuenow')).toBe('0.3')
    expect(new FormData(form).get('opacity')).toBe('0.3')

    form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(thumb.attributes('aria-valuenow')).toBe('0.2')
    expect(new FormData(form).get('opacity')).toBe('0.2')
    wrapper.unmount()
  })

  it('preserves fractional defaultValue and restores it on form reset for range sliders', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostSlider, {
                'aria-label': 'Band',
                range: true,
                name: 'minBand',
                nameMax: 'maxBand',
                min: 0,
                max: 1,
                step: 0.1,
                defaultValue: [0.2, 0.7] as const,
              }),
            ])
        },
      },
      { attachTo: document.body },
    )

    const form = wrapper.find('form').element as HTMLFormElement
    const thumbs = wrapper.findAll('[role="slider"]')
    expect(thumbs[0]?.attributes('aria-valuenow')).toBe('0.2')
    expect(thumbs[1]?.attributes('aria-valuenow')).toBe('0.7')
    expect(new FormData(form).get('minBand')).toBe('0.2')
    expect(new FormData(form).get('maxBand')).toBe('0.7')

    await thumbs[0]?.trigger('keydown', { key: 'ArrowRight' })
    await thumbs[1]?.trigger('keydown', { key: 'ArrowLeft' })
    expect(thumbs[0]?.attributes('aria-valuenow')).toBe('0.3')
    expect(thumbs[1]?.attributes('aria-valuenow')).toBe('0.6')

    form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(thumbs[0]?.attributes('aria-valuenow')).toBe('0.2')
    expect(thumbs[1]?.attributes('aria-valuenow')).toBe('0.7')
    expect(new FormData(form).get('minBand')).toBe('0.2')
    expect(new FormData(form).get('maxBand')).toBe('0.7')
    wrapper.unmount()
  })

  it('centers thumb and vertical rail according to resolved text direction', async () => {
    const dir = ref<'ltr' | 'rtl'>('ltr')
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('div', { dir: dir.value }, [
              h(GhostSlider, {
                'aria-label': 'Horizontal',
                modelValue: 50,
                'data-testid': 'horizontal',
              }),
              h(GhostSlider, {
                'aria-label': 'Vertical',
                orientation: 'vertical',
                modelValue: 50,
                'data-testid': 'vertical',
              }),
            ])
        },
      },
      { attachTo: document.body },
    )

    const hThumb = wrapper.get('[data-testid="horizontal"] [role="slider"]')
    const vThumb = wrapper.get('[data-testid="vertical"] [role="slider"]')
    const vRail = wrapper.get('[data-testid="vertical"] [data-part="rail"]')

    expect(hThumb.attributes('style')).toContain('translate(-50%, -50%)')
    expect(vThumb.attributes('style')).toContain('translate(-50%, 50%)')
    expect(vRail.attributes('style')).toContain('translateX(-50%)')

    dir.value = 'rtl'
    await nextTick()
    await nextTick()

    expect(hThumb.attributes('style')).toContain('translate(50%, -50%)')
    expect(vThumb.attributes('style')).toContain('translate(50%, 50%)')
    expect(vRail.attributes('style')).toContain('translateX(50%)')

    dir.value = 'ltr'
    await nextTick()
    await nextTick()

    expect(hThumb.attributes('style')).toContain('translate(-50%, -50%)')
    expect(vThumb.attributes('style')).toContain('translate(-50%, 50%)')
    expect(vRail.attributes('style')).toContain('translateX(-50%)')
    wrapper.unmount()
  })

  it('updates centering when dir changes reactively on the slider root', async () => {
    const dir = ref<'ltr' | 'rtl'>('ltr')
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(GhostSlider, {
              'aria-label': 'Reactive root dir',
              dir: dir.value,
              modelValue: 25,
            })
        },
      },
      { attachTo: document.body },
    )

    const thumb = wrapper.get('[role="slider"]')
    expect(thumb.attributes('style')).toContain('translate(-50%, -50%)')

    dir.value = 'rtl'
    await nextTick()
    await nextTick()

    expect(thumb.attributes('style')).toContain('translate(50%, -50%)')
    wrapper.unmount()
  })

  it('supports reactive non-English messages for both range naming routes without English fallback', async () => {
    const messages = ref<{
      minimum: string
      maximum: string
      formatMinimumLabel?: (label: string) => string
      formatMaximumLabel?: (label: string) => string
    }>({
      minimum: 'mínimo',
      maximum: 'máximo',
    })

    const ariaLabelWrapper = mount(
      {
        setup() {
          return () =>
            h(GhostSlider, {
              range: true,
              defaultValue: [10, 80] as const,
              'aria-label': 'Precio',
              messages: messages.value,
            })
        },
      },
      { attachTo: document.body },
    )

    const ariaThumbs = ariaLabelWrapper.findAll('[role="slider"]')
    expect(ariaThumbs[0]?.attributes('aria-label')).toBe('Precio mínimo')
    expect(ariaThumbs[1]?.attributes('aria-label')).toBe('Precio máximo')
    expect(ariaThumbs[0]?.attributes('aria-label')).not.toContain('minimum')
    expect(ariaThumbs[1]?.attributes('aria-label')).not.toContain('maximum')

    messages.value = {
      minimum: 'cota inferior',
      maximum: 'cota superior',
      formatMinimumLabel: (label) => `Mínimo de ${label}`,
      formatMaximumLabel: (label) => `Máximo de ${label}`,
    }
    await nextTick()
    expect(ariaThumbs[0]?.attributes('aria-label')).toBe('Mínimo de Precio')
    expect(ariaThumbs[1]?.attributes('aria-label')).toBe('Máximo de Precio')

    const labelledByWrapper = mount(
      {
        setup() {
          return () =>
            h('div', [
              h('span', { id: 'price-heading' }, 'Rango de precios'),
              h(GhostSlider, {
                range: true,
                defaultValue: [20, 70] as const,
                'aria-labelledby': 'price-heading',
                messages: messages.value,
              }),
            ])
        },
      },
      { attachTo: document.body },
    )

    const labelledThumbs = labelledByWrapper.findAll('[role="slider"]')
    const minIds =
      labelledThumbs[0]?.attributes('aria-labelledby')?.split(' ') ?? []
    const maxIds =
      labelledThumbs[1]?.attributes('aria-labelledby')?.split(' ') ?? []
    expect(minIds[0]).toBe('price-heading')
    expect(maxIds[0]).toBe('price-heading')
    const minHint = labelledByWrapper.get(`#${minIds[1] ?? ''}`)
    const maxHint = labelledByWrapper.get(`#${maxIds[1] ?? ''}`)
    expect(minHint.text()).toBe('cota inferior')
    expect(maxHint.text()).toBe('cota superior')
    expect(minHint.text()).not.toBe('minimum')
    expect(maxHint.text()).not.toBe('maximum')

    messages.value = {
      minimum: 'límite bajo',
      maximum: 'límite alto',
    }
    await nextTick()
    expect(minHint.text()).toBe('límite bajo')
    expect(maxHint.text()).toBe('límite alto')

    ariaLabelWrapper.unmount()
    labelledByWrapper.unmount()
  })

  it('describes the thumbs, not the root, from GhostFieldControl slot props', async () => {
    const invalid = ref(true)
    const wrapper = mount({
      setup() {
        return () =>
          h(
            GhostField,
            { invalid: invalid.value, required: true },
            {
              default: () => [
                h(GhostFieldDescription, null, () => 'Both ends count.'),
                h(GhostFieldControl, null, {
                  default: (field: Record<string, unknown>) =>
                    h(GhostSlider, {
                      ...field,
                      range: true,
                      defaultValue: [20, 70] as const,
                      'aria-label': 'Price',
                      'aria-required': 'true',
                    }),
                }),
              ],
            },
          )
      },
    })
    await flushPromises()

    const descriptionId = wrapper
      .get('[data-part="description"]')
      .attributes('id')
    const thumbs = wrapper.findAll('[role="slider"]')
    expect(thumbs).toHaveLength(2)
    for (const thumb of thumbs) {
      expect(thumb.attributes('aria-describedby')).toBe(descriptionId)
      expect(thumb.attributes('aria-invalid')).toBe('true')
      expect(thumb.attributes('aria-required')).toBe('true')
    }

    const root = wrapper.get('.ghost-slider')
    for (const name of [
      'aria-describedby',
      'aria-invalid',
      'aria-required',
      'invalid',
      'required',
    ]) {
      expect(root.attributes(name)).toBeUndefined()
    }

    invalid.value = false
    await nextTick()
    for (const thumb of thumbs) {
      expect(thumb.attributes('aria-invalid')).toBeUndefined()
      expect(thumb.attributes('aria-describedby')).toBe(descriptionId)
    }
    wrapper.unmount()
  })

  it.each(['horizontal', 'vertical'] as const)(
    'merges a string style over the %s root layout',
    async (orientation) => {
      const wrapper = mount(GhostSlider, {
        props: { orientation },
        attrs: {
          'aria-label': 'Volume',
          style: 'inline-size: 20rem; margin-block-start: 1rem',
        },
      })
      const root = wrapper.get<HTMLElement>('.ghost-slider').element
      expect(root.style.getPropertyValue('inline-size')).toBe('20rem')
      expect(root.style.getPropertyValue('margin-block-start')).toBe('1rem')
      // The component's own layout styles stay.
      expect(root.style.position).toBe('relative')

      await wrapper.setProps({ style: 'margin-block-start: 2rem' })
      expect(root.style.getPropertyValue('margin-block-start')).toBe('2rem')
      // No inline default comes back once the consumer drops its size.
      expect(root.style.getPropertyValue('inline-size')).toBe('')
      wrapper.unmount()
    },
  )

  it.each(['horizontal', 'vertical'] as const)(
    'leaves %s root display and size to author CSS',
    (orientation) => {
      const wrapper = mount(GhostSlider, {
        props: { orientation },
        attrs: { 'aria-label': 'Volume' },
      })
      const root = wrapper.get<HTMLElement>('.ghost-slider').element
      // Inline declarations outrank every stylesheet rule, so the root keeps
      // only the positioning context its rail needs.
      expect(root.style.position).toBe('relative')
      // Its own formatting context, so the sizing float and clear stay inside.
      expect(root.style.getPropertyValue('contain')).toBe('layout')
      for (const property of ['display', 'inline-size', 'block-size']) {
        expect(root.style.getPropertyValue(property)).toBe('')
      }

      wrapper.unmount()
    },
  )
})
