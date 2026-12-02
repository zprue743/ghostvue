import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type VNode } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostCheckbox from './GhostCheckbox.vue'
import GhostCheckboxCard from './GhostCheckboxCard.vue'
import GhostCheckboxGroup from './GhostCheckboxGroup.vue'
import type { GhostCheckboxCardExposed } from './ghost-checkbox-group'

type Extra = 'breakfast' | 'late-checkout' | 'parking'

interface Option {
  value: Extra
  name: string
  detail?: string
  disabled?: boolean
}

const breakfastOption: Option = {
  value: 'breakfast',
  name: 'Breakfast',
  detail: 'Served 7 to 10 AM',
}
const lateCheckoutOption: Option = {
  value: 'late-checkout',
  name: 'Late checkout',
  detail: 'Leave at 2 PM',
}
const parkingOption: Option = {
  value: 'parking',
  name: 'Parking',
  detail: 'Covered garage',
}
const extras: readonly Option[] = [
  breakfastOption,
  lateCheckoutOption,
  parkingOption,
]

function card(option: Option, extra: Record<string, unknown> = {}): VNode {
  return h(
    GhostCheckboxCard,
    {
      value: option.value,
      ...(option.disabled ? { disabled: true } : {}),
      id: `extra-${option.value}`,
      ...extra,
    },
    {
      default: () => option.name,
      ...(option.detail ? { description: () => option.detail } : {}),
    },
  )
}

function mountExtras(
  groupProps: Record<string, unknown> = {},
  children: () => VNode[] = () => extras.map((option) => card(option)),
) {
  return mount(
    defineComponent({
      setup: () => () =>
        h('form', [
          h(GhostCheckboxGroup, { name: 'extras', ...groupProps }, children),
        ]),
    }),
    { attachTo: document.body },
  )
}

function requireElement<T extends Element>(element: T | null): T {
  if (!element) throw new Error('Expected element to be rendered')
  return element
}

const input = (wrapper: ReturnType<typeof mountExtras>, value: string) =>
  wrapper.get(`#extra-${value}`).element as HTMLInputElement
