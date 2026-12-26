import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick, ref } from 'vue'

import {
  GhostField,
  GhostFieldControl,
  GhostFieldError,
  GhostFieldLabel,
  GhostTimePicker,
  GhostTimePickerContent,
  GhostTimePickerInput,
  GhostTimePickerTrigger,
  Time,
  type GhostTimePickerInputExposed,
  type GhostTimePickerOption,
  type GhostTimePickerPartExposed,
} from '../../packages/themes/src/index'
import { Time as HeadlessTime } from '../../packages/vue/src/index'
import { expectSsrHydration } from '../support/ssr-hydration'

afterEach(() => {
  document.body.innerHTML = ''
})

function picker(props: Record<string, unknown> = {}) {
  return h(GhostTimePicker, props, () =>
    h(GhostField, { id: 'start' }, () => [
      h(GhostFieldLabel, null, () => 'Start'),
      h(GhostFieldControl, null, {
        default: (field: Record<string, unknown>) => [
          h(GhostTimePickerInput, { ...field, size: 'lg', block: true }),
          h(GhostTimePickerTrigger),
          h(GhostTimePickerContent, { portal: false }),
        ],
      }),
      h(GhostFieldError),
    ]),
  )
}

describe('themed GhostTimePicker', () => {
  it('styles every part and forwards slots and refs', async () => {
    const input = ref<GhostTimePickerInputExposed | null>(null)
    const trigger = ref<GhostTimePickerPartExposed | null>(null)
    const content = ref<GhostTimePickerPartExposed | null>(null)
    const wrapper = mount(
      () =>
        h(
          GhostTimePicker,
          {
            defaultOpen: true,
            defaultValue: new Time(9),
            minValue: new Time(9),
            maxValue: new Time(10),
          },
          () => [
            h(GhostTimePickerInput, { ref: input, size: 'sm', class: 'mine' }),
            h(GhostTimePickerTrigger, { ref: trigger }, () => 'Times'),
            h(
              GhostTimePickerContent,
              { ref: content, portal: false },
              {
                option: ({ text, selected }: GhostTimePickerOption) =>
                  selected ? `${text} now` : text,
              },
            ),
          ],
        ),
      { attachTo: document.body },
    )
    await nextTick()
    const parts = [input, trigger, content].map((part) => part.value?.element)
    for (const part of parts) {
      expect(part?.dataset['themed']).toBe('')
      expect(part?.closest('.ghost-themed-scope')).not.toBeNull()
    }
    expect(input.value?.element?.dataset['size']).toBe('sm')
    expect(input.value?.element?.className).toBe('ghost-time-picker-input mine')
    expect(
      wrapper.findAll('[role="option"]').map((option) => option.text()),
    ).toEqual(['9:00 AM now', '9:30 AM', '10:00 AM'])
    input.value?.focus()
    expect(document.activeElement).toBe(input.value?.element)
    wrapper.unmount()
  })

  it('shares one Time class with the headless package', () => {
    expect(Time).toBe(HeadlessTime)
  })

  it.each([
    ['en-US', '2:30 PM'],
    ['es-MX', '2:30 p.m.'],
  ])('hydrates in %s without a mismatch', async (locale, text) => {
    const { html } = await expectSsrHydration({
      render: () => picker({ locale, defaultValue: new Time(14, 30) }),
    })
    expect(html).toContain(`value="${text}"`)
    // The server sends a plain input. The list makes it a combobox later.
    expect(html).not.toContain('role="combobox"')
    expect(html).not.toContain('role="listbox"')
  })

  it('renders an initially open list on the server', async () => {
    const { html } = await expectSsrHydration({
      render: () => picker({ defaultOpen: true, minValue: new Time(23) }),
    })
    expect(html).toContain('role="listbox"')
    expect(html).toContain('11:30 PM')
  })
})
