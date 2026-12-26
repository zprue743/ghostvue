import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostPasswordInputExposed } from './ghost-password-input'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostPasswordInput from './GhostPasswordInput.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
})

function mountPassword(props: Record<string, unknown> = {}) {
  const wrapper = mount(GhostPasswordInput, { props, attachTo: document.body })
  return {
    wrapper,
    input: wrapper.get('input'),
    button: wrapper.get('button'),
  }
}

/** Mounts the field in a form and returns the type seen by a submit listener. */
function mountInForm(props: Record<string, unknown> = {}) {
  const typesAtSubmit: string[] = []
  const wrapper = mount(
    () =>
      h(
        'form',
        {
          onSubmit: (event: Event) => {
            event.preventDefault()
            event.stopPropagation()
            const form = event.currentTarget as HTMLFormElement
            typesAtSubmit.push(form.querySelector('input')?.type ?? 'none')
          },
        },
        [h(GhostPasswordInput, { name: 'password', ...props })],
      ),
    { attachTo: document.body },
  )
  const form = wrapper.element as HTMLFormElement
  return {
    wrapper,
    form,
    typesAtSubmit,
    input: wrapper.get('input'),
    button: wrapper.get('button'),
    submit: () =>
      form.dispatchEvent(
        new Event('submit', { bubbles: true, cancelable: true }),
      ),
  }
}

