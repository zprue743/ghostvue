import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, defineComponent, nextTick, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'

import type {
  GhostInputGroupExposed,
  GhostInputGroupTextExposed,
} from './ghost-input-group'
import GhostButton from './GhostButton.vue'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldDescription from './GhostFieldDescription.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostInput from './GhostInput.vue'
import GhostInputGroup from './GhostInputGroup.vue'
import GhostInputGroupText from './GhostInputGroupText.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.restoreAllMocks()
})

function defineTemplate(
  template: string,
  setup: () => Record<string, unknown> = () => ({}),
) {
  return defineComponent({
    components: {
      GhostButton,
      GhostField,
      GhostFieldControl,
      GhostFieldDescription,
      GhostFieldError,
      GhostFieldLabel,
      GhostInput,
      GhostInputGroup,
      GhostInputGroupText,
    },
    setup,
    template,
  })
}

function mountTemplate(
  template: string,
  setup?: () => Record<string, unknown>,
) {
  return mount(defineTemplate(template, setup), {
    attachTo: document.body,
  })
}

/** Text of every element the control's `aria-describedby` points at, in order. */
function descriptionOf(control: Element): (string | undefined)[] {
  const ids = control.getAttribute('aria-describedby')?.split(' ') ?? []
  return ids.map((id) => document.getElementById(id)?.textContent.trim())
}

/** Presses the element and reports whether focus was kept from moving away. */
function press(element: Element, init: MouseEventInit = {}): boolean {
  const event = new MouseEvent('mousedown', {
    bubbles: true,
    cancelable: true,
    ...init,
  })
  element.dispatchEvent(event)
  return event.defaultPrevented
}

const addressTemplate = `
  <GhostInputGroup :disabled v-slot="control">
    <GhostInputGroupText>https://</GhostInputGroupText>
    <GhostInput v-bind="control" default-value="example.com" />
    <GhostButton aria-label="Copy">Copy</GhostButton>
    <span tabindex="-1" class="focusable">Badge</span>
  </GhostInputGroup>`

