import type * as FloatingDom from '@floating-ui/dom'
import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldLabel from './GhostFieldLabel.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { waitForFormResetDeferral } from './form-reset'
import { useGhostSelect } from './use-ghost-select'
import { visuallyHiddenStyle } from './use-ghost-visually-hidden'

let computePositionOverride:
  | ((
      ...args: Parameters<typeof FloatingDom.computePosition>
    ) => ReturnType<typeof FloatingDom.computePosition>)
  | null = null

vi.mock('@floating-ui/dom', async () => {
  const actual = await vi.importActual<typeof FloatingDom>('@floating-ui/dom')
  return {
    ...actual,
    computePosition: (
      reference: Parameters<typeof actual.computePosition>[0],
      floating: Parameters<typeof actual.computePosition>[1],
      config?: Parameters<typeof actual.computePosition>[2],
    ) => {
      if (computePositionOverride) {
        return computePositionOverride(reference, floating, config)
      }
      return actual.computePosition(reference, floating, config)
    },
  }
})

const attached: ReturnType<typeof mount>[] = []

function mountAttached(component: Parameters<typeof mount>[0]) {
  const wrapper = mount(component, { attachTo: document.body })
  attached.push(wrapper)
  return wrapper
}

function selectFixture(extra?: Record<string, unknown>) {
  return defineComponent({
    setup() {
      const value = ref<string | undefined>('b')
      return () =>
        h(
          GhostSelect<false>,
          {
            modelValue: value.value,
            'onUpdate:modelValue': (next: string | undefined) => {
              value.value = next
            },
            name: 'fruit',
            ...extra,
          },
          {
            default: () => [
              h(GhostSelectTrigger, { 'data-testid': 'select-trigger' }, () =>
                h(GhostSelectValue),
              ),
              h(GhostSelectContent, { portal: false }, () => [
                h(
                  GhostSelectOption,
                  { value: 'a', textValue: 'Apple' },
                  () => 'Apple',
                ),
                h(
                  GhostSelectOption,
                  { value: 'b', textValue: 'Banana' },
                  () => 'Banana',
                ),
                h(
                  GhostSelectOption,
                  { value: 'c', disabled: true, textValue: 'Cherry' },
                  () => 'Cherry',
                ),
              ]),
            ],
          },
        )
    },
  })
}

afterEach(() => {
  for (const wrapper of attached) {
    wrapper.unmount()
  }
  attached.length = 0
  computePositionOverride = null
})