describe('GhostPasswordInput', () => {
  it('renders a hidden password with a named, unpressed button', () => {
    const { wrapper, input, button } = mountPassword({
      id: 'secret',
      class: 'mine',
      style: 'color: red',
      name: 'password',
      autocomplete: 'current-password',
      type: 'text',
    })

    expect(wrapper.attributes()).toEqual({
      class: 'ghost-password-input mine',
      'data-part': 'root',
      style: 'color: red;',
    })
    expect(input.attributes()).toEqual({
      id: 'secret',
      type: 'password',
      name: 'password',
      autocomplete: 'current-password',
      spellcheck: 'false',
      autocapitalize: 'none',
      autocorrect: 'off',
      'data-part': 'input',
      // The reset seed, never the current password.
      value: '',
    })
    expect(button.attributes()).toEqual({
      type: 'button',
      'aria-label': 'Show password',
      'aria-pressed': 'false',
      'aria-controls': 'secret',
      'data-part': 'toggle',
    })
    expect(button.text()).toBe('Show')
  })

  it('never writes a controlled password into an attribute', async () => {
    const { wrapper, button } = mountPassword({ modelValue: 'horse' })
    await button.trigger('click')
    expect(wrapper.get('input').element.value).toBe('horse')
    expect(wrapper.html()).not.toContain('horse')
    await wrapper.setProps({ modelValue: 'battery' })
    expect(wrapper.get('input').element.value).toBe('battery')
    expect(wrapper.html()).not.toContain('battery')
  })

  it('keeps the reset seed as the attribute of an edited field', async () => {
    const { input } = mountPassword({ defaultValue: 'seed' })
    await input.setValue('changed')
    expect(input.element.value).toBe('changed')
    expect(input.attributes('value')).toBe('seed')
  })

  it('sets no autocomplete and generates an ID when there is none', () => {
    const { input, button } = mountPassword()

    expect(input.attributes('autocomplete')).toBeUndefined()
    expect(input.attributes('id')).toBeTruthy()
    expect(button.attributes('aria-controls')).toBe(input.attributes('id'))
  })

  it('shows and hides the text without replacing the input or renaming the button', async () => {
    const { wrapper, input, button } = mountPassword({ defaultValue: 'horse' })
    const element = input.element

    await button.trigger('click')
    expect(element.type).toBe('text')
    expect(button.attributes()).toMatchObject({
      'aria-label': 'Show password',
      'aria-pressed': 'true',
    })
    expect(wrapper.attributes('data-revealed')).toBe('')
    expect(input.attributes()).toMatchObject({
      spellcheck: 'false',
      autocapitalize: 'none',
      autocorrect: 'off',
    })

    await button.trigger('click')
    expect(element.type).toBe('password')
    expect(wrapper.get('input').element).toBe(element)
    expect(element.value).toBe('horse')
    expect(wrapper.emitted('update:revealed')).toEqual([[true], [false]])
  })

  it('keeps the selection when the type changes, whoever changes it', async () => {
    const { wrapper, input, button } = mountPassword({ defaultValue: 'horse' })
    const element = input.element
    const select = vi.spyOn(element, 'setSelectionRange')
    // An engine that moves the caret when the type changes.
    let type = 'password'
    Object.defineProperty(element, 'type', {
      get: () => type,
      set: (next: string) => {
        type = next
        HTMLInputElement.prototype.setSelectionRange.call(element, 0, 0)
      },
    })
    element.setSelectionRange(1, 3, 'backward')

    await button.trigger('click')
    await flushPromises()
    expect(select).toHaveBeenLastCalledWith(1, 3, 'backward')

    select.mockClear()
    await wrapper.setProps({ revealed: false })
    await flushPromises()
    expect(select).toHaveBeenLastCalledWith(1, 3, 'backward')
  })

  it('lets a parent control the visibility', async () => {
    const { wrapper, input, button } = mountPassword({ revealed: false })

    await button.trigger('click')
    expect(input.element.type).toBe('password')
    expect(wrapper.emitted('update:revealed')).toEqual([[true]])

    await wrapper.setProps({ revealed: true })
    expect(input.element.type).toBe('text')
  })

  it('updates the model on input and accepts replaced help attributes', async () => {
    const { wrapper, input } = mountPassword({
      modelValue: 'a',
      autocapitalize: 'words',
    })

    await input.setValue('ab')
    expect(wrapper.emitted('update:modelValue')).toEqual([['ab']])
    await nextTick()
    expect(input.element.value).toBe('a')
    expect(input.attributes('autocapitalize')).toBe('words')
  })

  it.each([
    [{ invalid: true, disabled: true, readonly: true }, 'invalid'],
    [{ disabled: true, readonly: true }, 'disabled'],
    [{ readonly: true }, 'readonly'],
    [{}, undefined],
  ])('reports %o as data-state %s', (props, state) => {
    expect(mountPassword(props).wrapper.attributes('data-state')).toBe(state)
  })

  it('disables both parts, and only the input when read-only', async () => {
    const disabled = mountPassword({ disabled: true })
    expect(disabled.input.element.disabled).toBe(true)
    expect(disabled.button.element.disabled).toBe(true)

    const readonly = mountPassword({ readonly: true })
    expect(readonly.input.element.readOnly).toBe(true)
    await readonly.button.trigger('click')
    expect(readonly.input.element.type).toBe('text')
  })

  it('puts the field wiring on the input only', () => {
    const wrapper = mount(
      defineComponent({
        components: {
          GhostField,
          GhostFieldControl,
          GhostFieldDescription,
          GhostFieldLabel,
          GhostPasswordInput,
        },
        template: `
          <GhostField invalid required>
            <GhostFieldLabel>Password</GhostFieldLabel>
            <GhostFieldDescription>Use 12 characters.</GhostFieldDescription>
            <GhostFieldControl v-slot="field">
              <GhostPasswordInput v-bind="field" />
            </GhostFieldControl>
          </GhostField>`,
      }),
    )
    const input = wrapper.get('input')

    expect(input.attributes('id')).toBe(wrapper.get('label').attributes('for'))
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-describedby')).toBeTruthy()
    for (const part of ['[data-part="toggle"]', '.ghost-password-input']) {
      const names = Object.keys(wrapper.get(part).attributes())
      expect(names).not.toContain('aria-describedby')
      expect(names).not.toContain('aria-invalid')
    }
  })

  it('keeps focus in the input when the button is pressed with a pointer', () => {
    const { input, button } = mountPassword()
    const press = () => {
      const event = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
      })
      button.element.dispatchEvent(event)
      return event.defaultPrevented
    }

    expect(press()).toBe(false)
    input.element.focus()
    expect(press()).toBe(true)
  })

  it('takes replaced text and a toggle slot', async () => {
    const { button, wrapper } = mountPassword({
      messages: { toggle: 'Reveal the key', toggleText: 'Reveal' },
    })
    expect(button.attributes('aria-label')).toBe('Reveal the key')
    expect(button.text()).toBe('Reveal')
    await wrapper.setProps({ messages: { toggle: 'Show key' } })
    expect(button.attributes('aria-label')).toBe('Show key')
    expect(button.text()).toBe('Show')

    const slotted = mount(GhostPasswordInput, {
      slots: {
        toggle: ({ revealed }: { revealed: boolean }) => (revealed ? 'x' : 'o'),
      },
    })
    expect(slotted.get('button').text()).toBe('o')
    await slotted.get('button').trigger('click')
    expect(slotted.get('button').text()).toBe('x')
  })

  it('hides the text before the listeners of the form run', async () => {
    const onReveal = vi.fn()
    const { typesAtSubmit, input, submit } = mountInForm({
      defaultRevealed: true,
      'onUpdate:revealed': onReveal,
    })
    expect(input.element.type).toBe('text')

    submit()
    expect(typesAtSubmit).toEqual(['password'])
    expect(onReveal.mock.calls).toEqual([[false]])
    await waitForFormResetDeferral()
    expect(input.element.type).toBe('password')

    submit()
    expect(onReveal).toHaveBeenCalledTimes(1)
  })

  it('shows the text again after a submit when a parent keeps it visible', async () => {
    const onReveal = vi.fn()
    const { typesAtSubmit, input, submit } = mountInForm({
      revealed: true,
      'onUpdate:revealed': onReveal,
    })

    submit()
    expect(typesAtSubmit).toEqual(['password'])
    expect(onReveal.mock.calls).toEqual([[false]])
    expect(input.element.type).toBe('password')
    await waitForFormResetDeferral()
    expect(input.element.type).toBe('text')
  })

  it('ignores the submit of another form', () => {
    const { input } = mountInForm({ defaultRevealed: true })
    const other = document.createElement('form')
    document.body.append(other)
    other.dispatchEvent(new Event('submit', { bubbles: true }))
    expect(input.element.type).toBe('text')
    other.remove()
  })

  it('resets the value and hides the text, whatever its first state was', async () => {
    const { form, input } = mountInForm({
      defaultValue: 'seed',
      defaultRevealed: true,
    })
    await input.setValue('changed')

    form.reset()
    await waitForFormResetDeferral()
    await nextTick()
    expect(input.element.value).toBe('seed')
    expect(input.element.type).toBe('password')
  })

  it('exposes the input and its focus', () => {
    const exposed = ref<GhostPasswordInputExposed>()
    const wrapper = mount(() => h(GhostPasswordInput, { ref: exposed }), {
      attachTo: document.body,
    })
    const input = wrapper.get('input').element

    expect(exposed.value?.element).toBe(input)
    exposed.value?.focus()
    expect(document.activeElement).toBe(input)
    exposed.value?.blur()
    expect(document.activeElement).toBe(document.body)
  })

  it('stops listening for submits when it unmounts', () => {
    const remove = vi.spyOn(document, 'removeEventListener')
    const { wrapper } = mountInForm()
    wrapper.unmount()
    expect(remove).toHaveBeenCalledWith('submit', expect.any(Function), true)
  })

  it('hydrates hidden server markup without a mismatch', async () => {
    const App = () => h(GhostPasswordInput, { name: 'password' })
    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp(App))
    expect(host.querySelector('input')?.getAttribute('type')).toBe('password')

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const app = createSSRApp(App)
    app.mount(host)
    await nextTick()
    host.querySelector('button')?.click()
    await nextTick()
    expect(host.querySelector('input')?.type).toBe('text')
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
  })
})

describe('GhostPasswordInput with an input method', () => {
  it('leaves the field alone while text is composed', async () => {
    const value = ref('')
    const wrapper = mount(
      () =>
        h(GhostPasswordInput, {
          modelValue: value.value,
          'onUpdate:modelValue': (next: string) => {
            value.value = next.toUpperCase()
          },
        }),
      { attachTo: document.body },
    )
    const input = wrapper.get('input')

    await input.trigger('compositionstart')
    await input.setValue('ka')
    await flushPromises()
    expect(value.value).toBe('KA')
    expect(input.element.value).toBe('ka')

    await input.trigger('compositionend')
    await flushPromises()
    expect(input.element.value).toBe('KA')
  })
})