describe('GhostInputGroup', () => {
  it('hands the field to the control and keeps its attributes off the group', () => {
    const wrapper = mountTemplate(`
      <GhostField id="site" invalid required>
        <GhostFieldLabel>Website</GhostFieldLabel>
        <GhostFieldControl v-slot="field">
          <GhostInputGroup v-bind="field" v-slot="control" class="mine" data-test="1">
            <GhostInput v-bind="control" />
          </GhostInputGroup>
        </GhostFieldControl>
      </GhostField>`)

    expect(wrapper.get('.ghost-input-group').attributes()).toEqual({
      class: 'ghost-input-group mine',
      'data-part': 'root',
      'data-state': 'invalid',
      'data-test': '1',
    })
    const input = wrapper.get('input')
    expect(input.attributes('id')).toBe(wrapper.get('label').attributes('for'))
    expect(input.attributes()).toMatchObject({
      'aria-invalid': 'true',
      required: '',
    })
  })

  it('describes the control by its texts, then the hint, then the error', async () => {
    const invalid = ref(false)
    const wrapper = mountTemplate(
      `<GhostField :invalid>
        <GhostFieldLabel>Timeout</GhostFieldLabel>
        <GhostFieldDescription>Between 1 and 120.</GhostFieldDescription>
        <GhostFieldControl v-slot="field">
          <GhostInputGroup v-bind="field" v-slot="control">
            <GhostInputGroupText>about</GhostInputGroupText>
            <GhostInput v-bind="control" />
            <GhostInputGroupText id="unit">seconds</GhostInputGroupText>
          </GhostInputGroup>
        </GhostFieldControl>
        <GhostFieldError v-if="invalid">Enter a number.</GhostFieldError>
      </GhostField>`,
      () => ({ invalid }),
    )
    await nextTick()
    const input = wrapper.get('input').element

    expect(descriptionOf(input)).toEqual([
      'about',
      'seconds',
      'Between 1 and 120.',
    ])
    expect(input.getAttribute('aria-describedby')).toContain('unit')

    invalid.value = true
    await flushPromises()
    expect(descriptionOf(input)).toEqual([
      'about',
      'seconds',
      'Between 1 and 120.',
      'Enter a number.',
    ])
  })

  it('follows texts that are added, moved, hidden or removed', async () => {
    const texts = ref(['a', 'b'])
    const decorative = ref(false)
    const wrapper = mountTemplate(
      `<GhostInputGroup v-slot="control">
        <GhostInputGroupText v-for="text in texts" :key="text" :decorative="decorative && text === 'b'">{{ text }}</GhostInputGroupText>
        <GhostInput v-bind="control" />
      </GhostInputGroup>`,
      () => ({ texts, decorative }),
    )
    const input = wrapper.get('input').element
    await nextTick()
    expect(descriptionOf(input)).toEqual(['a', 'b'])

    texts.value = ['c', 'b', 'a']
    await flushPromises()
    expect(descriptionOf(input)).toEqual(['c', 'b', 'a'])

    decorative.value = true
    await flushPromises()
    expect(descriptionOf(input)).toEqual(['c', 'a'])
    expect(
      wrapper
        .findAll('.ghost-input-group-text')
        .map((text) => text.attributes('aria-hidden')),
    ).toEqual([undefined, 'true', undefined])

    texts.value = []
    await flushPromises()
    expect(input.hasAttribute('aria-describedby')).toBe(false)
  })

  it('reports invalid before disabled in data-state', async () => {
    const wrapper = mount(GhostInputGroup, {
      props: { id: 'x', disabled: true },
      slots: { default: '<input id="x" />' },
    })
    expect(wrapper.attributes('data-state')).toBe('disabled')
    await wrapper.setProps({ invalid: true })
    expect(wrapper.attributes('data-state')).toBe('invalid')
  })

  it('keeps an attribute that is added after mount', async () => {
    const wrapper = mount(GhostInputGroup, {
      props: { id: 'x' },
      slots: { default: '<input id="x" />' },
    })
    await wrapper.setProps({ title: 'Address' })
    expect(wrapper.attributes('title')).toBe('Address')
  })

  it('accepts a control ID and an aria-invalid attribute without a field', () => {
    const wrapper = mountTemplate(`
      <GhostInputGroup id="host" aria-invalid="true" aria-describedby="note" v-slot="control">
        <GhostInput v-bind="control" />
      </GhostInputGroup>`)

    expect(wrapper.attributes('id')).toBeUndefined()
    expect(wrapper.attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.get('input').attributes()).toMatchObject({
      id: 'host',
      'aria-invalid': 'true',
      'aria-describedby': 'note',
    })
  })

  it('hands on the kind of error in aria-invalid until invalid is set', async () => {
    const invalid = ref(false)
    const wrapper = mountTemplate(
      `
      <GhostInputGroup :invalid="invalid" aria-invalid="spelling" v-slot="control">
        <GhostInput v-bind="control" />
      </GhostInputGroup>`,
      () => ({ invalid }),
    )
    const input = wrapper.get('input')

    expect(input.attributes('aria-invalid')).toBe('spelling')
    invalid.value = true
    await nextTick()
    expect(input.attributes('aria-invalid')).toBe('true')
  })

  it('focuses the control when a text or the empty frame is pressed', () => {
    const wrapper = mountTemplate(addressTemplate, () => ({ disabled: false }))
    const input = wrapper.get('input').element
    const blur = vi.fn()
    input.addEventListener('blur', blur)

    expect(press(wrapper.get('.ghost-input-group-text').element)).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(press(wrapper.element as Element)).toBe(true)
    expect(document.activeElement).toBe(input)
    expect(blur).not.toHaveBeenCalled()
  })

  it.each(['input', 'button', '.focusable'])(
    'leaves a press on %s alone',
    (selector) => {
      const wrapper = mountTemplate(addressTemplate, () => ({
        disabled: false,
      }))
      expect(press(wrapper.get(selector).element)).toBe(false)
      expect(document.activeElement).toBe(document.body)
    },
  )

  it('ignores other mouse buttons, handled presses and a disabled group', async () => {
    const disabled = ref(false)
    const wrapper = mountTemplate(addressTemplate, () => ({ disabled }))
    const text = wrapper.get('.ghost-input-group-text').element

    expect(press(text, { button: 2 })).toBe(false)
    text.addEventListener(
      'mousedown',
      (event) => {
        event.preventDefault()
      },
      {
        once: true,
      },
    )
    press(text)
    expect(document.activeElement).toBe(document.body)

    disabled.value = true
    await nextTick()
    expect(press(text)).toBe(false)
    expect(document.activeElement).toBe(document.body)
  })

  it('works inside a focusable ancestor and runs the caller listener first', () => {
    const order: string[] = []
    const wrapper = mountTemplate(
      `<div tabindex="-1">
        <GhostInputGroup v-slot="control" @mousedown="onPress">
          <GhostInput v-bind="control" @focus="onFocus" />
        </GhostInputGroup>
      </div>`,
      () => ({
        onPress: () => order.push('press'),
        onFocus: () => order.push('focus'),
      }),
    )

    press(wrapper.get('.ghost-input-group').element)
    expect(order).toEqual(['press', 'focus'])
  })

  it('exposes the elements and focuses the control', () => {
    const group = ref<GhostInputGroupExposed>()
    const text = ref<GhostInputGroupTextExposed>()
    const wrapper = mountTemplate(
      `<GhostInputGroup ref="group" v-slot="control">
        <GhostInputGroupText ref="text">kg</GhostInputGroupText>
        <GhostInput v-bind="control" />
      </GhostInputGroup>`,
      () => ({ group, text }),
    )

    expect(group.value?.element).toBe(wrapper.element)
    expect(text.value?.element).toBe(
      wrapper.get('.ghost-input-group-text').element,
    )
    group.value?.focus()
    expect(document.activeElement).toBe(wrapper.get('input').element)
  })

  it('submits only the value of the control', () => {
    const wrapper = mountTemplate(`
      <form>
        <GhostInputGroup v-slot="control">
          <GhostInputGroupText>https://</GhostInputGroupText>
          <GhostInput v-bind="control" name="host" default-value="example.com" />
          <GhostButton>Copy</GhostButton>
        </GhostInputGroup>
      </form>`)

    expect([...new FormData(wrapper.element as HTMLFormElement)]).toEqual([
      ['host', 'example.com'],
    ])
  })

  it('warns once when no element has the control ID', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    mountTemplate(`
      <GhostInputGroup id="host"><GhostInput /></GhostInputGroup>`)
    await flushPromises()

    const messages = warn.mock.calls.flat().map(String)
    expect(messages.filter((text) => text.includes('GHOST170'))).toHaveLength(1)
    expect(messages.join()).toContain('"host"')
  })

  it('requires a group around a text', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() => mount(GhostInputGroupText)).toThrow(
      'GhostInputGroupText must be used inside GhostInputGroup',
    )
  })

  it('hydrates without a mismatch and then links leading and trailing texts', async () => {
    const App = defineTemplate(`
        <GhostField>
          <GhostFieldLabel>Price</GhostFieldLabel>
          <GhostFieldDescription>Before tax.</GhostFieldDescription>
          <GhostFieldControl v-slot="field">
            <GhostInputGroup v-bind="field" v-slot="control">
              <GhostInputGroupText>$</GhostInputGroupText>
              <GhostInput v-bind="control" />
              <GhostInputGroupText>per seat</GhostInputGroupText>
            </GhostInputGroup>
          </GhostFieldControl>
        </GhostField>`)
    const host = document.createElement('div')
    host.innerHTML = await renderToString(createSSRApp(App))
    document.body.append(host)
    const input = host.querySelector('input')
    if (!input) throw new Error('The server markup has no input')
    expect(descriptionOf(input)).toEqual(['Before tax.'])

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const app = createSSRApp(App)
    app.mount(host)
    await flushPromises()

    expect(descriptionOf(input)).toEqual(['$', 'per seat', 'Before tax.'])
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    app.unmount()
    host.remove()
  })
})
