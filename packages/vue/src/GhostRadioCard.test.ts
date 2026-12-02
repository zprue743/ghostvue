import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref, type VNode } from 'vue'
import { describe, expect, it, vi } from 'vitest'

import { waitForFormResetDeferral } from './form-reset'
import GhostRadioCard from './GhostRadioCard.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import type { GhostRadioCardExposed } from './ghost-radio-group'

interface Room {
  value: string
  name: string
  detail?: string
  disabled?: boolean
}

const gardenRoom: Room = {
  value: 'garden',
  name: 'Garden room',
  detail: 'Queen bed',
}
const oceanRoom: Room = {
  value: 'ocean',
  name: 'Ocean suite',
  detail: 'King bed',
}
const loftRoom: Room = {
  value: 'loft',
  name: 'Loft',
  detail: 'Sold out',
  disabled: true,
}
const rooms: readonly Room[] = [gardenRoom, oceanRoom, loftRoom]

function card(room: Room, extra: Record<string, unknown> = {}): VNode {
  return h(
    GhostRadioCard,
    {
      value: room.value,
      ...(room.disabled ? { disabled: true } : {}),
      id: `room-${room.value}`,
      ...extra,
    },
    {
      default: () => room.name,
      ...(room.detail ? { description: () => room.detail } : {}),
    },
  )
}

function mountRooms(
  groupProps: Record<string, unknown> = {},
  children: () => VNode[] = () => rooms.map((room) => card(room)),
) {
  return mount(
    defineComponent({
      setup: () => () =>
        h('form', [
          h(GhostRadioGroup, { name: 'room', ...groupProps }, children),
        ]),
    }),
    { attachTo: document.body },
  )
}

function requireElement<T extends Element>(element: T | null): T {
  if (!element) throw new Error('Expected element to be rendered')
  return element
}

const input = (wrapper: ReturnType<typeof mountRooms>, value: string) =>
  wrapper.get(`#room-${value}`).element as HTMLInputElement
const root = (wrapper: ReturnType<typeof mountRooms>, value: string) =>
  requireElement(input(wrapper, value).closest('label'))

