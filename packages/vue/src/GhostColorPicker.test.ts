import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, reactive, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type {
  GhostColorPickerExposed,
  GhostColorPickerPartExposed,
  GhostColorPickerProps,
} from './ghost-color-picker'
import GhostColorPicker from './GhostColorPicker.vue'
import GhostColorPickerContent from './GhostColorPickerContent.vue'
import GhostColorPickerPanel from './GhostColorPickerPanel.vue'
import GhostColorPickerTrigger from './GhostColorPickerTrigger.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'

const swatches = [
  { value: '#1D4ED8', label: 'Cobalt' },
  { value: '#0a0', label: 'Fern' },
  { value: '#ffffff', label: 'White' },
]

type Attrs = Record<string, unknown>
type Parts = 'inline' | 'popup'

/** One picker whose root props can change through `state`. */
function mountPicker(
  initial: GhostColorPickerProps & Attrs = {},
  parts: Parts = 'inline',
  attrs: { trigger?: Attrs; content?: Attrs } = {},
) {
  const state = reactive<Attrs>({ ...initial })
  const events: unknown[] = []
  const opens: boolean[] = []
  const root = ref<GhostColorPickerExposed | null>(null)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostColorPicker,
          {
            ref: root,
            'onUpdate:modelValue': (value) => {
              events.push(value)
            },
            'onUpdate:open': (open) => {
              opens.push(open as boolean)
            },
            ...state,
          },
          () =>
            parts === 'inline'
              ? h(GhostColorPickerPanel, { 'aria-label': 'Color' })
              : [
                  h(GhostColorPickerTrigger, {
                    'aria-label': 'Color',
                    ...attrs.trigger,
                  }),
                  h(GhostColorPickerContent, attrs.content, () =>
                    h(GhostColorPickerPanel),
                  ),
                ],
        ),
    }),
    { attachTo: document.body },
  )
  const get = (selector: string) => {
    const element = document.querySelector<HTMLElement>(selector)
    if (!element) throw new Error(`${selector} is not rendered`)
    return element
  }
  const thumb = (channel: string) =>
    get(`[data-part="${channel}"] [role="slider"]`)
  const press = async (channel: string, ...keys: string[]) => {
    for (const key of keys) {
      thumb(channel).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      )
      await settle()
    }
  }
  const levels = () =>
    [...document.querySelectorAll('[role="slider"]')].map((slider) =>
      Number(slider.getAttribute('aria-valuenow')),
    )
  const hex = () => get('[data-part="hex"]') as HTMLInputElement
  const type = async (text: string) => {
    hex().focus()
    hex().value = text
    hex().dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()
  }
  const key = async (name: string) => {
    const event = new KeyboardEvent('keydown', {
      key: name,
      bubbles: true,
      cancelable: true,
    })
    document.activeElement?.dispatchEvent(event)
    await settle()
    return event
  }
  const leave = async () => {
    hex().blur()
    await settle()
  }
  const radios = () => [
    ...document.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ]
  const checked = () => radios().map((radio) => radio.checked)
  const error = () => get('[data-part="error"]').textContent.trim()
  /** Pointer positions are percentages of an area of 200 by 100 pixels. */
  const pointer = async (type: string, x: number, y: number, init = {}) => {
    const area = get('[data-part="area"]')
    area.getBoundingClientRect = () => new DOMRect(10, 20, 200, 100)
    area.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        button: 0,
        isPrimary: true,
        pointerId: 1,
        clientX: 10 + x * 2,
        clientY: 20 + y,
        ...init,
      }),
    )
    await settle()
  }
  return {
    state,
    events,
    opens,
    root,
    wrapper,
    get,
    press,
    levels,
    hex,
    type,
    key,
    leave,
    radios,
    checked,
    error,
    pointer,
  }
}

