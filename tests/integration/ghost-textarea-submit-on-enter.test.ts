import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type Component } from 'vue'

import { GhostTextarea as GhostThemedTextarea } from '../../packages/themes/src/ghost-textarea'
import type { StandardSchemaV1 } from '../../packages/vue/src/ghost-form'
import GhostForm from '../../packages/vue/src/GhostForm.vue'
import GhostTextarea from '../../packages/vue/src/GhostTextarea.vue'

interface KeyInit extends KeyboardEventInit {
  /** Legacy WebKit IME signal (229), set on the event after construction. */
  legacyKeyCode?: number
}

function press(target: Element, init: KeyInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  if (init.legacyKeyCode !== undefined) {
    Object.defineProperty(event, 'keyCode', { value: init.legacyKeyCode })
  }
  target.dispatchEvent(event)
  return event
}

function mountInForm(
  props: Record<string, unknown> = {},
  attrs: Record<string, unknown> = {},
  component: Component = GhostTextarea,
) {
  const onSubmit = vi.fn((event: Event) => {
    event.preventDefault()
  })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('form', { onSubmit }, [
          h(component, {
            submitOnEnter: true,
            'aria-label': 'Message',
            ...props,
            ...attrs,
          }),
        ]),
    }),
    { attachTo: document.body },
  )
  const textarea = wrapper.get('textarea').element
  return { wrapper, textarea, onSubmit }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('GhostTextarea submitOnEnter', () => {
  it('adds no key listener without submitOnEnter and keeps native Enter', () => {
    const { textarea, onSubmit } = mountInForm({ submitOnEnter: false })
    const enter = press(textarea, { key: 'Enter' })
    expect(enter.defaultPrevented).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE1 submits the form owner once on plain Enter without a newline and keeps focus', () => {
    const { textarea, onSubmit } = mountInForm()
    const requestSubmit = vi.spyOn(HTMLFormElement.prototype, 'requestSubmit')
    textarea.focus()
    const enter = press(textarea, { key: 'Enter' })
    expect(enter.defaultPrevented).toBe(true)
    expect(requestSubmit).toHaveBeenCalledTimes(1)
    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(textarea)
  })

  it('SE1 submits an empty value; sending is the form decision', () => {
    const { textarea, onSubmit } = mountInForm({ modelValue: '   ' })
    press(textarea, { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['Control', { ctrlKey: true }],
    ['Meta', { metaKey: true }],
  ])('SE2 %s+Enter keeps the native default', (_name, modifiers) => {
    const { textarea, onSubmit } = mountInForm()
    const event = press(textarea, { key: 'Enter', ...modifiers })
    expect(event.defaultPrevented).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE2 a held Shift+Enter keeps inserting newlines', () => {
    const { textarea, onSubmit } = mountInForm()
    const event = press(textarea, {
      key: 'Enter',
      shiftKey: true,
      repeat: true,
    })
    expect(event.defaultPrevented).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE3 never submits during IME composition', () => {
    const { textarea, onSubmit } = mountInForm()
    const composing = press(textarea, { key: 'Enter', isComposing: true })
    const webkit = press(textarea, { key: 'Enter', legacyKeyCode: 229 })
    expect(composing.defaultPrevented).toBe(false)
    expect(webkit.defaultPrevented).toBe(false)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE4 a repeated Enter neither submits nor inserts', () => {
    const { textarea, onSubmit } = mountInForm()
    const event = press(textarea, { key: 'Enter', repeat: true })
    expect(event.defaultPrevented).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE6 read-only does not submit or insert', () => {
    const { textarea, onSubmit } = mountInForm({ readonly: true })
    const event = press(textarea, { key: 'Enter' })
    expect(event.defaultPrevented).toBe(true)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('SE7 keeps the newline without a form owner and warns once', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mount(GhostTextarea, {
      props: { submitOnEnter: true },
      attrs: { 'aria-label': 'Note' },
      attachTo: document.body,
    })
    const textarea = wrapper.get('textarea').element
    expect(press(textarea, { key: 'Enter' }).defaultPrevented).toBe(false)
    expect(press(textarea, { key: 'Enter' }).defaultPrevented).toBe(false)
    expect(warn).toHaveBeenCalledTimes(1)
    expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST029')
  })

  it('runs constraint validation and does not submit invalid required content', () => {
    const { textarea, onSubmit } = mountInForm({ required: true })
    press(textarea, { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('delivers GhostForm its submit emit', async () => {
    const onFormSubmit = vi.fn()
    const schema: StandardSchemaV1<{ message: string }> = {
      '~standard': {
        version: 1,
        vendor: 'test',
        validate: (raw) => ({ value: raw as { message: string } }),
      },
    }
    const values = { message: 'Hello' }
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostForm,
            { schema, values, onSubmit: onFormSubmit },
            {
              default: () =>
                h(GhostTextarea, {
                  submitOnEnter: true,
                  'aria-label': 'Message',
                  name: 'message',
                }),
            },
          ),
      }),
      { attachTo: document.body },
    )
    press(wrapper.get('textarea').element, { key: 'Enter' })
    await flushPromises()
    expect(onFormSubmit).toHaveBeenCalledTimes(1)
  })

  for (const [name, component] of [
    ['headless', GhostTextarea],
    ['themed', GhostThemedTextarea],
  ] as const) {
    it(`SE5 runs a consumer keydown first and lets it cancel (${name})`, () => {
      const order: string[] = []
      const requestSubmit = vi
        .spyOn(HTMLFormElement.prototype, 'requestSubmit')
        .mockImplementation(() => {
          order.push('submit')
        })
      let popupOpen = true
      const { textarea } = mountInForm(
        {},
        {
          onKeydown: (event: KeyboardEvent) => {
            order.push('consumer')
            if (popupOpen && event.key === 'Enter') event.preventDefault()
          },
        },
        component,
      )
      press(textarea, { key: 'Enter' })
      expect(order).toEqual(['consumer'])
      expect(requestSubmit).not.toHaveBeenCalled()

      popupOpen = false
      press(textarea, { key: 'Enter' })
      expect(order).toEqual(['consumer', 'consumer', 'submit'])
    })

    it(`keeps consumer input listeners and classes merged (${name})`, async () => {
      const onInput = vi.fn()
      const { textarea } = mountInForm(
        {},
        { onInput, class: 'composer' },
        component,
      )
      textarea.value = 'Hi'
      textarea.dispatchEvent(new Event('input'))
      await flushPromises()
      expect(onInput).toHaveBeenCalledTimes(1)
      expect(textarea.classList.contains('composer')).toBe(true)
      expect(textarea.classList.contains('ghost-textarea')).toBe(true)
    })

    it(`a held Shift+Enter inserts newlines without submitting (${name})`, () => {
      const { textarea, onSubmit } = mountInForm({}, {}, component)
      for (let index = 0; index < 3; index += 1) {
        const event = press(textarea, {
          key: 'Enter',
          shiftKey: true,
          repeat: index > 0,
        })
        expect(event.defaultPrevented).toBe(false)
      }
      expect(onSubmit).not.toHaveBeenCalled()
    })
  }
})
