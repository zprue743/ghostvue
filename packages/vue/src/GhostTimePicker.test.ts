import { Time } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick, shallowReactive, type VNode } from 'vue'

import { waitForFormResetDeferral } from './form-reset'
import type { StandardSchemaV1 } from './ghost-form'
import type {
  GhostTimePickerOption,
  GhostTimePickerSlotProps,
  GhostTimePickerValue,
} from './ghost-time-picker'
import GhostField from './GhostField.vue'
import GhostFieldControl from './GhostFieldControl.vue'
import GhostFieldError from './GhostFieldError.vue'
import GhostForm from './GhostForm.vue'
import GhostTimePicker from './GhostTimePicker.vue'
import GhostTimePickerContent from './GhostTimePickerContent.vue'
import GhostTimePickerInput from './GhostTimePickerInput.vue'
import GhostTimePickerTrigger from './GhostTimePickerTrigger.vue'

const mounted: VueWrapper[] = []
afterEach(() => {
  for (const wrapper of mounted.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
})

function render(root: () => VNode) {
  const wrapper = mount(root, { attachTo: document.body })
  mounted.push(wrapper)
  return wrapper
}

function mountPicker(
  props: Record<string, unknown> = {},
  parts: () => unknown = () => [
    h(GhostTimePickerInput, { 'aria-label': 'Start' }),
    h(GhostTimePickerTrigger),
    h(GhostTimePickerContent),
  ],
) {
  const state = shallowReactive({ props })
  const wrapper = render(() =>
    h('form', [h(GhostTimePicker, state.props, parts)]),
  )
  return {
    wrapper,
    setProps: (next: Record<string, unknown>) => {
      state.props = { ...state.props, ...next }
      return nextTick()
    },
  }
}

function query(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Nothing matches ${selector}`)
  return element
}
const input = () => query('.ghost-time-picker-input') as HTMLInputElement
const trigger = () => query('.ghost-time-picker-trigger') as HTMLButtonElement
const hidden = () => query('input[type="hidden"]') as HTMLInputElement
const list = () => document.querySelector('[role="listbox"]')
const option = (text: string) => {
  const found = [
    ...document.querySelectorAll<HTMLElement>('[role="option"]'),
  ].find((element) => element.textContent === text)
  if (!found) throw new Error(`No option ${text}`)
  return found
}
const highlighted = () =>
  document.getElementById(input().getAttribute('aria-activedescendant') ?? '')
    ?.textContent

async function type(text: string) {
  input().focus()
  input().value = text
  input().dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

/** Presses a key in the input. Returns whether its default was prevented. */
async function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  input().dispatchEvent(event)
  await flushPromises()
  return event.defaultPrevented
}

describe('GhostTimePicker form entry', () => {
  it.each([
    ['en-US', '2:30 PM', '14:30'],
    ['de-DE', '14:30', '14:30'],
    ['ar-EG', '٢:٣٠ م', '14:30'],
  ])('submits HH:mm in %s', async (locale, text, submitted) => {
    const { wrapper } = mountPicker({ name: 'start', locale })
    const data = () =>
      new FormData(wrapper.element as HTMLFormElement).getAll('start')
    expect(data()).toEqual([''])
    await type(text)
    expect(data()).toEqual([''])
    input().blur()
    await nextTick()
    expect(data()).toEqual([submitted])
    expect(input().value).toBe(text)
  })

  it('submits seconds of a supplied value, and nothing while disabled', async () => {
    const { wrapper, setProps } = mountPicker({
      name: 'start',
      form: 'other',
      defaultValue: new Time(9, 5, 7),
    })
    expect(hidden().value).toBe('09:05:07')
    expect(hidden().getAttribute('form')).toBe('other')
    expect(input().hasAttribute('name')).toBe(false)
    await setProps({ disabled: true, form: undefined })
    expect(new FormData(wrapper.element as HTMLFormElement).has('start')).toBe(
      false,
    )
    expect(input().disabled).toBe(true)
    expect(trigger().disabled).toBe(true)
  })

  it('returns to the initial value on reset', async () => {
    const onUpdate = vi.fn()
    const { wrapper } = mountPicker({
      name: 'start',
      defaultValue: new Time(9),
      'onUpdate:modelValue': onUpdate,
    })
    await type('10 AM')
    await press('Enter')
    expect(hidden().value).toBe('10:00')
    await type('x')
    await press('Enter')
    ;(wrapper.element as HTMLFormElement).reset()
    await waitForFormResetDeferral()
    await flushPromises()
    expect(input().value).toBe('9:00 AM')
    expect(hidden().value).toBe('09:00')
    expect(input().hasAttribute('aria-invalid')).toBe(false)
    expect(onUpdate).toHaveBeenCalledTimes(2)
  })

  it('blocks a native submit while text is not committed', async () => {
    const { wrapper } = mountPicker({ required: true })
    const form = wrapper.element as HTMLFormElement
    expect(form.checkValidity()).toBe(false)
    await nextTick()
    expect(input().getAttribute('aria-invalid')).toBe('true')
    expect(query('[data-part="error-description"]').textContent).toBe(
      'Enter a time.',
    )
    await type('9 AM')
    expect(input().validationMessage).toBe('Confirm this time.')
    await press('Enter')
    expect(form.checkValidity()).toBe(true)
  })
})

describe('GhostTimePicker input', () => {
  it('is a combobox only with a list', async () => {
    const { wrapper } = mountPicker()
    await nextTick()
    const attributes = [
      'role',
      'aria-autocomplete',
      'aria-haspopup',
      'aria-expanded',
      'aria-controls',
    ]
    expect(attributes.map((name) => input().getAttribute(name))).toEqual([
      'combobox',
      'none',
      'listbox',
      'false',
      trigger().getAttribute('aria-controls'),
    ])
    expect(list()).toBeNull()
    wrapper.unmount()

    mountPicker({}, () => h(GhostTimePickerInput, { 'aria-label': 'Start' }))
    expect(attributes.some((name) => input().hasAttribute(name))).toBe(false)
  })

  it('asks for a keyboard that can type the text', async () => {
    const { setProps } = mountPicker()
    expect(input().inputMode).toBe('text')
    await setProps({ hourCycle: 'h23' })
    expect(input().inputMode).toBe('numeric')
  })

  it('emits nothing on focus and blur without an edit', async () => {
    const onUpdate = vi.fn()
    mountPicker({
      defaultValue: new Time(9, 30, 15),
      'onUpdate:modelValue': onUpdate,
    })
    input().focus()
    input().blur()
    await press('Enter')
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it('commits changed text with the first Enter and submits with the next', async () => {
    mountPicker()
    await type('9')
    expect(await press('Enter')).toBe(true)
    expect(query('[data-part="error-description"]').textContent).toBe(
      'Add AM or PM.',
    )
    expect(input().value).toBe('9')
    await type('9a')
    expect(await press('Enter')).toBe(true)
    expect(input().value).toBe('9:00 AM')
    expect(await press('Enter')).toBe(false)
  })

  it('leaves keys of an input method and handled keys alone', async () => {
    mountPicker({}, () => [
      h(GhostTimePickerInput, {
        onKeydown: (event: KeyboardEvent) => {
          if (event.key === 'ArrowUp') event.preventDefault()
        },
      }),
      h(GhostTimePickerContent),
    ])
    await type('9 AM')
    expect(await press('Enter', { isComposing: true })).toBe(false)
    expect(await press('ArrowDown', { isComposing: true })).toBe(false)
    expect(await press('ArrowDown', { shiftKey: true })).toBe(false)
    expect(await press('ArrowDown', { metaKey: true })).toBe(false)
    await press('ArrowUp')
    expect(list()).toBeNull()
    expect(input().value).toBe('9 AM')
  })

  it('restores the committed text with Escape, one step at a time', async () => {
    mountPicker({ defaultValue: new Time(9) })
    await type('x')
    await press('Enter')
    await press('ArrowDown')
    expect(list()).not.toBeNull()

    expect(await press('Escape')).toBe(true)
    expect(list()).toBeNull()
    expect(input().value).toBe('x')
    expect(await press('Escape')).toBe(true)
    expect(input().value).toBe('9:00 AM')
    expect(input().hasAttribute('aria-invalid')).toBe(false)
    // Nothing left to undo, so a dialog around the picker may close.
    expect(await press('Escape')).toBe(false)
  })
})

describe('GhostTimePicker list', () => {
  it('opens without a highlight and then follows the arrow keys', async () => {
    mountPicker({ defaultValue: new Time(9, 7) })
    await press('ArrowDown')
    expect(input().getAttribute('aria-expanded')).toBe('true')
    expect(highlighted()).toBeUndefined()
    // Enter keeps 9:07, because nobody moved to a time.
    await press('Enter')
    expect(input().value).toBe('9:07 AM')

    await press('ArrowDown', { altKey: true })
    await press('ArrowDown')
    expect(highlighted()).toBe('9:30 AM')
    await press('ArrowUp')
    expect(highlighted()).toBe('9:00 AM')
    expect(await press('Enter')).toBe(true)
    expect(input().value).toBe('9:00 AM')
    expect(list()).toBeNull()
  })

  it('names the list and marks its times', async () => {
    mountPicker(
      {
        defaultValue: new Time(9),
        minValue: new Time(9),
        maxValue: new Time(10),
        isTimeDisabled: (time: Time) => time.hour === 10,
        messages: { list: 'Start times', trigger: 'Pick a start time' },
      },
      () => [
        h(GhostTimePickerInput),
        h(GhostTimePickerTrigger),
        h(
          GhostTimePickerContent,
          { class: 'mine', id: 'surface' },
          {
            option: ({ text, disabled }: GhostTimePickerOption) =>
              disabled ? `${text}, booked` : text,
          },
        ),
      ],
    )
    await nextTick()
    expect(trigger().getAttribute('aria-label')).toBe('Pick a start time')
    expect(trigger().tabIndex).toBe(-1)
    trigger().click()
    await flushPromises()
    expect(document.activeElement).toBe(input())
    expect(trigger().getAttribute('aria-expanded')).toBe('true')
    expect(list()?.getAttribute('aria-label')).toBe('Start times')
    expect(list()?.id).toBe(input().getAttribute('aria-controls'))
    expect(query('#surface').className).toBe('ghost-time-picker-content mine')
    expect(highlighted()).toBe('9:00 AM')
    expect(
      ['9:00 AM', '9:30 AM', '10:00 AM, booked'].map((text) => {
        const { ariaSelected, ariaDisabled, dataset } = option(text)
        return [ariaSelected, ariaDisabled, dataset['state']]
      }),
    ).toEqual([
      ['true', null, 'checked'],
      ['false', null, undefined],
      ['false', 'true', 'disabled'],
    ])

    option('10:00 AM, booked').click()
    await flushPromises()
    expect(list()).not.toBeNull()
    option('9:30 AM').click()
    await flushPromises()
    expect(list()).toBeNull()
    expect(input().value).toBe('9:30 AM')
  })

  it('does not commit while focus is within the picker', async () => {
    mountPicker()
    await type('9')
    input().dispatchEvent(new FocusEvent('blur', { relatedTarget: trigger() }))
    await nextTick()
    expect(input().hasAttribute('aria-invalid')).toBe(false)
    const down = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    })
    trigger().dispatchEvent(down)
    expect(down.defaultPrevented).toBe(true)
  })

  it('leaves a controlled list to the parent', async () => {
    const onOpen = vi.fn()
    const { setProps } = mountPicker({ open: false, 'onUpdate:open': onOpen })
    await press('ArrowDown')
    expect(onOpen).toHaveBeenCalledWith(true)
    expect(list()).toBeNull()
    await setProps({ open: true })
    expect(list()).not.toBeNull()
    await setProps({ readonly: true })
    expect(list()).toBeNull()
    expect(input().readOnly).toBe(true)
  })
})

it('passes state and actions to the root slot', async () => {
  let slot: GhostTimePickerSlotProps | undefined
  render(() =>
    h(
      GhostTimePicker,
      { defaultValue: new Time(9) },
      {
        default: (props: GhostTimePickerSlotProps) => {
          slot = props
          return [h(GhostTimePickerInput), h(GhostTimePickerContent)]
        },
      },
    ),
  )
  await type('x')
  expect(slot).toMatchObject({ pending: true, open: false, errors: [] })
  slot?.openList()
  await nextTick()
  expect(slot?.open).toBe(true)
  slot?.close()
  slot?.clear()
  await nextTick()
  expect(slot).toMatchObject({ pending: false, open: false, value: null })
})

describe('GhostTimePicker in GhostForm', () => {
  const schema: StandardSchemaV1<{ start: GhostTimePickerValue }> = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: (input) => {
        const value = input as { start: GhostTimePickerValue }
        return value.start
          ? { value }
          : { issues: [{ message: 'Pick a start.', path: ['start'] }] }
      },
    },
  }

  async function mountForm(props: Record<string, unknown> = {}) {
    const values = shallowReactive<{ start: GhostTimePickerValue }>({
      start: new Time(9),
    })
    const onSubmit = vi.fn()
    const wrapper = render(() =>
      h(GhostForm, { schema, values, onSubmit }, () =>
        h(
          GhostTimePicker,
          {
            modelValue: values.start,
            'onUpdate:modelValue': (value: GhostTimePickerValue) => {
              values.start = value
            },
            ...props,
          },
          () =>
            h(GhostField, { name: 'start' }, () => [
              h(GhostFieldControl, null, {
                default: (field: Record<string, unknown>) => [
                  h(GhostTimePickerInput, field),
                  h(GhostTimePickerContent),
                ],
              }),
              h(GhostFieldError),
            ]),
        ),
      ),
    )
    await nextTick()
    const form = wrapper.element as HTMLFormElement
    return {
      values,
      onSubmit,
      error: () =>
        document.querySelector('[data-part="error"]')?.textContent.trim(),
      submit: async () => {
        form.dispatchEvent(
          new Event('submit', { bubbles: true, cancelable: true }),
        )
        await flushPromises()
      },
    }
  }

  it('blocks a rejected draft instead of submitting the earlier time', async () => {
    const { submit, onSubmit, error, values } = await mountForm()
    await type('13 pm')
    input().blur()
    await nextTick()
    expect(error()).toBe('Enter a time like 2:30 PM.')
    // Read once, from the field.
    expect(query('[data-part="error-description"]').textContent).toBe('')
    await submit()
    expect(onSubmit).not.toHaveBeenCalled()
    expect(values.start?.hour).toBe(9)
    expect(document.activeElement).toBe(input())

    await type('1 pm')
    await press('Enter')
    await submit()
    expect(onSubmit).toHaveBeenCalledOnce()
    expect(values.start?.hour).toBe(13)
  })

  it('leaves an empty value to the schema', async () => {
    const { submit, error } = await mountForm({ required: true })
    await type('')
    await press('Enter')
    await submit()
    expect(error()).toBe('Pick a start.')
  })
})

it.each([
  ['GhostTimePickerInput', GhostTimePickerInput],
  ['GhostTimePickerTrigger', GhostTimePickerTrigger],
  ['GhostTimePickerContent', GhostTimePickerContent],
])('%s needs the root', (name, part) => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  expect(() => mount(part)).toThrow(`${name} must be used inside`)
})