describe('GhostSelect', () => {
  it('exposes combobox/listbox semantics and selects on click', async () => {
    const wrapper = mountAttached(selectFixture())
    const trigger = wrapper.get('[data-part="trigger"]')
    expect(trigger.attributes('role')).toBe('combobox')
    expect(trigger.attributes('aria-haspopup')).toBe('listbox')
    expect(trigger.attributes('aria-expanded')).toBe('false')

    await trigger.trigger('click')
    await flushPromises()

    expect(trigger.attributes('aria-expanded')).toBe('true')
    const listbox = document.querySelector('[data-part="listbox"]')
    expect(listbox).not.toBeNull()
    expect(listbox?.getAttribute('role')).toBe('listbox')

    const apple = wrapper.get('[data-value="a"]')
    await apple.trigger('click')
    await flushPromises()

    expect(trigger.attributes('aria-expanded')).toBe('false')
    const closedContent = document.querySelector(
      '[data-part="content"][data-state="closed"]',
    )
    expect(closedContent).not.toBeNull()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Apple')
    const formInput = wrapper.get('input.ghost-visually-hidden')
    expect(formInput.attributes('name')).toBe('fruit')
    expect((formInput.element as HTMLInputElement).value).toBe('a')
  })

  it('points aria-controls at the listbox, not the presentational content wrapper', async () => {
    const wrapper = mountAttached(selectFixture())
    await flushPromises()
    const trigger = wrapper.get('[data-part="trigger"]')
    const controls = trigger.attributes('aria-controls') ?? ''
    const popup = document.getElementById(controls)
    expect(popup?.getAttribute('role')).toBe('listbox')
    expect(popup?.getAttribute('aria-labelledby')).toBe(
      trigger.attributes('id'),
    )
    expect(popup?.parentElement?.getAttribute('data-part')).toBe('content')
  })

  it('keeps uncontrolled value and label after selecting and closing', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              { defaultValue: 'b', name: 'fruit' },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(
                      GhostSelectOption,
                      { value: 'a', textValue: 'Apple' },
                      () => 'Apple',
                    ),
                    h(
                      GhostSelectOption,
                      { value: 'b', textValue: 'Banana' },
                      () => 'Banana',
                    ),
                  ]),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Banana')
    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()
    await wrapper.get('[data-value="a"]').trigger('click')
    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Apple')
    expect(
      (wrapper.get('input.ghost-visually-hidden').element as HTMLInputElement)
        .value,
    ).toBe('a')
    expect(
      document.querySelector('[data-part="content"]')?.hasAttribute('hidden'),
    ).toBe(true)
  })

  it('shows defaultValue label while closed before opening', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              { defaultValue: 'b' },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(
                      GhostSelectOption,
                      { value: 'b', textValue: 'Banana' },
                      () => 'Banana',
                    ),
                  ]),
                ],
              },
            )
        },
      }),
    )
    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Banana')
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-expanded'),
    ).toBe('false')
  })

  it('keeps controlled value through open and close cycles', async () => {
    const value = ref('b')
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect<false>,
              {
                modelValue: value.value,
                'onUpdate:modelValue': (next: string | undefined) => {
                  value.value = next ?? ''
                },
              },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(
                      GhostSelectOption,
                      { value: 'a', textValue: 'Apple' },
                      () => 'Apple',
                    ),
                    h(
                      GhostSelectOption,
                      { value: 'b', textValue: 'Banana' },
                      () => 'Banana',
                    ),
                  ]),
                ],
              },
            )
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()
    await trigger.trigger('click')
    await flushPromises()
    expect(value.value).toBe('b')
    expect(wrapper.get('[data-part="value"]').text()).toBe('Banana')
  })

  it('uses native constraint validation when required and empty', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', null, [
              h(
                GhostSelect,
                { name: 'fruit', required: true },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(
                        GhostSelectOption,
                        { value: 'a', textValue: 'Apple' },
                        () => 'Apple',
                      ),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    await flushPromises()
    await nextTick()
    const input = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(input.required).toBe(true)
    expect(input.value).toBe('')
    expect(input.checkValidity()).toBe(false)
    expect(input.validationMessage).toBe('Select a value.')
    const form = wrapper.get('form').element as HTMLFormElement
    expect(form.checkValidity()).toBe(false)
  })

  it('moves focus to the trigger and marks invalid on failed submit', async () => {
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault()
    })
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', { onSubmit }, [
              h(
                GhostSelect,
                { name: 'fruit', required: true },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(
                        GhostSelectOption,
                        { value: 'a', textValue: 'Apple' },
                        () => 'Apple',
                      ),
                    ]),
                  ],
                },
              ),
              h('button', { type: 'submit' }, 'Send'),
            ])
        },
      }),
    )

    await flushPromises()
    await nextTick()
    const trigger = wrapper.get('[data-part="trigger"]').element as HTMLElement
    const form = wrapper.get('form').element as HTMLFormElement
    form.requestSubmit()
    await flushPromises()
    await nextTick()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(trigger)
    expect(
      wrapper.get('[data-part="trigger"]').attributes('aria-invalid'),
    ).toBe('true')
  })

  it('keeps GhostFieldControl invalid and required state when slot props spread onto the trigger', async () => {
    const invalid = ref(true)
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(GhostField, { invalid: invalid.value, required: true }, () => [
              h(GhostFieldLabel, null, () => 'Currency'),
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) =>
                  h(GhostSelect, null, () => [
                    h(GhostSelectTrigger, field, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(GhostSelectOption, { value: 'usd' }, () => 'USD'),
                    ]),
                  ]),
              }),
            ])
        },
      }),
    )
    await flushPromises()
    const trigger = wrapper.get('[data-part="trigger"]')
    // The field owns the state; the root has neither `invalid` nor `required`.
    expect(trigger.attributes('aria-invalid')).toBe('true')
    expect(trigger.attributes('aria-required')).toBe('true')
    // `invalid` and `required` are field state, not attributes of a button.
    expect(trigger.attributes('invalid')).toBeUndefined()
    expect(trigger.attributes('required')).toBeUndefined()

    invalid.value = false
    await nextTick()
    expect(trigger.attributes('aria-invalid')).toBeUndefined()
  })

  it('restores defaultValue on native form reset', async () => {
    const emitted: unknown[] = []
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          const fruit = ref('b')
          return () =>
            h('form', null, [
              h(
                // A string `defaultValue` narrows the payload to `string`.
                GhostSelect<false, string>,
                {
                  modelValue: fruit.value,
                  defaultValue: 'b',
                  name: 'fruit',
                  'onUpdate:modelValue': (next: string) => {
                    emitted.push(next)
                    fruit.value = next
                  },
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(
                        GhostSelectOption,
                        { value: 'a', textValue: 'Apple' },
                        () => 'Apple',
                      ),
                      h(
                        GhostSelectOption,
                        { value: 'b', textValue: 'Banana' },
                        () => 'Banana',
                      ),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()
    await wrapper.get('[data-value="a"]').trigger('click')
    await flushPromises()
    await nextTick()
    expect(
      (wrapper.get('input.ghost-visually-hidden').element as HTMLInputElement)
        .value,
    ).toBe('a')
    expect(wrapper.get('[data-part="value"]').text()).toBe('Apple')

    const form = wrapper.get('form')
    await form.trigger('reset')
    await waitForFormResetDeferral()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Banana')
    // The narrowed `string` payload relies on this: a controlled select with a
    // string `defaultValue` resets to that string and never emits `undefined`.
    expect(emitted).toEqual(['a', 'b'])
  })

  describe('native reset without a defaultValue', () => {
    function mountRegionForm(options: {
      initial?: string
      bound: boolean
      accept?: (next: string | undefined) => boolean
    }) {
      const region = ref(options.initial)
      const emitted: (string | undefined)[] = []
      const wrapper = mountAttached(
        defineComponent({
          setup() {
            return () =>
              h('form', null, [
                h(
                  GhostSelect<false>,
                  {
                    ...(options.bound ? { modelValue: region.value } : {}),
                    name: 'region',
                    required: true,
                    placeholder: 'Choose a region',
                    'onUpdate:modelValue': (next: string | undefined) => {
                      emitted.push(next)
                      if (options.accept?.(next) ?? true) region.value = next
                    },
                  },
                  () => [
                    h(GhostSelectTrigger, { 'aria-label': 'Region' }, () =>
                      h(GhostSelectValue),
                    ),
                    h(GhostSelectContent, { portal: false }, () =>
                      ['us-east', 'eu-west'].map((value) =>
                        h(GhostSelectOption, { value }, () => value),
                      ),
                    ),
                  ],
                ),
              ])
          },
        }),
      )
      const form = wrapper.get('form').element
      return {
        region,
        emitted,
        read: () => ({
          text: wrapper.get('[data-part="value"]').text(),
          submitted: new FormData(form).get('region'),
          valid: form.checkValidity(),
        }),
        async choose(value: string) {
          await wrapper.get('[data-part="trigger"]').trigger('click')
          await flushPromises()
          await wrapper.get(`[data-value="${value}"]`).trigger('click')
          await flushPromises()
        },
        async reset() {
          form.reset()
          await waitForFormResetDeferral()
          await nextTick()
        },
      }
    }

    const cleared = { text: 'Choose a region', submitted: '', valid: false }

    it('clears a controlled select once the parent accepts, and can select again', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const fixture = mountRegionForm({ initial: 'us-east', bound: true })
      expect(fixture.read()).toEqual({
        text: 'us-east',
        submitted: 'us-east',
        valid: true,
      })

      await fixture.reset()
      expect(fixture.region.value).toBeUndefined()
      expect(fixture.read()).toEqual(cleared)

      await fixture.choose('us-east')
      expect(fixture.region.value).toBe('us-east')
      expect(fixture.read()).toEqual({
        text: 'us-east',
        submitted: 'us-east',
        valid: true,
      })
      expect(fixture.emitted).toEqual([undefined, 'us-east'])
      expect(warn).not.toHaveBeenCalled()
      warn.mockRestore()
    })

    it('clears a v-model that started empty and was then filled by the user', async () => {
      // Starting from an empty ref reports GHOST001; only the reset matters here.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const fixture = mountRegionForm({ bound: true })
      await fixture.choose('eu-west')
      expect(fixture.region.value).toBe('eu-west')

      await fixture.reset()
      expect(fixture.region.value).toBeUndefined()
      expect(fixture.read()).toEqual(cleared)
      warn.mockRestore()
    })

    it('stays on the parent value when a controlled parent declines the reset', async () => {
      const fixture = mountRegionForm({
        initial: 'us-east',
        bound: true,
        accept: (next) => next !== undefined,
      })

      await fixture.reset()
      expect(fixture.emitted).toEqual([undefined])
      expect(fixture.region.value).toBe('us-east')
      expect(fixture.read()).toEqual({
        text: 'us-east',
        submitted: 'us-east',
        valid: true,
      })
    })

    it('clears an uncontrolled select', async () => {
      const fixture = mountRegionForm({ bound: false })
      await fixture.choose('eu-west')
      expect(fixture.read().submitted).toBe('eu-west')

      await fixture.reset()
      expect(fixture.read()).toEqual(cleared)
    })
  })

  it('typeahead focuses the next matching option', async () => {
    const wrapper = mountAttached(selectFixture())
    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()

    const listbox = document.querySelector('[data-part="listbox"]')
    expect(listbox).toBeInstanceOf(HTMLElement)
    if (!(listbox instanceof HTMLElement)) {
      return
    }
    listbox.focus()
    listbox.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'c',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    // Cherry is disabled; typeahead should not select it
    expect(document.activeElement?.getAttribute('data-value')).not.toBe('c')
  })

  for (const [label, init] of [
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ] as const) {
    it(`leaves IME composition keys to the input method (${label})`, async () => {
      const onModel = vi.fn()
      const wrapper = mountAttached(
        defineComponent({
          setup() {
            return () =>
              h(
                GhostSelect,
                { 'onUpdate:modelValue': onModel },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(
                        GhostSelectOption,
                        { value: 'a', textValue: 'Apple' },
                        () => 'Apple',
                      ),
                      h(
                        GhostSelectOption,
                        { value: 'b', textValue: 'Banana' },
                        () => 'Banana',
                      ),
                    ]),
                  ],
                },
              )
          },
        }),
      )
      await wrapper.get('[data-part="trigger"]').trigger('click')
      await flushPromises()

      const apple = document.querySelector('[data-value="a"]')
      expect(apple).toBeInstanceOf(HTMLElement)
      if (!(apple instanceof HTMLElement)) {
        return
      }
      apple.focus()
      const content = () => document.querySelector('[data-part="content"]')

      for (const key of [
        'b',
        'ArrowDown',
        'ArrowUp',
        'End',
        'Enter',
        ' ',
        'Escape',
      ]) {
        const event = new KeyboardEvent('keydown', {
          ...init,
          key,
          bubbles: true,
          cancelable: true,
        })
        apple.dispatchEvent(event)
        await flushPromises()
        expect(event.defaultPrevented, key).toBe(false)
        expect(document.activeElement, key).toBe(apple)
        expect(content()?.hasAttribute('hidden'), key).toBe(false)
      }
      expect(onModel).not.toHaveBeenCalled()

      // After compositionend, typeahead resumes.
      apple.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'b',
          bubbles: true,
          cancelable: true,
        }),
      )
      await flushPromises()
      expect(document.activeElement?.getAttribute('data-value')).toBe('b')
    })
  }

  it('opens a native button trigger on Enter and Space without the activation click closing it', async () => {
    for (const key of ['Enter', ' ']) {
      const wrapper = mountAttached(selectFixture())
      await flushPromises()
      const trigger = wrapper.get('[data-part="trigger"]')
        .element as HTMLElement
      trigger.focus()
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
      })
      trigger.dispatchEvent(event)
      // Browsers fire a click on the focused button unless keydown is
      // cancelled (Enter right away, Space on keyup); emulate that here.
      if (!event.defaultPrevented) trigger.click()
      await flushPromises()
      expect(event.defaultPrevented, key).toBe(true)
      expect(trigger.getAttribute('aria-expanded'), key).toBe('true')
      expect(document.activeElement?.getAttribute('data-value'), key).toBe('b')
      wrapper.unmount()
    }
  })

  it('closes on Escape and restores focus to the trigger', async () => {
    const wrapper = mountAttached(selectFixture())
    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()

    const listbox = document.querySelector('[data-part="listbox"]')
    expect(listbox).toBeInstanceOf(HTMLElement)
    if (!(listbox instanceof HTMLElement)) {
      return
    }
    listbox.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    expect(
      document.querySelector('[data-part="content"]')?.hasAttribute('hidden'),
    ).toBe(true)
    expect(document.activeElement).toBe(trigger.element)
  })

  it.each([
    ['Tab', 'after', false, undefined],
    ['Shift+Tab', 'before', true, undefined],
    // Out of the Tab order, inside a widget that manages focus itself.
    ['Tab', 'after', false, -1],
    ['Shift+Tab', 'before', true, -1],
  ] as const)(
    '%s from a portaled list closes it and focuses the stop %s the trigger (shift %s, tabindex %s)',
    async (_label, expected, shiftKey, tabindex) => {
      const Fixture = defineComponent({
        setup() {
          const value = ref<string | undefined>('b')
          return () => [
            h('button', { type: 'button', id: 'before' }, 'Before'),
            h(
              GhostSelect<false>,
              {
                modelValue: value.value,
                'onUpdate:modelValue': (next: string | undefined) => {
                  value.value = next
                },
              },
              {
                default: () => [
                  h(GhostSelectTrigger, { tabindex }, () =>
                    h(GhostSelectValue),
                  ),
                  h(GhostSelectContent, () => [
                    h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
                    h(GhostSelectOption, { value: 'b' }, () => 'Banana'),
                  ]),
                ],
              },
            ),
            h('button', { type: 'button', id: 'after' }, 'After'),
          ]
        },
      })
      const wrapper = mountAttached(Fixture)
      await wrapper.get('[data-part="trigger"]').trigger('click')
      await flushPromises()

      const option = document.querySelector<HTMLElement>(
        '[role="option"][data-value="b"]',
      )
      expect(option).toBeInstanceOf(HTMLElement)
      option?.focus()
      const event = new KeyboardEvent('keydown', {
        key: 'Tab',
        shiftKey,
        bubbles: true,
        cancelable: true,
      })
      option?.dispatchEvent(event)
      await flushPromises()

      expect(event.defaultPrevented).toBe(true)
      expect(document.activeElement?.id).toBe(expected)
      expect(
        wrapper.get('[data-part="trigger"]').attributes('aria-expanded'),
      ).toBe('false')
      expect(wrapper.emitted()).not.toHaveProperty('update:modelValue')
    },
  )

  it('refreshes selected value and typeahead when slot text changes without textValue', async () => {
    const optionALabel = ref('Old option')
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              { defaultValue: 'a', name: 'choice' },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(
                      GhostSelectOption,
                      { value: 'a' },
                      () => optionALabel.value,
                    ),
                    h(GhostSelectOption, { value: 'b' }, () => 'Beta'),
                  ]),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Old option')

    optionALabel.value = 'New option'
    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('New option')

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()

    const listbox = document.querySelector('[data-part="listbox"]')
    expect(listbox).toBeInstanceOf(HTMLElement)
    if (!(listbox instanceof HTMLElement)) {
      return
    }
    const betaOption = wrapper.get('[data-value="b"]').element as HTMLElement
    betaOption.focus()
    expect(document.activeElement).toBe(betaOption)

    listbox.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'o',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    expect(document.activeElement).toBe(betaOption)

    listbox.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'n',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    expect(document.activeElement?.getAttribute('data-value')).toBe('a')
  })

  it('keeps explicit textValue when slot text changes', async () => {
    const slotLabel = ref('First label')
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h(
              GhostSelect,
              { defaultValue: 'a' },
              {
                default: () => [
                  h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                  h(GhostSelectContent, { portal: false }, () => [
                    h(
                      GhostSelectOption,
                      { value: 'a', textValue: 'Pinned label' },
                      () => slotLabel.value,
                    ),
                  ]),
                ],
              },
            )
        },
      }),
    )

    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Pinned label')

    slotLabel.value = 'Updated slot label'
    await flushPromises()
    await nextTick()
    expect(wrapper.get('[data-part="value"]').text()).toBe('Pinned label')
  })

  it('visually hides the form mirror inline without any consumer stylesheet while preserving FormData, external form, and required validation', async () => {
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('div', [
              h('form', { id: 'ext-select-form' }),
              h(
                GhostSelect,
                {
                  name: 'fruit',
                  form: 'ext-select-form',
                  required: true,
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, null, () => h(GhostSelectValue)),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(
                        GhostSelectOption,
                        { value: 'a', textValue: 'Apple' },
                        () => 'Apple',
                      ),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    await flushPromises()
    await nextTick()

    const formInput = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(formInput.type).toBe('text')
    expect(formInput.getAttribute('form')).toBe('ext-select-form')
    expect(formInput.style.position).toBe('absolute')
    expect(formInput.style.width).toBe('1px')
    expect(formInput.style.height).toBe('1px')
    expect(formInput.style.margin).toBe('-1px')
    expect(formInput.style.overflow).toBe('hidden')
    expect(formInput.style.whiteSpace).toBe('nowrap')
    expect(formInput.style.clipPath).toBe('inset(50%)')

    const form = wrapper.get('#ext-select-form').element as HTMLFormElement
    expect(form.checkValidity()).toBe(false)

    await wrapper.get('[data-part="trigger"]').trigger('click')
    await flushPromises()
    await wrapper.get('[data-value="a"]').trigger('click')
    await flushPromises()
    await nextTick()

    expect(form.checkValidity()).toBe(true)
    expect(new FormData(form).get('fruit')).toBe('a')
  })

  it('includes inline visually-hidden style in useGhostSelect formInputProps', () => {
    let props!: ReturnType<typeof useGhostSelect>['formInputProps']
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          props = useGhostSelect({ name: 'fruit' }).formInputProps
          return () => h('div')
        },
      }),
    )
    expect(props.value.style).toEqual(visuallyHiddenStyle)
    wrapper.unmount()
  })

  it('supports reactive non-English required validation messages without English fallback', async () => {
    const requiredMessage = ref('Selecciona una opción.')
    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', [
              h(
                GhostSelect,
                {
                  name: 'fruit',
                  required: true,
                  messages: { required: requiredMessage.value },
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, { 'aria-label': 'Fruta' }, () =>
                      h(GhostSelectValue),
                    ),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(GhostSelectOption, { value: 'a' }, () => 'Manzana'),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )

    await flushPromises()
    await nextTick()
    const input = wrapper.get('input.ghost-visually-hidden')
      .element as HTMLInputElement
    expect(input.checkValidity()).toBe(false)
    expect(input.validationMessage).toBe('Selecciona una opción.')
    expect(input.validationMessage).not.toBe('Select a value.')

    requiredMessage.value = 'Este campo es obligatorio.'
    await flushPromises()
    await nextTick()
    expect(input.validationMessage).toBe('Este campo es obligatorio.')
  })

  it('preserves single-select Space/Enter close, ARIA attributes, empty submit, and Value slot contract', async () => {
    const defaultSlotCalls: unknown[] = []
    const placeholderSlotCalls: number[] = []
    const emitted: (string | undefined)[] = []

    const wrapper = mountAttached(
      defineComponent({
        setup() {
          return () =>
            h('form', null, [
              h(
                GhostSelect<false>,
                {
                  name: 'fruit',
                  placeholder: 'Choose fruit',
                  'onUpdate:modelValue': (next: string | undefined) => {
                    emitted.push(next)
                  },
                },
                {
                  default: () => [
                    h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                      h(GhostSelectValue, null, {
                        default: (slotProps: unknown) => {
                          defaultSlotCalls.push(slotProps)
                          return 'Custom default'
                        },
                        placeholder: () => {
                          placeholderSlotCalls.push(1)
                          return 'Custom placeholder'
                        },
                      }),
                    ),
                    h(GhostSelectContent, { portal: false }, () => [
                      h(GhostSelectOption, { value: 'a' }, () => 'Apple'),
                      h(GhostSelectOption, { value: 'b' }, () => 'Banana'),
                    ]),
                  ],
                },
              ),
            ])
        },
      }),
    )
    await flushPromises()
    await nextTick()

    const listbox = wrapper.get('[data-part="listbox"]')
    expect(listbox.attributes('aria-multiselectable')).toBeUndefined()
    expect(listbox.attributes('tabindex')).toBeUndefined()
    expect(wrapper.get('[data-value="a"]').attributes('aria-selected')).toBe(
      'false',
    )
    expect(wrapper.get('[data-part="value"]').text()).toBe('Custom placeholder')
    expect(placeholderSlotCalls.length).toBeGreaterThan(0)
    expect(defaultSlotCalls).toHaveLength(0)

    const form = wrapper.get('form').element as HTMLFormElement
    expect(new FormData(form).getAll('fruit')).toEqual([''])

    const trigger = wrapper.get('[data-part="trigger"]')
    await trigger.trigger('click')
    await flushPromises()
    expect(listbox.attributes('tabindex')).toBe('-1')

    const apple = wrapper.get('[data-value="a"]').element as HTMLElement
    apple.focus()
    apple.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: ' ',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    await nextTick()

    expect(emitted).toEqual(['a'])
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
    expect(wrapper.get('[data-part="value"]').text()).toBe('Custom default')

    // Reopen and select Banana with Enter -> closes and focuses trigger.
    await trigger.trigger('click')
    await flushPromises()
    const banana = wrapper.get('[data-value="b"]').element as HTMLElement
    banana.focus()
    banana.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }),
    )
    await flushPromises()
    await nextTick()
    expect(emitted).toEqual(['a', 'b'])
    expect(trigger.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(trigger.element)
  })
})
