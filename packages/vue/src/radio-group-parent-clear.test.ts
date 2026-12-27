import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, shallowRef, type Component } from 'vue'

import { waitForFormResetDeferral } from './form-reset'
import type { GhostRadioGroupExposed } from './ghost-radio-group'
import GhostRadioCard from './GhostRadioCard.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'

enableAutoUnmount(afterEach)

const warn = vi.spyOn(console, 'warn')

beforeEach(() => {
  warn.mockReset()
})

function renderGroup(
  part: Component,
  initial: string | undefined,
  { onReset, ...props }: Record<string, unknown> = {},
) {
  const model = shallowRef(initial)
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          'form',
          { onReset: onReset ? () => (model.value = undefined) : undefined },
          h(
            GhostRadioGroup,
            {
              name: 'answer',
              ...props,
              modelValue: model.value,
              'onUpdate:modelValue': (value: string) => (model.value = value),
            },
            () => ['yes', 'no'].map((value) => h(part, { value, id: value })),
          ),
        ),
    }),
    { attachTo: document.body },
  )
  const form = wrapper.get('form').element
  const group = wrapper.getComponent(GhostRadioGroup)
  return {
    model,
    form,
    group,
    radio: (value: string) => wrapper.get<HTMLInputElement>(`#${value}`),
    checked: () =>
      [...form.querySelectorAll('input')]
        .filter((input) => input.checked)
        .map((input) => input.value),
    submitted: () => new FormData(form).getAll('answer'),
    updates: () => group.emitted<[string]>('update:modelValue') ?? [],
  }
}

describe.each([
  ['items', GhostRadioGroupItem as Component],
  ['cards', GhostRadioCard as Component],
])('a radio group with %s that its parent clears', (_name, part) => {
  it.each([undefined, 'no'])(
    'shows and submits no choice, defaultValue=%s',
    async (defaultValue) => {
      const view = renderGroup(part, 'yes', { defaultValue, required: true })
      expect(view.submitted()).toEqual(['yes'])
      expect(view.form.checkValidity()).toBe(true)

      view.model.value = undefined
      await nextTick()

      expect(view.checked()).toEqual([])
      expect(view.form.querySelector('[data-state="checked"]')).toBeNull()
      expect(view.submitted()).toEqual([])
      expect(view.form.checkValidity()).toBe(false)
      expect(view.updates()).toEqual([])
    },
  )

  it('clears a value the user picked in a group that started empty', async () => {
    const view = renderGroup(part, undefined)
    await view.radio('no').setValue()
    expect(view.model.value).toBe('no')

    view.model.value = undefined
    await nextTick()

    expect(view.checked()).toEqual([])
    expect(view.updates()).toEqual([['no']])
  })

  it('keeps focus on the radio, and focus() goes to the first one', async () => {
    const view = renderGroup(part, 'no')
    view.radio('no').element.focus()

    view.model.value = undefined
    await nextTick()
    expect(document.activeElement?.id).toBe('no')
    ;(view.group.vm as unknown as GhostRadioGroupExposed).focus()
    expect(document.activeElement?.id).toBe('yes')
  })

  it('stays empty on reset without a defaultValue', async () => {
    const view = renderGroup(part, 'yes', { onReset: true })

    view.form.reset()
    await waitForFormResetDeferral()

    expect(view.model.value).toBeUndefined()
    expect(view.checked()).toEqual([])
    expect(view.updates()).toEqual([])
  })

  it('emits its defaultValue on reset', async () => {
    const view = renderGroup(part, 'yes', { onReset: true, defaultValue: 'no' })

    view.form.reset()
    await waitForFormResetDeferral()
    await nextTick()

    expect(view.updates()).toEqual([['no']])
    expect(view.model.value).toBe('no')
    expect(view.checked()).toEqual(['no'])
  })

  it('logs nothing over a value, undefined and a value', async () => {
    const view = renderGroup(part, 'yes')
    for (const value of [undefined, 'no', undefined]) {
      view.model.value = value
      await nextTick()
      expect(view.checked()).toEqual(value === undefined ? [] : [value])
    }
    await view.radio('yes').setValue()

    expect(view.checked()).toEqual(['yes'])
    expect(warn).not.toHaveBeenCalled()
  })

  it('still logs a value that the user did not pick in a group that started empty', async () => {
    const view = renderGroup(part, undefined)

    view.model.value = 'yes'
    await nextTick()
    view.model.value = undefined
    await nextTick()

    expect(view.checked()).toEqual([])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST001'))
  })
})