const root = (wrapper: ReturnType<typeof mountExtras>, value: string) =>
  requireElement(input(wrapper, value).closest('label'))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('GhostCheckboxCard', () => {
  it('renders a label root around exactly one checkbox with the group name', () => {
    const wrapper = mountExtras()
    const label = root(wrapper, 'parking')

    expect(label.tagName).toBe('LABEL')
    expect(label.classList.contains('ghost-checkbox-card')).toBe(true)
    expect(label.getAttribute('data-part')).toBe('root')
    const inputs = label.querySelectorAll('input')
    expect(inputs).toHaveLength(1)
    expect(inputs[0]?.type).toBe('checkbox')
    expect(inputs[0]?.name).toBe('extras')
    expect(inputs[0]?.value).toBe('parking')
    expect(inputs[0]?.classList.contains('ghost-checkbox')).toBe(true)
    wrapper.unmount()
  })

  it('toggles from a click on the root, the label part, or the description part', async () => {
    const model = ref<string[]>(['breakfast'])
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCheckboxGroup,
            {
              modelValue: model.value,
              'onUpdate:modelValue': (next: string[]) => {
                model.value = next
              },
            },
            () => extras.map((option) => card(option)),
          ),
      }),
      { attachTo: document.body },
    )
    const rerender = () => nextTick()

    root(wrapper, 'parking').click()
    await rerender()
    expect(model.value).toEqual(['breakfast', 'parking'])
    expect(root(wrapper, 'parking').getAttribute('data-state')).toBe('checked')

    requireElement(
      root(wrapper, 'breakfast').querySelector<HTMLElement>(
        '[data-part="description"]',
      ),
    ).click()
    await rerender()
    expect(model.value).toEqual(['parking'])
    expect(root(wrapper, 'breakfast').hasAttribute('data-state')).toBe(false)

    requireElement(
      root(wrapper, 'late-checkout').querySelector<HTMLElement>(
        '[data-part="label"]',
      ),
    ).click()
    await rerender()
    expect(model.value).toEqual(['parking', 'late-checkout'])
    wrapper.unmount()
  })

  it('mirrors uncontrolled, defaultValue, card disabled and group disabled state', async () => {
    const groupDisabled = ref(false)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostCheckboxGroup,
            { defaultValue: ['parking'], disabled: groupDisabled.value },
            () => [
              card(breakfastOption),
              card({ ...parkingOption, disabled: true }),
            ],
          ),
      }),
      { attachTo: document.body },
    )
    const label = (value: string) =>
      wrapper.get(`#extra-${value}`).element.closest('label') as HTMLElement

    expect(label('parking').getAttribute('data-state')).toBe('checked')
    expect(label('parking').getAttribute('data-disabled')).toBe('')
    expect(label('breakfast').hasAttribute('data-state')).toBe(false)
    expect(label('breakfast').hasAttribute('data-disabled')).toBe(false)

    label('parking').click()
    await nextTick()
    expect(label('parking').getAttribute('data-state')).toBe('checked')

    label('breakfast').click()
    await nextTick()
    expect(label('breakfast').getAttribute('data-state')).toBe('checked')

    groupDisabled.value = true
    await nextTick()
    expect(label('breakfast').getAttribute('data-disabled')).toBe('')
    label('breakfast').click()
    await nextTick()
    expect(label('breakfast').getAttribute('data-state')).toBe('checked')
    expect(
      (wrapper.get('#extra-breakfast').element as HTMLInputElement).checked,
    ).toBe(true)
    wrapper.unmount()
  })

  it('follows the unchanged model after a controlled refusal', async () => {
    const wrapper = mountExtras({
      modelValue: ['breakfast'],
      'onUpdate:modelValue': () => undefined,
    })

    root(wrapper, 'parking').click()
    await nextTick()
    await nextTick()
    expect(input(wrapper, 'parking').checked).toBe(false)
    expect(root(wrapper, 'parking').hasAttribute('data-state')).toBe(false)
    expect(root(wrapper, 'breakfast').getAttribute('data-state')).toBe(
      'checked',
    )
    wrapper.unmount()
  })

  it('wires the accessible name and description, with consumer ids', () => {
    const wrapper = mountExtras({}, () => [
      card(breakfastOption),
      card(lateCheckoutOption, {
        'aria-describedby': 'fee-note',
        'aria-labelledby': 'custom-name',
      }),
      card({ value: 'parking', name: 'Parking' }),
    ])
    const breakfast = input(wrapper, 'breakfast')
    const labelPart = root(wrapper, 'breakfast').querySelector(
      '[data-part="label"]',
    )
    const descriptionPart = root(wrapper, 'breakfast').querySelector(
      '[data-part="description"]',
    )

    expect(labelPart?.id).toMatch(/^ghost-checkbox-card-label-/)
    expect(breakfast.getAttribute('aria-labelledby')).toBe(labelPart?.id)
    expect(breakfast.getAttribute('aria-describedby')).toBe(descriptionPart?.id)

    const late = input(wrapper, 'late-checkout')
    const lateDescription = root(wrapper, 'late-checkout').querySelector(
      '[data-part="description"]',
    )
    expect(late.getAttribute('aria-labelledby')).toBe('custom-name')
    expect(late.getAttribute('aria-describedby')).toBe(
      `${lateDescription?.id ?? ''} fee-note`,
    )

    expect(
      root(wrapper, 'parking').querySelector('[data-part="description"]'),
    ).toBeNull()
    expect(input(wrapper, 'parking').hasAttribute('aria-describedby')).toBe(
      false,
    )
    wrapper.unmount()
  })

  it('adds and removes aria-describedby when a conditional description slot changes', async () => {
    const showDetail = ref(false)
    const wrapper = mountExtras({}, () => [
      card(
        showDetail.value
          ? breakfastOption
          : { value: breakfastOption.value, name: breakfastOption.name },
      ),
    ])
    const breakfast = input(wrapper, 'breakfast')
    expect(breakfast.hasAttribute('aria-describedby')).toBe(false)

    showDetail.value = true
    await nextTick()
    const descriptionPart = root(wrapper, 'breakfast').querySelector(
      '[data-part="description"]',
    )
    expect(descriptionPart?.textContent).toBe('Served 7 to 10 AM')
    expect(breakfast.getAttribute('aria-describedby')).toBe(descriptionPart?.id)

    showDetail.value = false
    await nextTick()
    expect(
      root(wrapper, 'breakfast').querySelector('[data-part="description"]'),
    ).toBeNull()
    expect(breakfast.hasAttribute('aria-describedby')).toBe(false)
    wrapper.unmount()
  })

  it('drops indeterminate so the input never shows mixed', async () => {
    const wrapper = mountExtras({}, () => [
      card(breakfastOption, { indeterminate: true }),
    ])
    await nextTick()
    const breakfast = input(wrapper, 'breakfast')

    expect(breakfast.indeterminate).toBe(false)
    expect(breakfast.hasAttribute('data-state')).toBe(false)
    expect(breakfast.hasAttribute('indeterminate')).toBe(false)
    wrapper.unmount()
  })

  it('splits attributes between the root and the input and fires @change once', () => {
    const onChange = vi.fn()
    const onClick = vi.fn()
    const wrapper = mountExtras({}, () => [
      card(breakfastOption, {
        class: 'extra-card',
        style: { color: 'red' },
        'data-visual-state': 'focus-visible',
        'data-testid': 'breakfast-input',
        onChange,
        onClick,
      }),
    ])
    const breakfast = input(wrapper, 'breakfast')
    const label = root(wrapper, 'breakfast')

    expect(label.classList.contains('extra-card')).toBe(true)
    expect(label.style.color).toBe('red')
    expect(label.getAttribute('data-visual-state')).toBe('focus-visible')
    expect(breakfast.getAttribute('data-testid')).toBe('breakfast-input')
    expect(breakfast.classList.contains('extra-card')).toBe(false)

    label.click()
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onClick).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('submits in DOM order and resets with cards and plain members mixed', async () => {
    const wrapper = mountExtras({ defaultValue: ['parking'] }, () => [
      ...extras.map((option) => card(option)),
      h(GhostCheckbox, { value: 'crib', id: 'extra-crib' }),
    ])
    const form = wrapper.get('form').element as HTMLFormElement

    expect(new FormData(form).getAll('extras')).toEqual(['parking'])
    input(wrapper, 'crib').click()
    root(wrapper, 'breakfast').click()
    await nextTick()
    expect(new FormData(form).getAll('extras')).toEqual([
      'breakfast',
      'parking',
      'crib',
    ])

    form.reset()
    await waitForFormResetDeferral()
    expect(new FormData(form).getAll('extras')).toEqual(['parking'])
    expect(root(wrapper, 'breakfast').hasAttribute('data-state')).toBe(false)
    expect(root(wrapper, 'parking').getAttribute('data-state')).toBe('checked')
    wrapper.unmount()
  })

  it('keeps the GHOST015, GHOST016 and GHOST017 member warnings', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const wrapper = mountExtras({}, () => [
      card(breakfastOption, { modelValue: true }),
      card(lateCheckoutOption, { form: 'other-form' }),
      card(parkingOption, { name: 'not-extras' }),
    ])
    const messages = warn.mock.calls.map((call) => String(call[0]))

    expect(messages.some((m) => m.includes('[ghostvue GHOST016]'))).toBe(true)
    expect(messages.some((m) => m.includes('[ghostvue GHOST015]'))).toBe(true)
    expect(messages.some((m) => m.includes('[ghostvue GHOST017]'))).toBe(true)
    expect(input(wrapper, 'late-checkout').hasAttribute('form')).toBe(false)
    expect(input(wrapper, 'parking').name).toBe('extras')
    wrapper.unmount()
  })

  it('exposes the root, the input, focus and blur', () => {
    const exposed = ref<GhostCheckboxCardExposed | null>(null)
    const wrapper = mountExtras({}, () => [
      h(
        GhostCheckboxCard,
        { ref: exposed, value: 'breakfast', id: 'extra-breakfast' },
        { default: () => 'Breakfast' },
      ),
    ])

    expect(exposed.value?.element).toBe(root(wrapper, 'breakfast'))
    expect(exposed.value?.inputElement).toBe(input(wrapper, 'breakfast'))
    exposed.value?.focus()
    expect(document.activeElement).toBe(input(wrapper, 'breakfast'))
    exposed.value?.blur()
    expect(document.activeElement).not.toBe(input(wrapper, 'breakfast'))
    wrapper.unmount()
  })

  it('throws outside GhostCheckboxGroup', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() =>
      mount(GhostCheckboxCard, {
        props: { value: 'orphan' },
        slots: { default: () => 'Orphan' },
      }),
    ).toThrow('GhostCheckboxCard must be used inside GhostCheckboxGroup')
  })
})
