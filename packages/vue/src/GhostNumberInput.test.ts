import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostNumberInput from './GhostNumberInput.vue'
import type { GhostNumberInputExposed } from './ghost-number-input'

describe('GhostNumberInput', () => {
  it('renders a spinbutton with increment and decrement controls', () => {
    const wrapper = mount(GhostNumberInput)
    expect(wrapper.get('[role="spinbutton"]').attributes('data-part')).toBe(
      'input',
    )
    expect(wrapper.find('[data-part="decrement"]').exists()).toBe(true)
    expect(wrapper.find('[data-part="increment"]').exists()).toBe(true)
    expect(wrapper.attributes('data-part')).toBe('root')
    expect(wrapper.classes()).toContain('ghost-number-input')
  })

  it('renders stepper slots inside the named buttons', () => {
    const wrapper = mount(GhostNumberInput, {
      slots: {
        decrement: '<svg data-minus />',
        increment: '<svg data-plus />',
      },
    })
    const less = wrapper.get('button[aria-label="Decrease"]')
    const more = wrapper.get('button[aria-label="Increase"]')
    expect(less.find('[data-minus]').exists()).toBe(true)
    expect(more.find('[data-plus]').exists()).toBe(true)
    expect(less.text() + more.text()).toBe('')
  })

  it('emits update:modelValue when increment is clicked', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { defaultValue: 2, min: 0, max: 10, step: 1 },
    })

    await wrapper.get('[data-part="increment"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([3])
  })

  it('clamps typed values on blur', async () => {
    const amount = ref(5)
    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostNumberInput, {
            modelValue: amount.value,
            min: 0,
            max: 9,
            'onUpdate:modelValue': (value: number | null) => {
              amount.value = value ?? 0
            },
          })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    const input = wrapper.get('input').element as HTMLInputElement

    input.value = '42'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(new FocusEvent('blur', { bubbles: true }))
    await nextTick()

    expect(amount.value).toBe(9)
    expect(input.value).toBe('9')
    wrapper.unmount()
  })

  it('steps with arrow keys', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 4, step: 2, min: 0, max: 10 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]')

    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([6])

    await wrapper.setProps({ modelValue: 6 })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([4])
    wrapper.unmount()
  })

  it('sets aria-valuemin, aria-valuemax, and aria-valuenow', () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 7, min: 1, max: 12 },
    })
    const input = wrapper.get('[role="spinbutton"]')

    expect(input.attributes('aria-valuemin')).toBe('1')
    expect(input.attributes('aria-valuemax')).toBe('12')
    expect(input.attributes('aria-valuenow')).toBe('7')
  })

  it('disables decrement at the minimum bound', () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 1, min: 1, max: 5 },
    })

    expect(
      wrapper.get('[data-part="decrement"]').attributes('disabled'),
    ).toBeDefined()
    expect(
      wrapper.get('[data-part="increment"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('applies data-state precedence for invalid over disabled', () => {
    const wrapper = mount(GhostNumberInput, {
      props: { invalid: true, disabled: true },
    })

    expect(wrapper.attributes('data-state')).toBe('invalid')
  })

  it('resets uncontrolled value after native form reset', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostNumberInput, { defaultValue: 3, min: 1, name: 'rows' }),
            ])
        },
      },
      { attachTo: document.body },
    )
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    const hidden = wrapper.get('input[type="hidden"]')
      .element as HTMLInputElement

    input.value = '8'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(new FocusEvent('blur', { bubbles: true }))
    await nextTick()
    expect(input.value).toBe('8')

    wrapper.get('form').element.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(input.value).toBe('3')
    expect(hidden.value).toBe('3')
    wrapper.unmount()
  })

  it('steps from a typed draft before ArrowUp commits it', async () => {
    const wrapper = mount(GhostNumberInput, {
      attachTo: document.body,
      props: { defaultValue: 25, step: 5, min: 0, max: 100 },
    })
    const input = wrapper.get('[role="spinbutton"]')

    await input.trigger('focus')
    await input.setValue('50')
    await input.trigger('keydown', { key: 'ArrowUp' })

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([55])
    expect((input.element as HTMLInputElement).value).toBe('55')
    wrapper.unmount()
  })

  it('steps from a typed draft under v-model before the parent re-renders', async () => {
    const model = ref<number | null>(25)
    const wrapper = mount(GhostNumberInput, {
      attachTo: document.body,
      props: {
        modelValue: model.value,
        step: 5,
        min: 0,
        max: 100,
        'onUpdate:modelValue': (next: number | null) => {
          model.value = next
        },
      },
    })
    const input = wrapper.get('[role="spinbutton"]')

    await input.trigger('focus')
    await input.setValue('50')
    await input.trigger('keydown', { key: 'ArrowUp' })

    expect(wrapper.emitted('update:modelValue')).toEqual([[50], [55]])
    wrapper.unmount()
  })

  it('reverts invalid blur text to the last committed value', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 12 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement

    input.focus()
    input.value = '12abc'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(new FocusEvent('blur', { bubbles: true }))
    await nextTick()

    expect(input.value).toBe('12')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('commits on Enter so a form submit sees the latest value', async () => {
    const amount = ref(10)
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(
              'form',
              {
                onSubmit: (event: Event) => {
                  event.preventDefault()
                },
              },
              [
                h(GhostNumberInput, {
                  modelValue: amount.value,
                  name: 'qty',
                  step: 1,
                  'onUpdate:modelValue': (value: number | null) => {
                    amount.value = value ?? 0
                  },
                }),
                h('button', { type: 'submit' }, 'Go'),
              ],
            )
        },
      },
      { attachTo: document.body },
    )
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    const hidden = wrapper.get('input[type="hidden"]')
      .element as HTMLInputElement

    input.focus()
    input.value = '44'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
    await nextTick()

    expect(amount.value).toBe(44)
    expect(input.value).toBe('44')
    expect(hidden.value).toBe('44')
    wrapper.unmount()
  })

  it('keeps accepted Enter commits visible and reconciles rejected or invalid drafts', async () => {
    const amount = ref(10)
    const acceptUpdates = ref(true)
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(GhostNumberInput, {
              modelValue: amount.value,
              name: 'qty',
              'onUpdate:modelValue': (value: number | null) => {
                if (acceptUpdates.value && value !== null) {
                  amount.value = value
                }
              },
            })
        },
      },
      { attachTo: document.body },
    )
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    const hidden = wrapper.get('input[type="hidden"]')
      .element as HTMLInputElement

    input.focus()
    input.value = '44'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
    await nextTick()

    expect(amount.value).toBe(44)
    expect(input.value).toBe('44')
    expect(hidden.value).toBe('44')

    acceptUpdates.value = false
    input.value = '99'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
    await nextTick()

    expect(amount.value).toBe(44)
    expect(input.value).toBe('44')
    expect(hidden.value).toBe('44')

    input.value = '44abc'
    input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    )
    await nextTick()

    expect(amount.value).toBe(44)
    expect(input.value).toBe('44')
    expect(hidden.value).toBe('44')
    wrapper.unmount()
  })

  it('keeps controlled state authoritative after accepted and rejected steps', async () => {
    const amount = ref(5)
    const acceptUpdates = ref(true)
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(GhostNumberInput, {
              modelValue: amount.value,
              name: 'qty',
              'onUpdate:modelValue': (value: number | null) => {
                if (acceptUpdates.value && value !== null) {
                  amount.value = value
                }
              },
            })
        },
      },
      { attachTo: document.body },
    )
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    const hidden = wrapper.get('input[type="hidden"]')
      .element as HTMLInputElement
    const incrementButton = wrapper.get('[data-part="increment"]')

    await incrementButton.trigger('click')
    expect(amount.value).toBe(6)
    expect(input.value).toBe('6')
    expect(hidden.value).toBe('6')

    acceptUpdates.value = false
    await incrementButton.trigger('click')
    await nextTick()
    expect(amount.value).toBe(6)
    expect(input.value).toBe('6')
    expect(hidden.value).toBe('6')

    await wrapper.get('[data-part="decrement"]').trigger('click')
    await nextTick()
    expect(amount.value).toBe(6)
    expect(input.value).toBe('6')
    expect(hidden.value).toBe('6')

    // Keyboard stepping keeps focus in the field (editing state), which must
    // still reconcile the visible text after the parent rejects the step.
    input.focus()
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    )
    await nextTick()
    await nextTick()
    expect(amount.value).toBe(6)
    expect(input.value).toBe('6')
    expect(hidden.value).toBe('6')

    acceptUpdates.value = true
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    )
    await nextTick()
    expect(amount.value).toBe(7)
    expect(input.value).toBe('7')
    expect(hidden.value).toBe('7')
    wrapper.unmount()
  })

  it('puts name on the hidden input and submits the machine value', () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 1234.5, name: 'amount', locale: 'de-DE' },
    })
    const spinbutton = wrapper.get('[role="spinbutton"]')
    const hidden = wrapper.get('input[type="hidden"]')

    expect(spinbutton.attributes('name')).toBeUndefined()
    expect(hidden.attributes('name')).toBe('amount')
    expect((hidden.element as HTMLInputElement).value).toBe('1234.5')
    expect((spinbutton.element as HTMLInputElement).value).toContain('1')
  })

  it('validates, submits and resets with an external form owner', async () => {
    const owner = ref<string | undefined>('a')
    const disabled = ref(false)
    const wrapper = mount(
      {
        setup: () => () =>
          h('div', [
            h('form', { id: 'a' }),
            h('form', { id: 'b' }, [
              h(GhostNumberInput, {
                name: 'seats',
                form: owner.value,
                disabled: disabled.value,
                required: true,
              }),
            ]),
          ]),
      },
      { attachTo: document.body },
    )
    const a = wrapper.get<HTMLFormElement>('#a').element
    const b = wrapper.get<HTMLFormElement>('#b').element
    const input = wrapper.get<HTMLInputElement>('[role="spinbutton"]')
    const entries = (form: HTMLFormElement) => [...new FormData(form)]

    expect(input.element.form).toBe(a)
    expect([a.checkValidity(), b.checkValidity()]).toEqual([false, true])

    await input.setValue('42')
    await input.trigger('blur')
    expect([a.checkValidity(), b.checkValidity()]).toEqual([true, true])
    expect(entries(a)).toEqual([['seats', '42']])
    expect(entries(b)).toEqual([])

    // Only the owner resets the control.
    b.reset()
    await waitForFormResetDeferral()
    expect(input.element.value).toBe('42')
    a.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(input.element.value).toBe('')
    expect(a.checkValidity()).toBe(false)

    disabled.value = true
    await nextTick()
    expect(a.checkValidity()).toBe(true)
    expect(entries(a)).toEqual([])
    disabled.value = false

    // Without `form`, the containing form owns both inputs again.
    owner.value = undefined
    await nextTick()
    expect(input.element.form).toBe(b)
    expect([a.checkValidity(), b.checkValidity()]).toEqual([true, false])
    expect(entries(a)).toEqual([])
    expect(entries(b)).toEqual([['seats', '']])
    wrapper.unmount()
  })

  it('exposes focus and increment through the template ref', async () => {
    const component = ref<GhostNumberInputExposed | null>(null)
    const Host = defineComponent({
      setup() {
        return () =>
          h(GhostNumberInput, {
            ref: component,
            defaultValue: 2,
            min: 0,
            max: 20,
          })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })

    component.value?.focus()
    expect(document.activeElement).toBe(
      wrapper.get('[role="spinbutton"]').element,
    )

    component.value?.increment()
    await nextTick()
    expect(component.value?.element?.value).toBe('3')
    wrapper.unmount()
  })

  it('ignores increment when readonly', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 4, readonly: true },
    })

    await wrapper.get('[data-part="increment"]').trigger('click')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('jumps to min and max with Home and End', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 5, min: 1, max: 9 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]')

    await input.trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1])

    await wrapper.setProps({ modelValue: 1 })
    await input.trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([9])
    wrapper.unmount()
  })

  it('treats Home as a caret move when min is unset', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 1200.5, locale: 'en-US', max: 9999 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    input.focus()
    await nextTick()
    const before = input.value
    input.setSelectionRange(3, 3)

    const event = new KeyboardEvent('keydown', {
      key: 'Home',
      bubbles: true,
      cancelable: true,
    })
    input.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(input.value).toBe(before)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it('treats End as a caret move when max is unset', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 1200.5, locale: 'en-US', min: 0 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]').element as HTMLInputElement
    input.focus()
    await nextTick()
    const before = input.value
    input.setSelectionRange(3, 3)

    const event = new KeyboardEvent('keydown', {
      key: 'End',
      bubbles: true,
      cancelable: true,
    })
    input.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(false)
    expect(input.value).toBe(before)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })

  it.each(['altKey', 'ctrlKey', 'metaKey'])(
    'leaves %s combinations to text editing and the browser',
    async (modifier) => {
      const wrapper = mount(GhostNumberInput, {
        props: { modelValue: 5, min: 1, max: 9 },
        attachTo: document.body,
      })
      const input = wrapper.get<HTMLInputElement>('[role="spinbutton"]')
      await input.setValue('7')

      for (const key of [
        'ArrowUp',
        'ArrowDown',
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
        input.element.dispatchEvent(event)
        await nextTick()
        expect(event.defaultPrevented, key).toBe(false)
      }

      expect(input.element.value).toBe('7')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    },
  )

  it.each(['Home', 'End'])(
    'leaves Shift+%s to text selection and keeps the draft',
    async (key) => {
      const wrapper = mount(GhostNumberInput, {
        props: { modelValue: 5, min: 1, max: 9 },
        attachTo: document.body,
      })
      const input = wrapper.get<HTMLInputElement>('[role="spinbutton"]')
      await input.setValue('7')
      const event = new KeyboardEvent('keydown', {
        key,
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      })
      input.element.dispatchEvent(event)
      await nextTick()

      expect(event.defaultPrevented).toBe(false)
      expect(input.element.value).toBe('7')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.unmount()
    },
  )

  it('leaves Enter and arrow keys to an input method while it composes', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { defaultValue: 5, locale: 'ja-JP' },
      attachTo: document.body,
    })
    const input = wrapper.get<HTMLInputElement>('[role="spinbutton"]')
    await input.setValue('１２')

    await input.trigger('keydown', { key: 'ArrowDown', isComposing: true })
    await input.trigger('keydown', { key: 'Enter', isComposing: true })
    // Safari ends the composition before the Enter that confirmed it.
    await input.trigger('keydown', { key: 'Enter', keyCode: 229 })
    expect(input.element.value).toBe('１２')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:modelValue')).toEqual([[12]])
    expect(input.element.value).toBe('12')
    wrapper.unmount()
  })

  it('steps ten times with PageUp and PageDown', async () => {
    const wrapper = mount(GhostNumberInput, {
      props: { modelValue: 0, step: 1, max: 100 },
      attachTo: document.body,
    })
    const input = wrapper.get('[role="spinbutton"]')

    await input.trigger('keydown', { key: 'PageUp' })
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([10])

    await wrapper.setProps({ modelValue: 10 })
    await input.trigger('keydown', { key: 'PageDown' })
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([0])
    wrapper.unmount()
  })

  describe('without an edit', () => {
    function mountForm(
      initial: number | null,
      props: Record<string, unknown> = {},
    ) {
      const model = ref(initial)
      const updates: (number | null)[] = []
      const wrapper = mount(
        defineComponent({
          setup() {
            return () =>
              h('form', [
                h(GhostNumberInput, {
                  modelValue: model.value,
                  name: 'rate',
                  locale: 'en-US',
                  ...props,
                  'onUpdate:modelValue': (next: number | null) => {
                    updates.push(next)
                    model.value = next
                  },
                }),
              ])
          },
        }),
        { attachTo: document.body },
      )
      return {
        wrapper,
        model,
        updates,
        input: wrapper.get('[role="spinbutton"]').element as HTMLInputElement,
        submitted: () => new FormData(wrapper.get('form').element).get('rate'),
      }
    }

    const percent = { formatOptions: { style: 'percent' } }

    function type(input: HTMLInputElement, text: string): void {
      input.value = text
      input.dispatchEvent(new InputEvent('input', { bubbles: true }))
    }

    function press(input: HTMLInputElement, key: string): void {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    }

    it.each([{ readonly: true }, { readonly: false }])(
      'keeps full precision through focus and blur with %o',
      async ({ readonly }) => {
        const { wrapper, model, updates, input, submitted } = mountForm(0.126, {
          ...percent,
          readonly,
        })
        expect(input.value).toBe('13%')

        input.focus()
        await nextTick()
        input.blur()
        await nextTick()

        expect(updates).toEqual([])
        expect(model.value).toBe(0.126)
        expect(submitted()).toBe('0.126')
        expect(input.value).toBe('13%')
        wrapper.unmount()
      },
    )

    it('keeps full precision on Enter', async () => {
      const { wrapper, updates, input, submitted } = mountForm(0.126, percent)

      input.focus()
      press(input, 'Enter')
      await nextTick()

      expect(updates).toEqual([])
      expect(submitted()).toBe('0.126')
      wrapper.unmount()
    })

    it('keeps a value outside the bounds on blur', async () => {
      const { wrapper, updates, input } = mountForm(20, { max: 9 })

      input.focus()
      input.blur()
      await nextTick()

      expect(updates).toEqual([])
      expect(input.value).toBe('20')
      wrapper.unmount()
    })

    it.each([
      [150, { max: 100 }, 'increment', 'ArrowUp', 'PageUp', 100],
      [-5, { min: 0 }, 'decrement', 'ArrowDown', 'PageDown', 0],
    ] as const)(
      'moves %s only toward the range %o',
      async (initial, bounds, away, arrow, page, bound) => {
        const { wrapper, updates, input } = mountForm(initial, bounds)
        const toward = away === 'increment' ? 'decrement' : 'increment'
        const button = wrapper.get(`[data-part="${away}"]`)
        const exposed = wrapper.getComponent(GhostNumberInput)
          .vm as unknown as GhostNumberInputExposed

        expect(button.attributes()).toHaveProperty('disabled')
        press(input, arrow)
        press(input, page)
        exposed[away]()
        await nextTick()
        expect(updates).toEqual([])

        await wrapper.get(`[data-part="${toward}"]`).trigger('click')
        expect(updates).toEqual([bound])
        wrapper.unmount()
      },
    )

    describe('with outOfRange="keep"', () => {
      const keep = { min: 1, max: 100, outOfRange: 'keep' }

      it.each(['blur', 'Enter'])(
        'commits a number beyond the bounds once on %s',
        async (commit) => {
          const { wrapper, updates, input, submitted } = mountForm(20, keep)

          input.focus()
          type(input, '150')
          if (commit === 'Enter') press(input, 'Enter')
          await nextTick()
          input.blur()
          await nextTick()

          expect(updates).toEqual([150])
          expect(input.value).toBe('150')
          expect(submitted()).toBe('150')
          expect(input.getAttribute('aria-valuenow')).toBe('150')
          expect(input.hasAttribute('aria-invalid')).toBe(false)
          wrapper.unmount()
        },
      )

      it('commits a draft before a step, a decimal comma, and an empty field', async () => {
        const { wrapper, updates, input } = mountForm(20, {
          ...keep,
          locale: 'de-DE',
        })

        type(input, '150,5')
        press(input, 'ArrowUp')
        await nextTick()
        expect(updates).toEqual([150.5])

        press(input, 'ArrowDown')
        await nextTick()
        expect(updates).toEqual([150.5, 100])

        type(input, '')
        input.dispatchEvent(new FocusEvent('blur'))
        expect(updates).toEqual([150.5, 100, null])
        wrapper.unmount()
      })

      it('goes back to the value of a parent that refuses the number', async () => {
        const { wrapper, updates, input, submitted } = mountForm(20, {
          ...keep,
          modelValue: 20,
        })

        type(input, '150')
        press(input, 'Enter')
        await nextTick()

        expect(updates).toEqual([150])
        expect(input.value).toBe('20')
        expect(submitted()).toBe('20')
        wrapper.unmount()
      })
    })

    describe('while a button is held', () => {
      beforeEach(() => {
        vi.useFakeTimers()
      })
      afterEach(() => {
        vi.useRealTimers()
      })

      function send(
        button: Element,
        type: string,
        init: PointerEventInit = {},
      ): void {
        button.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            isPrimary: true,
            pointerType: 'mouse',
            ...init,
          }),
        )
      }

      it.each<[string, (host: ReturnType<typeof mountForm>) => unknown]>([
        [
          'the pointer is canceled',
          ({ wrapper }) => {
            send(
              wrapper.get('[data-part="increment"]').element,
              'pointercancel',
            )
          },
        ],
        [
          'the window loses focus',
          () => {
            window.dispatchEvent(new Event('blur'))
          },
        ],
        [
          'a mouse opens the context menu',
          ({ wrapper }) => {
            send(wrapper.get('[data-part="increment"]').element, 'contextmenu')
          },
        ],
        [
          'the component unmounts',
          ({ wrapper }) => {
            wrapper.unmount()
          },
        ],
      ])('stops when %s', async (_name, stop) => {
        const host = mountForm(1)
        send(host.wrapper.get('[data-part="increment"]').element, 'pointerdown')
        await vi.advanceTimersByTimeAsync(575)
        expect(host.updates).toEqual([2, 3])

        stop(host)
        await vi.advanceTimersByTimeAsync(2000)
        expect(host.updates).toEqual([2, 3])
        host.wrapper.unmount()
      })

      it('stops for good when the control is disabled for a moment', async () => {
        const wrapper = mount(GhostNumberInput, { props: { defaultValue: 1 } })
        send(wrapper.get('[data-part="increment"]').element, 'pointerdown')
        await vi.advanceTimersByTimeAsync(100)
        await wrapper.setProps({ disabled: true })
        await wrapper.setProps({ disabled: false })
        await vi.advanceTimersByTimeAsync(2000)
        expect(wrapper.emitted('update:modelValue')).toBeUndefined()
        wrapper.unmount()
      })

      it('asks a parent that refuses the value only once', async () => {
        const { wrapper, updates } = mountForm(5, { modelValue: 5 })
        send(wrapper.get('[data-part="increment"]').element, 'pointerdown')
        await vi.advanceTimersByTimeAsync(2000)
        expect(updates).toEqual([6])
        wrapper.unmount()
      })

      it.each([
        ['another button', { button: 2 }],
        ['a second finger', { isPrimary: false, pointerType: 'touch' }],
      ])('ignores %s', async (_name, init) => {
        const { wrapper, updates } = mountForm(1)
        send(
          wrapper.get('[data-part="increment"]').element,
          'pointerdown',
          init,
        )
        await vi.advanceTimersByTimeAsync(2000)
        expect(updates).toEqual([])
        wrapper.unmount()
      })
    })

    it('shows and keeps an external update that arrives during focus', async () => {
      const { wrapper, model, updates, input, submitted } = mountForm(4)

      input.focus()
      model.value = 18
      await nextTick()
      expect(input.value).toBe('18')
      input.blur()
      await nextTick()

      expect(updates).toEqual([])
      expect(model.value).toBe(18)
      expect(input.value).toBe('18')
      expect(submitted()).toBe('18')
      wrapper.unmount()
    })

    it('keeps an external update that arrives after Enter commits an edit', async () => {
      const { wrapper, model, updates, input } = mountForm(4)

      input.focus()
      type(input, '5')
      press(input, 'Enter')
      await nextTick()
      model.value = 18
      await nextTick()
      input.blur()
      await nextTick()

      expect(updates).toEqual([5])
      expect(input.value).toBe('18')
      wrapper.unmount()
    })

    it('commits a typed edit over an external update', async () => {
      const { wrapper, model, updates, input } = mountForm(4)

      input.focus()
      type(input, '7')
      model.value = 18
      await nextTick()
      expect(input.value).toBe('7')
      input.blur()
      await nextTick()

      expect(updates).toEqual([7])
      expect(input.value).toBe('7')
      wrapper.unmount()
    })

    it.each(['keyboard', 'button'])(
      'steps by %s from the exact value, not its rounded display',
      async (via) => {
        const { wrapper, updates, input } = mountForm(0.126, {
          ...percent,
          step: 0.01,
        })

        input.focus()
        if (via === 'keyboard') press(input, 'ArrowUp')
        else wrapper.get<HTMLElement>('[data-part="increment"]').element.click()
        await nextTick()

        expect(updates).toEqual([0.136])
        wrapper.unmount()
      },
    )

    it('accumulates steps taken before the parent re-renders', async () => {
      const { wrapper, updates, input, submitted } = mountForm(0.126, {
        ...percent,
        step: 0.01,
      })

      input.focus()
      press(input, 'ArrowUp')
      press(input, 'ArrowUp')
      press(input, 'ArrowDown')
      await nextTick()

      expect(updates).toEqual([0.136, 0.146, 0.136])
      expect(submitted()).toBe('0.136')
      expect(input.value).toBe('14%')
      wrapper.unmount()
    })

    it('drops a draft when the field turns read-only before blur', async () => {
      const readonly = ref(false)
      const updates: unknown[] = []
      const wrapper = mount(
        () =>
          h(GhostNumberInput, {
            modelValue: 4,
            readonly: readonly.value,
            'onUpdate:modelValue': (next: number | null) => {
              updates.push(next)
            },
          }),
        { attachTo: document.body },
      )
      const input = wrapper.get('[role="spinbutton"]')
        .element as HTMLInputElement

      input.focus()
      type(input, '9')
      readonly.value = true
      await nextTick()
      input.blur()
      await nextTick()

      expect(updates).toEqual([])
      expect(input.value).toBe('4')
      wrapper.unmount()
    })
  })

  it('renders deterministically on the server', async () => {
    const html = await renderToString(
      h(GhostNumberInput, { defaultValue: 4, min: 0, max: 10 }),
    )
    expect(html).toContain('role="spinbutton"')
    expect(html).toContain('ghost-number-input')
  })

  it.each(['inputmode', 'inputMode'])(
    'lets a consumer %s replace the decimal default',
    async (key) => {
      const html = await renderToString(
        h(GhostNumberInput, { 'aria-label': 'Offset', [key]: 'text' }),
      )
      expect(html.match(/inputmode="[^"]*"/gi)).toEqual(['inputmode="text"'])
    },
  )

  it('keeps the decimal inputmode when the consumer sets none', async () => {
    const html = await renderToString(
      h(GhostNumberInput, { 'aria-label': 'Offset', inputmode: undefined }),
    )
    expect(html.match(/inputmode="[^"]*"/gi)).toEqual(['inputmode="decimal"'])
  })
})