describe('GhostRadioCard', () => {
  it('renders a label root around exactly one radio with the group name', () => {
    const wrapper = mountRooms()
    const label = root(wrapper, 'garden')

    expect(label.tagName).toBe('LABEL')
    expect(label.classList.contains('ghost-radio-card')).toBe(true)
    expect(label.getAttribute('data-part')).toBe('root')
    const inputs = label.querySelectorAll('input')
    expect(inputs).toHaveLength(1)
    expect(inputs[0]?.type).toBe('radio')
    expect(inputs[0]?.name).toBe('room')
    expect(inputs[0]?.classList.contains('ghost-radio-group-item')).toBe(true)
    wrapper.unmount()
  })

  it('selects from a click on the root, the label part, or the description part', async () => {
    const onUpdate = vi.fn()
    const wrapper = mountRooms({ 'onUpdate:modelValue': onUpdate })

    root(wrapper, 'garden').click()
    await nextTick()
    expect(onUpdate).toHaveBeenLastCalledWith('garden')

    requireElement(
      root(wrapper, 'ocean').querySelector<HTMLElement>(
        '[data-part="description"]',
      ),
    ).click()
    await nextTick()
    expect(onUpdate).toHaveBeenLastCalledWith('ocean')
    expect(input(wrapper, 'ocean').checked).toBe(true)

    requireElement(
      root(wrapper, 'garden').querySelector<HTMLElement>('[data-part="label"]'),
    ).click()
    await nextTick()
    expect(onUpdate).toHaveBeenLastCalledWith('garden')
    expect(onUpdate).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('ignores a click on a disabled card', async () => {
    const onUpdate = vi.fn()
    const wrapper = mountRooms({
      defaultValue: 'ocean',
      'onUpdate:modelValue': onUpdate,
    })

    root(wrapper, 'loft').click()
    await nextTick()
    expect(onUpdate).not.toHaveBeenCalled()
    expect(input(wrapper, 'loft').checked).toBe(false)
    expect(input(wrapper, 'ocean').checked).toBe(true)
    wrapper.unmount()
  })

  it('mirrors uncontrolled selection and disabled state on the root', async () => {
    const wrapper = mountRooms({ defaultValue: 'ocean' })

    expect(root(wrapper, 'ocean').getAttribute('data-state')).toBe('checked')
    expect(root(wrapper, 'garden').hasAttribute('data-state')).toBe(false)
    expect(root(wrapper, 'loft').getAttribute('data-disabled')).toBe('')
    expect(root(wrapper, 'garden').hasAttribute('data-disabled')).toBe(false)

    root(wrapper, 'garden').click()
    await nextTick()
    expect(root(wrapper, 'garden').getAttribute('data-state')).toBe('checked')
    expect(root(wrapper, 'ocean').hasAttribute('data-state')).toBe(false)
    expect(input(wrapper, 'garden').getAttribute('data-state')).toBe('checked')
    wrapper.unmount()
  })

  it('keeps both hooks on a selected disabled card and follows group disabled', async () => {
    const disabled = ref(false)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostRadioGroup,
            { modelValue: 'loft', disabled: disabled.value },
            () => rooms.map((room) => card(room)),
          ),
      }),
    )
    const loft = wrapper.get('#room-loft').element.closest('label')
    expect(loft?.getAttribute('data-state')).toBe('checked')
    expect(loft?.getAttribute('data-disabled')).toBe('')

    const garden = wrapper.get('#room-garden').element.closest('label')
    expect(garden?.hasAttribute('data-disabled')).toBe(false)
    disabled.value = true
    await nextTick()
    expect(garden?.getAttribute('data-disabled')).toBe('')
    expect(
      (wrapper.get('#room-garden').element as HTMLInputElement).disabled,
    ).toBe(true)
  })

  it('follows a controlled model and the unchanged model after a refusal', async () => {
    const model = ref('ocean')
    const accept = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostRadioGroup,
            {
              modelValue: model.value,
              'onUpdate:modelValue': (next: string) => {
                if (accept.value) model.value = next
              },
            },
            () => rooms.map((room) => card(room)),
          ),
      }),
      { attachTo: document.body },
    )
    const label = (value: string) =>
      wrapper.get(`#room-${value}`).element.closest('label') as HTMLElement

    model.value = 'garden'
    await nextTick()
    expect(label('garden').getAttribute('data-state')).toBe('checked')
    expect(label('ocean').hasAttribute('data-state')).toBe(false)

    accept.value = false
    label('ocean').click()
    await nextTick()
    await nextTick()
    expect(model.value).toBe('garden')
    expect(
      (wrapper.get('#room-ocean').element as HTMLInputElement).checked,
    ).toBe(false)
    expect(
      (wrapper.get('#room-garden').element as HTMLInputElement).checked,
    ).toBe(true)
    expect(label('garden').getAttribute('data-state')).toBe('checked')
    expect(label('ocean').hasAttribute('data-state')).toBe(false)
    wrapper.unmount()
  })

  it('names the input with the label part and describes it with the description part', () => {
    const wrapper = mountRooms()
    const ocean = input(wrapper, 'ocean')
    const label = root(wrapper, 'ocean')
    const labelPart = label.querySelector('[data-part="label"]')
    const descriptionPart = label.querySelector('[data-part="description"]')

    expect(labelPart?.id).toMatch(/^ghost-radio-card-label-/)
    expect(descriptionPart?.id).toMatch(/^ghost-radio-card-description-/)
    expect(ocean.getAttribute('aria-labelledby')).toBe(labelPart?.id)
    expect(ocean.getAttribute('aria-describedby')).toBe(descriptionPart?.id)
    expect(labelPart?.textContent).toBe('Ocean suite')
    wrapper.unmount()
  })

  it('omits the description part and aria-describedby without the slot', () => {
    const wrapper = mountRooms({}, () => [
      card({ value: 'plain', name: 'Plain room' }),
    ])
    const plain = input(wrapper, 'plain')

    expect(
      root(wrapper, 'plain').querySelector('[data-part="description"]'),
    ).toBeNull()
    expect(plain.hasAttribute('aria-describedby')).toBe(false)
    wrapper.unmount()
  })

  it('adds and removes aria-describedby when a conditional description slot changes', async () => {
    const showDetail = ref(false)
    const wrapper = mountRooms({}, () => [
      card(
        showDetail.value
          ? gardenRoom
          : { value: gardenRoom.value, name: gardenRoom.name },
      ),
    ])
    const garden = input(wrapper, 'garden')
    expect(garden.hasAttribute('aria-describedby')).toBe(false)

    showDetail.value = true
    await nextTick()
    const descriptionPart = root(wrapper, 'garden').querySelector(
      '[data-part="description"]',
    )
    expect(descriptionPart?.textContent).toBe('Queen bed')
    expect(garden.getAttribute('aria-describedby')).toBe(descriptionPart?.id)

    showDetail.value = false
    await nextTick()
    expect(
      root(wrapper, 'garden').querySelector('[data-part="description"]'),
    ).toBeNull()
    expect(garden.hasAttribute('aria-describedby')).toBe(false)
    wrapper.unmount()
  })

  it('joins a consumer aria-describedby after the generated id and lets aria-labelledby replace the generated one', () => {
    const wrapper = mountRooms({}, () => [
      card(gardenRoom, {
        'aria-describedby': 'price-note',
        'aria-labelledby': 'custom-name',
      }),
      card(
        { value: 'bare', name: 'Bare' },
        { 'aria-describedby': 'bare-note' },
      ),
    ])
    const garden = input(wrapper, 'garden')
    const description = root(wrapper, 'garden').querySelector(
      '[data-part="description"]',
    )

    expect(garden.getAttribute('aria-labelledby')).toBe('custom-name')
    expect(garden.getAttribute('aria-describedby')).toBe(
      `${description?.id ?? ''} price-note`,
    )
    expect(input(wrapper, 'bare').getAttribute('aria-describedby')).toBe(
      'bare-note',
    )
    wrapper.unmount()
  })

  it('splits attributes between the root and the input', () => {
    const onFocus = vi.fn()
    const wrapper = mountRooms({}, () => [
      card(gardenRoom, {
        class: 'room-card',
        style: { color: 'red' },
        'data-visual-state': 'hover',
        'data-testid': 'garden-input',
        'aria-required': 'true',
        onFocus,
      }),
    ])
    const garden = input(wrapper, 'garden')
    const label = root(wrapper, 'garden')

    expect(label.classList.contains('ghost-radio-card')).toBe(true)
    expect(label.classList.contains('room-card')).toBe(true)
    expect(label.style.color).toBe('red')
    expect(label.getAttribute('data-visual-state')).toBe('hover')
    expect(label.hasAttribute('data-testid')).toBe(false)

    expect(garden.id).toBe('room-garden')
    expect(garden.getAttribute('data-testid')).toBe('garden-input')
    expect(garden.getAttribute('aria-required')).toBe('true')
    expect(garden.classList.contains('room-card')).toBe(false)
    expect(garden.hasAttribute('data-visual-state')).toBe(false)
    garden.focus()
    expect(onFocus).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('fires a card @change and @click once per activation, after the group updates', async () => {
    const seen: string[] = []
    const model = ref<string | undefined>(undefined)
    const onClick = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            GhostRadioGroup,
            {
              modelValue: model.value,
              'onUpdate:modelValue': (next: string) => {
                model.value = next
              },
            },
            () => [
              card(gardenRoom, {
                onChange: () => {
                  seen.push(`change:${String(model.value)}`)
                },
                onClick,
              }),
            ],
          ),
      }),
      { attachTo: document.body },
    )

    ;(
      wrapper.get('#room-garden').element.closest('label') as HTMLElement
    ).click()
    await nextTick()
    expect(seen).toEqual(['change:garden'])
    expect(onClick).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('chains a consumer @change on a plain GhostRadioGroupItem', async () => {
    const onChange = vi.fn()
    const onUpdate = vi.fn()
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(GhostRadioGroup, { 'onUpdate:modelValue': onUpdate }, () => [
            h(GhostRadioGroupItem, { value: 'a', id: 'plain-a', onChange }),
          ]),
      }),
    )

    await wrapper.get('#plain-a').setValue()
    expect(onUpdate).toHaveBeenCalledWith('a')
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0]?.[0]).toBeInstanceOf(Event)
  })

  it('submits and resets through the form with cards and plain items mixed', async () => {
    const wrapper = mountRooms({ defaultValue: 'ocean' }, () => [
      ...rooms.map((room) => card(room)),
      h(GhostRadioGroupItem, { value: 'cabin', id: 'room-cabin' }),
    ])
    const form = wrapper.get('form').element as HTMLFormElement

    expect(new FormData(form).get('room')).toBe('ocean')
    root(wrapper, 'garden').click()
    await nextTick()
    expect(new FormData(form).get('room')).toBe('garden')
    input(wrapper, 'cabin').click()
    await nextTick()
    expect(new FormData(form).get('room')).toBe('cabin')
    expect(root(wrapper, 'garden').hasAttribute('data-state')).toBe(false)

    form.reset()
    await waitForFormResetDeferral()
    expect(new FormData(form).get('room')).toBe('ocean')
    expect(root(wrapper, 'ocean').getAttribute('data-state')).toBe('checked')
    wrapper.unmount()
  })

  it('exposes the root, the input, focus and blur', () => {
    const exposed = ref<GhostRadioCardExposed | null>(null)
    const wrapper = mountRooms({}, () => [
      h(
        GhostRadioCard,
        { ref: exposed, value: 'garden', id: 'room-garden' },
        { default: () => 'Garden room' },
      ),
      card(loftRoom, {}),
    ])

    expect(exposed.value?.element).toBe(root(wrapper, 'garden'))
    expect(exposed.value?.inputElement).toBe(input(wrapper, 'garden'))
    exposed.value?.focus()
    expect(document.activeElement).toBe(input(wrapper, 'garden'))
    exposed.value?.blur()
    expect(document.activeElement).not.toBe(input(wrapper, 'garden'))
    wrapper.unmount()
    expect(exposed.value).toBeNull()
  })

  it('throws outside GhostRadioGroup', () => {
    const error = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(() =>
      mount(GhostRadioCard, {
        props: { value: 'orphan' },
        slots: { default: () => 'Orphan' },
      }),
    ).toThrow('GhostRadioCard must be used inside GhostRadioGroup')
    error.mockRestore()
  })
})
