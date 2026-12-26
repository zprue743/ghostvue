import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type Ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostTextarea from './GhostTextarea.vue'
import type { GhostTextareaExposed } from './ghost-textarea'

describe('GhostTextarea', () => {
  it('renders a native textarea with library defaults', () => {
    const wrapper = mount(GhostTextarea)
    const root = wrapper.get('textarea')

    expect(root.element.tagName).toBe('TEXTAREA')
    expect(root.classes()).toContain('ghost-textarea')
    expect(root.attributes('data-part')).toBe('root')
    expect(root.attributes('rows')).toBe('2')
    expect(root.element.style.getPropertyValue('--_ghost-textarea-rows')).toBe(
      '2',
    )
    expect(root.element.value).toBe('')
    expect(root.attributes()).not.toHaveProperty('disabled')
    expect(root.attributes('aria-invalid')).toBeUndefined()
  })

  it('updates an uncontrolled model from native input', async () => {
    const wrapper = mount(GhostTextarea, {
      props: { defaultValue: 'draft' },
    })
    const root = wrapper.get('textarea')

    expect(root.element.value).toBe('draft')
    await root.setValue('edited')

    expect(root.element.value).toBe('edited')
    expect(wrapper.emitted('update:modelValue')).toEqual([['edited']])
  })

  it('emits updates without writing through a controlled parent', async () => {
    const wrapper = mount(GhostTextarea, {
      props: { modelValue: 'locked' },
    })
    const root = wrapper.get('textarea')

    await root.setValue('next')
    await nextTick()

    expect(wrapper.emitted('update:modelValue')).toEqual([['next']])
    expect(root.element.value).toBe('locked')
  })

  it('keeps the caret when a v-model parent writes the emit back', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          const notes = ref('abcd')
          return () =>
            h(GhostTextarea, {
              'aria-label': 'Notes',
              modelValue: notes.value,
              'onUpdate:modelValue': (value: string) => {
                notes.value = value
              },
            })
        },
      }),
      { attachTo: document.body },
    )
    const textarea = wrapper.get('textarea').element

    textarea.focus()
    textarea.setSelectionRange(2, 2)
    textarea.value = 'abxcd'
    textarea.setSelectionRange(3, 3)
    await wrapper.get('textarea').trigger('input')
    await nextTick()

    expect(textarea.value).toBe('abxcd')
    expect(textarea.selectionStart).toBe(3)
    expect(textarea.selectionEnd).toBe(3)
    wrapper.unmount()
  })

  describe('while an input method composes', () => {
    function mountChanging(change: (value: string) => string): {
      field: HTMLTextAreaElement
      text: Ref<string>
      type: (value: string) => Promise<void>
      send: (type: string) => void
      wrapper: VueWrapper
    } {
      const text = ref('')
      const wrapper = mount(
        () =>
          h('form', [
            h(GhostTextarea, {
              modelValue: text.value,
              'onUpdate:modelValue': (value: string) => {
                text.value = change(value)
              },
            }),
          ]),
        { attachTo: document.body },
      )
      const field = wrapper.get('textarea').element
      function send(type: string): void {
        field.dispatchEvent(new Event(type, { bubbles: true }))
      }
      return {
        field,
        text,
        async type(value) {
          field.value = value
          send('input')
          await nextTick()
        },
        send,
        wrapper,
      }
    }

    it('updates the model and leaves the field alone until the end', async () => {
      const { field, text, type, send, wrapper } = mountChanging((value) =>
        value.toUpperCase(),
      )

      send('compositionstart')
      await type('ka')
      expect(text.value).toBe('KA')
      expect(field.value).toBe('ka')

      text.value = 'OTHER'
      await nextTick()
      expect(field.value).toBe('ka')

      await type('kan')
      field.setSelectionRange(1, 1)
      send('compositionend')
      await nextTick()
      expect(field.value).toBe('KAN')
      expect(field.selectionStart).toBe(1)
      wrapper.unmount()
    })

    it.each([
      ['shortens', (value: string) => value.slice(0, 2), 'ka'],
      ['refuses', () => '', ''],
    ])(
      'ends with the text of a parent that %s it',
      async (_name, change, expected) => {
        const { field, type, send, wrapper } = mountChanging(change)

        send('compositionstart')
        await type('kan')
        expect(field.value).toBe('kan')
        send('compositionend')
        await nextTick()
        expect(field.value).toBe(expected)
        wrapper.unmount()
      },
    )

    it('keeps the final text when the last input event comes after the end', async () => {
      const { field, text, type, send, wrapper } = mountChanging((value) =>
        value.toUpperCase(),
      )

      send('compositionstart')
      await type('ka')
      field.value = 'kan'
      send('compositionend')
      await nextTick()
      expect(text.value).toBe('KAN')
      expect(field.value).toBe('KAN')
      wrapper.unmount()
    })

    it.each(['blur', 'reset'])(
      'goes back to ordinary updates after a %s without an end',
      async (end) => {
        const { field, text, type, send, wrapper } = mountChanging((value) =>
          value.toUpperCase(),
        )

        send('compositionstart')
        await type('ka')
        if (end === 'reset') {
          wrapper.get('form').element.reset()
          await waitForFormResetDeferral()
        } else {
          send('blur')
        }
        await nextTick()
        expect(field.value).toBe(end === 'reset' ? '' : 'KA')
        expect(field.value).toBe(text.value)

        await type('b')
        expect(field.value).toBe('B')
        wrapper.unmount()
      },
    )

    it('still calls the composition listeners of the app', () => {
      const onCompositionstart = vi.fn()
      const onCompositionend = vi.fn()
      const wrapper = mount(GhostTextarea, {
        attrs: { onCompositionstart, onCompositionend },
      })
      const field = wrapper.get('textarea').element

      field.dispatchEvent(new Event('compositionstart'))
      field.dispatchEvent(new Event('compositionend'))
      expect(onCompositionstart).toHaveBeenCalledOnce()
      expect(onCompositionend).toHaveBeenCalledOnce()
    })
  })

  it('forwards native attributes and listeners for Field wiring', async () => {
    const onFocus = vi.fn()
    const wrapper = mount(GhostTextarea, {
      attrs: {
        'aria-describedby': 'bio-hint',
        'aria-labelledby': 'bio-label',
        class: 'profile-bio',
        id: 'bio',
        maxlength: '80',
        name: 'bio',
        onFocus,
        placeholder: 'About you',
      },
    })
    const root = wrapper.get('textarea')
    await root.trigger('focus')

    expect(root.attributes('id')).toBe('bio')
    expect(root.attributes('name')).toBe('bio')
    expect(root.attributes('aria-describedby')).toBe('bio-hint')
    expect(root.attributes('aria-labelledby')).toBe('bio-label')
    expect(root.attributes('placeholder')).toBe('About you')
    expect(root.attributes('maxlength')).toBe('80')
    expect(root.classes()).toContain('ghost-textarea')
    expect(root.classes()).toContain('profile-bio')
    expect(onFocus).toHaveBeenCalledOnce()
  })

  it('applies native disabled, readonly, required, and invalid semantics', () => {
    const wrapper = mount(GhostTextarea, {
      props: {
        disabled: true,
        readonly: true,
        required: true,
        invalid: true,
      },
    })
    const root = wrapper.get('textarea')

    expect(root.attributes()).toHaveProperty('disabled')
    expect(root.attributes()).toHaveProperty('readonly')
    expect(root.attributes()).toHaveProperty('required')
    expect(root.attributes('aria-invalid')).toBe('true')
    expect(root.attributes('data-state')).toBe('disabled')
  })

  it('keeps invalid visible to CSS when the field is only readonly', () => {
    const wrapper = mount(GhostTextarea, {
      props: { readonly: true, invalid: true },
    })
    const root = wrapper.get('textarea')

    expect(root.attributes('data-state')).toBe('readonly')
    expect(root.attributes('aria-invalid')).toBe('true')
  })

  it('marks auto-resize without writing a measured height during SSR', async () => {
    const html = await renderToString(
      h(GhostTextarea, {
        autoResize: true,
        maxRows: 8,
        rows: 3,
        defaultValue: 'hello',
        invalid: true,
      }),
    )

    expect(html).toContain('class="ghost-textarea"')
    expect(html).toContain('rows="3"')
    expect(html).toContain('data-auto-resize')
    expect(html).toContain('aria-invalid="true"')
    expect(html).toContain('hello')
    expect(html).not.toContain('height:')
  })

  it('measures the new text when the app changes the model', async () => {
    const wrapper = mount(GhostTextarea, {
      attachTo: document.body,
      props: { autoResize: true, modelValue: 'A long text' },
    })
    const field = wrapper.get('textarea').element
    const measured: string[] = []
    Object.defineProperty(field, 'scrollHeight', {
      get() {
        measured.push(field.value)
        return 0
      },
    })

    await wrapper.setProps({ modelValue: '' })
    expect(measured).toEqual([''])
    wrapper.unmount()
  })

  it('submits its native value with the surrounding form', async () => {
    const submitted = vi.fn()
    const wrapper = mount(
      {
        setup() {
          return () =>
            h(
              'form',
              {
                onSubmit: (event: Event) => {
                  event.preventDefault()
                  submitted(
                    new FormData(event.target as HTMLFormElement).get('notes'),
                  )
                },
              },
              [
                h(GhostTextarea, {
                  defaultValue: 'ship it',
                  name: 'notes',
                }),
                h('button', { type: 'submit' }, 'Save'),
              ],
            )
        },
      },
      { attachTo: document.body },
    )

    await wrapper.get('form').trigger('submit')

    expect(submitted).toHaveBeenCalledWith('ship it')
    wrapper.unmount()
  })

  it('exposes the native element and focus controls', () => {
    const wrapper = mount(GhostTextarea, {
      attachTo: document.body,
      attrs: { 'aria-label': 'Notes' },
    })
    const exposed = wrapper.vm as unknown as GhostTextareaExposed

    exposed.focus()
    expect(exposed.element).toBe(wrapper.get('textarea').element)
    expect(document.activeElement).toBe(exposed.element)

    exposed.blur()
    expect(document.activeElement).not.toBe(exposed.element)
    wrapper.unmount()
  })

  it('renders deterministic native markup during SSR', async () => {
    const html = await renderToString(
      h(GhostTextarea, {
        disabled: true,
        required: true,
        rows: 4,
        defaultValue: 'ssr',
      }),
    )

    expect(html).toContain('class="ghost-textarea"')
    expect(html).toContain('rows="4"')
    expect(html).toContain('disabled')
    expect(html).toContain('required')
    expect(html).toContain('ssr')
    expect(html).not.toContain('aria-invalid')
  })

  it('does not rewrite defaultValue after the uncontrolled field is edited', async () => {
    const wrapper = mount(GhostTextarea, {
      props: { defaultValue: 'one' },
    })

    await wrapper.get('textarea').setValue('two')
    await wrapper.setProps({ defaultValue: 'three' })

    expect(wrapper.get('textarea').element.value).toBe('two')
  })

  it('restores the uncontrolled seed when the owner form resets', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostTextarea, { defaultValue: 'start', name: 'notes' }),
            ])
        },
      },
      { attachTo: document.body },
    )
    const textarea = wrapper.get('textarea')

    await textarea.setValue('typed')
    wrapper.get('form').element.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(textarea.element.value).toBe('start')
    wrapper.unmount()
  })

  it('keeps an edited uncontrolled value when form reset is canceled', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostTextarea, { defaultValue: 'seed', name: 'notes' }),
            ])
        },
      },
      { attachTo: document.body },
    )
    const form = wrapper.get('form').element as HTMLFormElement
    const textarea = wrapper.get('textarea')

    form.addEventListener('reset', (event) => {
      event.preventDefault()
    })

    await textarea.setValue('edited')
    const emitsBefore = wrapper
      .findComponent(GhostTextarea)
      .emitted('update:modelValue')?.length

    form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(textarea.element.value).toBe('edited')
    expect(
      wrapper.findComponent(GhostTextarea).emitted('update:modelValue')?.length,
    ).toBe(emitsBefore)
    wrapper.unmount()
  })

  it('reconciles the DOM when a controlled parent ignores reset updates', async () => {
    const wrapper = mount(
      {
        setup() {
          return () =>
            h('form', [
              h(GhostTextarea, {
                modelValue: 'seed',
                defaultValue: 'seed',
                name: 'notes',
              }),
            ])
        },
      },
      { attachTo: document.body },
    )
    const form = wrapper.get('form').element as HTMLFormElement
    const textarea = wrapper.get('textarea')

    expect(textarea.element.value).toBe('seed')

    form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(textarea.element.value).toBe('seed')
    wrapper.unmount()
  })
})