/** Long enough for Floating UI, for focus and for a refused change. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 15))
}

if (typeof DOMRect === 'undefined') {
  vi.stubGlobal(
    'DOMRect',
    class {
      constructor(
        readonly left: number,
        readonly top: number,
        readonly width: number,
        readonly height: number,
      ) {}
      get right() {
        return this.left + this.width
      }
      get bottom() {
        return this.top + this.height
      }
    },
  )
}

describe('GhostColorPicker', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ''
  })
  // Runs first. An open picker would take the Escape of a later test.
  enableAutoUnmount(afterEach)

  describe('values', () => {
    it('gives the same text for a color from every control', async () => {
      const picker = mountPicker({ swatches })
      picker.radios()[2]?.click()
      await settle()
      await picker.press('brightness', 'ArrowLeft')
      await picker.type(' FFF ')
      await picker.key('Enter')
      await picker.press('brightness', 'ArrowLeft')
      await picker.press('brightness', 'ArrowRight')
      expect(picker.events).toEqual([
        '#ffffff',
        '#fcfcfc',
        '#ffffff',
        '#fcfcfc',
        '#ffffff',
      ])
    })

    it('adds the opacity with alpha, also for an opaque color', async () => {
      const picker = mountPicker({ alpha: true, defaultValue: '#0a0' })
      expect(picker.levels()).toEqual([120, 100, 67, 100])
      await picker.press('opacity', 'Home', 'End')
      await picker.type('#0a08')
      await picker.leave()
      expect(picker.events).toEqual(['#00aa0000', '#00aa00ff', '#00aa0088'])
    })

    it('does not rewrite a supplied color', async () => {
      const picker = mountPicker({ modelValue: '#FFF', swatches }, 'popup', {
        trigger: { id: 'field' },
      })
      expect(picker.get('#field').textContent).toBe('White')
      picker.state['swatches'] = []
      await nextTick()
      expect(picker.get('#field').textContent).toBe('#FFF')
      picker.get('#field').click()
      await settle()
      expect(picker.hex().value).toBe('#FFF')
      picker.hex().focus()
      await picker.leave()
      await picker.type('#ffffff')
      await picker.key('Enter')
      expect(picker.hex().value).toBe('#FFF')
      expect(picker.events).toEqual([])
    })

    it('shows a supplied opacity without alpha until the next change', async () => {
      const picker = mountPicker({ defaultValue: '#ff000080' })
      expect(picker.hex().value).toBe('#ff000080')
      await picker.press('hue', 'ArrowRight')
      expect(picker.events).toEqual(['#ff0400'])
    })

    it('shows no color for other text and keeps it', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const picker = mountPicker(
        { modelValue: 'red', name: 'color', defaultOpen: true },
        'popup',
      )
      await settle()
      expect(picker.get('[data-part="value"]').textContent).toBe('No color')
      expect(picker.hex().value).toBe('')
      expect(picker.levels()).toEqual([0, 100, 100])
      expect((picker.get('[name="color"]') as HTMLInputElement).value).toBe('')
      expect(picker.events).toEqual([])
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST197')
    })

    it('starts from red without a color, and emits on the first change', async () => {
      const picker = mountPicker()
      expect(picker.levels()).toEqual([0, 100, 100])
      expect(picker.hex().value).toBe('')
      expect(picker.events).toEqual([])
      await picker.press('hue', 'End')
      expect(picker.events).toEqual(['#ff0004'])
    })
  })

  describe('channels', () => {
    it('keeps hue and saturation through black and gray', async () => {
      const picker = mountPicker({ defaultValue: '#1d4ed8' })
      expect(picker.levels()).toEqual([224, 87, 85])
      await picker.press('brightness', 'Home')
      expect(picker.levels()).toEqual([224, 87, 0])
      await picker.press('brightness', 'End')
      expect(picker.levels()).toEqual([224, 87, 100])
      await picker.press('saturation', 'Home', 'End')
      expect(picker.levels()).toEqual([224, 100, 100])
      expect(picker.events).toEqual([
        '#000000',
        '#225cff',
        '#ffffff',
        '#0043ff',
      ])
    })

    it('keeps the hue for a gray from the parent, and takes any other', async () => {
      const picker = mountPicker({ modelValue: '#1d4ed8' })
      picker.state['modelValue'] = '#808080'
      await nextTick()
      expect(picker.levels()).toEqual([224, 0, 50])
      picker.state['modelValue'] = '#0a0'
      await nextTick()
      expect(picker.levels()).toEqual([120, 100, 67])
    })

    it('moves a slider that does not change the color without an event', async () => {
      const picker = mountPicker({ defaultValue: '#fff' })
      await picker.press('hue', 'PageUp')
      expect(picker.levels()).toEqual([36, 0, 100])
      expect(picker.events).toEqual([])
    })

    it('names the sliders and gives their values a unit', () => {
      const picker = mountPicker({
        alpha: true,
        defaultValue: '#1d4ed8',
        messages: { opacity: 'Coverage' },
      })
      expect(
        [...document.querySelectorAll('[role="slider"]')].map((slider) => [
          slider.getAttribute('aria-label'),
          slider.getAttribute('aria-valuetext'),
        ]),
      ).toEqual([
        ['Hue', '224\u00b0'],
        ['Saturation', '87%'],
        ['Brightness', '85%'],
        ['Coverage', '100%'],
      ])
      const { style } = picker.get('[data-part="panel"]')
      expect(style.getPropertyValue('--ghost-color-picker-color')).toBe(
        '#1d4ed8',
      )
      expect(
        Number(style.getPropertyValue('--ghost-color-picker-hue')),
      ).toBeCloseTo(224.3, 1)
    })

    it('goes back to the color of a parent that refuses', async () => {
      const picker = mountPicker({ modelValue: '#1d4ed8', swatches })
      await picker.press('brightness', 'Home')
      expect(picker.levels()).toEqual([224, 87, 85])
      picker.radios()[1]?.click()
      await settle()
      expect(picker.checked()).toEqual([true, false, false])
      await picker.type('fff')
      await picker.key('Enter')
      expect(picker.hex().value).toBe('#1d4ed8')
      expect(picker.events).toEqual(['#000000', '#00aa00', '#ffffff'])
    })
  })

  describe('swatches', () => {
    it('checks the first swatch of the current color', async () => {
      const picker = mountPicker({
        defaultValue: '#1d4ed8',
        swatches: [...swatches, { value: '#00aa00', label: 'Fern again' }],
      })
      expect(picker.checked()).toEqual([true, false, false, false])
      picker.radios()[3]?.click()
      await settle()
      expect(picker.checked()).toEqual([false, true, false, false])
      picker.radios()[3]?.click()
      await settle()
      expect(picker.checked()).toEqual([false, true, false, false])
      expect(
        [...document.querySelectorAll('[data-part="swatch-option"]')].map(
          (option) => option.getAttribute('data-state'),
        ),
      ).toEqual(['unchecked', 'checked', 'unchecked', 'unchecked'])
      await picker.press('hue', 'ArrowRight')
      expect(picker.checked()).toEqual([false, false, false, false])
      expect(picker.events).toEqual(['#00aa00', '#00aa03'])
    })

    it('leaves out a swatch without a hex color', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const picker = mountPicker({
        swatches: [{ value: 'tomato', label: 'Tomato' }, ...swatches],
      })
      expect(
        picker.radios().map((radio) => radio.getAttribute('aria-label')),
      ).toEqual(['Cobalt', 'Fern', 'White'])
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST198')
    })

    it('offers what a choice would give', async () => {
      const picker = mountPicker({
        swatches: [{ value: '#ff000080', label: 'Glass' }],
      })
      picker.radios()[0]?.click()
      await settle()
      expect(picker.events).toEqual(['#ff0000'])
      expect(picker.checked()).toEqual([true])
      picker.state['alpha'] = true
      await nextTick()
      expect(picker.checked()).toEqual([false])
    })
  })

  describe('text field', () => {
    it('keeps invalid text on Enter, says why, and never emits it', async () => {
      const picker = mountPicker({ defaultValue: '#1d4ed8' })
      await picker.type('#12')
      const enter = await picker.key('Enter')
      expect(enter.defaultPrevented).toBe(true)
      expect(picker.hex().value).toBe('#12')
      expect(picker.error()).toBe('Enter a hex color, such as #1d4ed8.')
      expect(picker.hex().getAttribute('aria-invalid')).toBe('true')
      expect(picker.hex().getAttribute('aria-describedby')).toBe(
        picker.get('[data-part="error"]').id,
      )
      await picker.type('#123')
      expect(picker.error()).toBe('')
      await picker.type('#12')
      await picker.leave()
      expect(picker.hex().value).toBe('#1d4ed8')
      expect(picker.hex().getAttribute('aria-describedby')).toBeNull()
      expect(picker.events).toEqual([])
    })

    it('commits an empty text as no color', async () => {
      const picker = mountPicker({ defaultValue: '#1d4ed8' })
      await picker.type(' ')
      await picker.leave()
      expect(picker.events).toEqual([null])
      expect(picker.hex().value).toBe('')
    })

    it('replaces a draft with a change from elsewhere', async () => {
      const picker = mountPicker({ modelValue: '#1d4ed8' })
      await picker.type('#12')
      await picker.key('Enter')
      picker.state['modelValue'] = '#00aa00'
      await nextTick()
      expect(picker.hex().value).toBe('#00aa00')
      expect(picker.error()).toBe('')
      await picker.leave()
      expect(picker.events).toEqual([])
    })

    it('takes an edit back on Escape, and closes on the next one', async () => {
      const picker = mountPicker(
        { defaultValue: '#1d4ed8', defaultOpen: true },
        'popup',
      )
      await settle()
      await picker.type('#fff')
      await picker.key('Escape')
      expect(picker.hex().value).toBe('#1d4ed8')
      expect(picker.opens).toEqual([])
      await picker.key('Escape')
      expect(picker.opens).toEqual([false])
      expect(picker.events).toEqual([])
    })

    it('commits a valid draft when the content closes', async () => {
      const picker = mountPicker(
        { defaultValue: '#1d4ed8', open: true },
        'popup',
      )
      await settle()
      await picker.type('#fff')
      document.body.dispatchEvent(
        new MouseEvent('pointerdown', { bubbles: true }),
      )
      expect(picker.events).toEqual(['#ffffff'])
      expect(picker.opens).toEqual([false])
      await settle()
      await picker.type('#000')
      picker.state['open'] = false
      await settle()
      expect(picker.events).toEqual(['#ffffff', '#000000'])
      expect(document.querySelector('[data-part="content"]')).toBeNull()
    })
  })

  describe('area', () => {
    it('sets saturation and brightness, and mirrors them in RTL', async () => {
      const picker = mountPicker({ defaultValue: '#ff0000' })
      await picker.pointer('pointerdown', 50, 0)
      await picker.pointer('pointermove', 120, 50)
      await picker.pointer('pointermove', 130, 50)
      await picker.pointer('pointerup', 130, 50)
      await picker.pointer('pointermove', 0, 0)
      expect(picker.events).toEqual(['#ff8080', '#800000'])
      expect(picker.levels()).toEqual([0, 100, 50])
      expect(picker.get('[data-part="area-thumb"]').style.cssText).toContain(
        '100%',
      )

      picker.get('[data-part="area"]').style.direction = 'rtl'
      picker.get('[data-part="panel"]').style.direction = 'rtl'
      await picker.pointer('pointerdown', 25, 50)
      expect(picker.levels()).toEqual([0, 75, 50])
    })

    it.each(['Escape', 'pointercancel'])(
      'returns to the first color on %s, with one event',
      async (reason) => {
        const picker = mountPicker(
          { defaultValue: '#000', defaultOpen: true },
          'popup',
        )
        await settle()
        await picker.press('hue', 'PageUp')
        await picker.pointer('pointerdown', 100, 0)
        await picker.pointer('pointermove', 100, 50)
        if (reason === 'Escape') await picker.key('Escape')
        else await picker.pointer('pointercancel', 0, 0)
        await picker.pointer('pointermove', 0, 0)
        expect(picker.events).toEqual(['#ff9900', '#804d00', '#000000'])
        // Also the hue, which black does not have.
        expect(picker.levels()).toEqual([36, 0, 0])
        expect(picker.opens).toEqual([])
      },
    )

    it('returns to a supplied opacity without alpha', async () => {
      const picker = mountPicker({ defaultValue: '#F008' })
      await picker.pointer('pointerdown', 100, 50)
      await picker.pointer('pointercancel', 0, 0)
      expect(picker.events).toEqual(['#800000', '#ff000088'])
    })

    it('emits nothing for a cancelled press that changed nothing', async () => {
      const picker = mountPicker({ defaultValue: '#ff0000' })
      await picker.pointer('pointerdown', 100, 0)
      await picker.pointer('pointercancel', 100, 0)
      expect(picker.events).toEqual([])
    })

    it('goes on from a color that the parent sets during a drag', async () => {
      const picker = mountPicker({ modelValue: '#ff0000' })
      await picker.pointer('pointerdown', 100, 0)
      picker.state['modelValue'] = '#00ff00'
      await nextTick()
      await picker.pointer('pointermove', 100, 50)
      expect(picker.events).toEqual(['#008000'])
    })

    it('ignores other buttons, a second finger and a disabled fieldset', async () => {
      const picker = mountPicker({ defaultValue: '#ff0000' })
      await picker.pointer('pointerdown', 0, 0, { button: 2 })
      await picker.pointer('pointerdown', 0, 0, { isPrimary: false })
      const fieldset = document.createElement('fieldset')
      fieldset.disabled = true
      const panel = picker.get('[data-part="panel"]')
      panel.replaceWith(fieldset)
      fieldset.append(panel)
      await picker.pointer('pointerdown', 0, 0)
      expect(picker.events).toEqual([])
    })
  })

  describe('field', () => {
    it('is a combobox that opens a dialog with the same name', async () => {
      const wrapper = mount(
        () =>
          h(GhostField, null, () => [
            h(GhostFieldLabel, null, () => 'Brand color'),
            h(GhostFieldControl, null, {
              default: (control: Attrs) =>
                h(GhostColorPicker, { defaultValue: '#1d4ed8' }, () => [
                  h(GhostColorPickerTrigger, control),
                  h(GhostColorPickerContent, null, () =>
                    h(GhostColorPickerPanel),
                  ),
                ]),
            }),
          ]),
        { attachTo: document.body },
      )
      const trigger = wrapper.get('[role="combobox"]')
      const label = wrapper.get('label')
      expect(trigger.text()).toBe('#1d4ed8')
      expect(trigger.attributes()).toMatchObject({
        'aria-haspopup': 'dialog',
        'aria-expanded': 'false',
      })
      await trigger.trigger('click')
      await settle()
      const dialog = document.querySelector('[role="dialog"]')
      expect(dialog?.getAttribute('aria-labelledby')).toBe(label.element.id)
      expect(trigger.attributes('aria-controls')).toBe(dialog?.id)
    })

    it.each([
      [{ 'aria-label': 'Paint' }, {}, 'Paint'],
      [
        { 'aria-label': 'Paint' },
        { 'aria-label': 'Paint picker' },
        'Paint picker',
      ],
      [{ 'aria-label': undefined }, {}, null],
    ])('names the dialog (%o, %o)', async (trigger, content, name) => {
      const picker = mountPicker({ defaultOpen: true }, 'popup', {
        trigger,
        content: { id: 'popup', ...content },
      })
      await settle()
      const dialog = picker.get('#popup')
      expect(dialog.getAttribute('aria-label')).toBe(name)
      // Never the trigger, whose text is the color.
      expect(dialog.hasAttribute('aria-labelledby')).toBe(false)
      expect(
        picker.get('[role="combobox"]').getAttribute('aria-controls'),
      ).toBe('popup')
    })

    it.each([
      ['the checked swatch', { swatches, defaultValue: '#0a0' }, 'Fern'],
      ['the first swatch', { swatches, defaultValue: '#123456' }, 'Cobalt'],
      ['the hue', { defaultValue: '#123456' }, 'Hue'],
    ])('opens on %s and returns to the trigger', async (_, props, name) => {
      const picker = mountPicker(props, 'popup')
      const trigger = picker.get('[role="combobox"]')
      trigger.focus()
      await picker.key('ArrowDown')
      expect(document.activeElement?.getAttribute('aria-label')).toBe(name)
      await picker.key('Escape')
      expect(document.activeElement).toBe(trigger)
      expect(picker.opens).toEqual([true, false])
    })

    it('passes the color and its label to the trigger slot', () => {
      const seen: unknown[] = []
      mount(() =>
        h(GhostColorPicker, { swatches, modelValue: '#fff' }, () =>
          h(GhostColorPickerTrigger, null, {
            default: (slot: unknown) => {
              seen.push(slot)
              return 'Color'
            },
          }),
        ),
      )
      expect(seen).toEqual([{ value: '#fff', label: 'White' }])
    })

    it('does nothing while it is disabled', async () => {
      const picker = mountPicker({
        swatches,
        alpha: true,
        disabled: true,
        name: 'color',
        defaultValue: '#0a0',
      })
      await picker.press('hue', 'ArrowRight')
      await picker.pointer('pointerdown', 0, 0)
      expect(picker.events).toEqual([])
      expect(picker.hex().disabled).toBe(true)
      expect(picker.radios().every((radio) => radio.disabled)).toBe(true)
      expect((picker.get('[name="color"]') as HTMLInputElement).disabled).toBe(
        true,
      )
    })

    it('focuses the trigger, or the first control without one', () => {
      const popup = mountPicker({}, 'popup')
      popup.root.value?.focus()
      expect(document.activeElement?.getAttribute('role')).toBe('combobox')
      popup.wrapper.unmount()
      const inline = mountPicker({ swatches })
      inline.root.value?.focus()
      expect(document.activeElement).toBe(inline.radios()[0])
    })

    it('gives the elements of its parts', async () => {
      const parts = [
        ref<GhostColorPickerPartExposed | null>(null),
        ref<GhostColorPickerPartExposed | null>(null),
        ref<GhostColorPickerPartExposed | null>(null),
      ] as const
      mount(
        () =>
          h(GhostColorPicker, { defaultOpen: true }, () => [
            h(GhostColorPickerTrigger, { ref: parts[0] }),
            h(GhostColorPickerContent, { ref: parts[1] }, () =>
              h(GhostColorPickerPanel, { ref: parts[2] }),
            ),
          ]),
        { attachTo: document.body },
      )
      await settle()
      expect(parts.map((part) => part.value?.element?.dataset['part'])).toEqual(
        ['trigger', 'content', 'panel'],
      )
    })
  })

  describe('form', () => {
    function mountForm(parts: Parts, props: GhostColorPickerProps = {}) {
      const events: unknown[] = []
      const wrapper = mount(
        () =>
          h('form', null, [
            h(
              GhostColorPicker,
              {
                name: 'color',
                swatches,
                'onUpdate:modelValue': (value) => {
                  events.push(value)
                },
                ...props,
              },
              () =>
                parts === 'inline'
                  ? h(GhostColorPickerPanel)
                  : [
                      h(GhostColorPickerTrigger),
                      h(GhostColorPickerContent, { portal: false }, () =>
                        h(GhostColorPickerPanel),
                      ),
                    ],
            ),
          ]),
        { attachTo: document.body },
      )
      const form = wrapper.element as HTMLFormElement
      const entries = () => [...new FormData(form).entries()]
      const reset = async () => {
        form.reset()
        await waitForFormResetDeferral()
        await settle()
      }
      return { wrapper, events, form, entries, reset }
    }

    it.each<Parts>(['inline', 'popup'])(
      'submits one entry and resets once (%s)',
      async (parts) => {
        const { wrapper, events, entries, reset } = mountForm(parts, {
          defaultOpen: true,
          defaultValue: '#0A0',
          alpha: true,
        })
        await settle()
        expect(entries()).toEqual([['color', '#0A0']])
        await reset()
        expect(events).toEqual([])
        await wrapper.findAll('input[type="radio"]')[0]?.trigger('change')
        await settle()
        expect(entries()).toEqual([['color', '#1d4ed8ff']])
        const hex = wrapper.get<HTMLInputElement>('[data-part="hex"]')
        await hex.setValue('#12')
        await reset()
        expect(events).toEqual(['#1d4ed8ff', '#00aa00ff'])
        expect(hex.element.value).toBe('#00aa00ff')
        expect(
          wrapper
            .findAll<HTMLInputElement>('input[type="radio"]')
            .map((radio) => radio.element.checked),
        ).toEqual([false, true, false])
      },
    )

    it('resets to a supplied opacity without alpha', async () => {
      const { wrapper, events, reset } = mountForm('inline', {
        defaultValue: '#ff000080',
      })
      await settle()
      await wrapper.findAll('input[type="radio"]')[0]?.trigger('change')
      await reset()
      expect(events).toEqual(['#1d4ed8', '#ff000080'])
    })

    it('needs a color when it is required, and goes to its first control', async () => {
      const { wrapper, form, events } = mountForm('inline', { required: true })
      await settle()
      const mirror = wrapper.get<HTMLInputElement>('[name="color"]').element
      expect(mirror.validationMessage).toBe('Choose a color.')
      expect(form.reportValidity()).toBe(false)
      await settle()
      expect(document.activeElement).toBe(
        wrapper.get('input[type="radio"]').element,
      )
      expect(wrapper.get('[data-part="hex"]').attributes('aria-invalid')).toBe(
        'true',
      )
      await wrapper.findAll('input[type="radio"]')[0]?.trigger('change')
      await settle()
      expect(form.checkValidity()).toBe(true)
      expect(events).toEqual(['#1d4ed8'])
    })
  })

  it.each<Parts>(['inline', 'popup'])(
    'renders the same on the server and the client (%s)',
    async (parts) => {
      const app = () =>
        createSSRApp(() =>
          h(
            GhostColorPicker,
            { swatches, modelValue: '#0a0', alpha: true },
            () =>
              parts === 'inline'
                ? h(GhostColorPickerPanel)
                : [
                    h(GhostColorPickerTrigger),
                    h(GhostColorPickerContent, null, () =>
                      h(GhostColorPickerPanel),
                    ),
                  ],
          ),
        )
      const html = await renderToString(app())
      expect(html).toContain(parts === 'inline' ? '120\u00b0' : 'Fern')
      expect(html).not.toContain('role="dialog"')
      const container = document.createElement('div')
      container.innerHTML = html
      document.body.append(container)
      const error = vi
        .spyOn(console, 'error')
        .mockImplementation(() => undefined)
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      app().mount(container)
      expect(error).not.toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
    },
  )

  it.each([
    ['GhostColorPickerTrigger', GhostColorPickerTrigger],
    ['GhostColorPickerContent', GhostColorPickerContent],
    ['GhostColorPickerPanel', GhostColorPickerPanel],
  ])('%s says that it needs the root', (name, part) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(part)).toThrow(
      `${name} must be used inside GhostColorPicker`,
    )
  })
})
