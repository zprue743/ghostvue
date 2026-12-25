import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostComboboxOption from './GhostComboboxOption.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'

/*
 * A list keyed by index (or a recycled virtual row) reuses an option instance
 * for another `value`. The registry must follow, or the keyboard selects the
 * option that used to be there.
 */

interface FixtureOption {
  value: string
  disabled?: boolean
}

function labelOf(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function toOptions(...values: string[]): FixtureOption[] {
  return values.map((value) => ({ value }))
}

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

async function settle(): Promise<void> {
  await flushPromises()
  await nextTick()
  await flushPromises()
}

async function press(key: string): Promise<void> {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await settle()
}

async function setup(kind: 'select' | 'combobox', initial: FixtureOption[]) {
  const options = ref(initial)
  const onUpdate = vi.fn()
  const items = (component: typeof GhostSelectOption) =>
    options.value.map((option, index) =>
      h(component, { key: index, ...option }, () => labelOf(option.value)),
    )
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        kind === 'select'
          ? h(
              GhostSelect,
              { 'onUpdate:modelValue': onUpdate },
              {
                default: () => [
                  h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                    h(GhostSelectValue),
                  ),
                  h(GhostSelectContent, { portal: false }, () =>
                    items(GhostSelectOption),
                  ),
                ],
              },
            )
          : h(
              GhostCombobox,
              { 'onUpdate:modelValue': onUpdate },
              {
                default: () => [
                  h(GhostComboboxInput, { 'aria-label': 'Fruit' }),
                  h(GhostComboboxContent, { portal: false }, () =>
                    items(GhostComboboxOption),
                  ),
                ],
              },
            ),
    }),
    { attachTo: document.body },
  )
  await settle()
  return { options, onUpdate, root: wrapper }
}

describe('GhostCombobox options that change value in place', () => {
  async function open(root: ReturnType<typeof mount>): Promise<void> {
    root.get<HTMLInputElement>('[role="combobox"]').element.focus()
    await press('ArrowDown')
  }

  function highlighted(root: ReturnType<typeof mount>): string | undefined {
    return root.find('[data-highlighted]').attributes('data-value')
  }

  it('selects the option that is shown after the list shrinks', async () => {
    const { options, onUpdate, root } = await setup(
      'combobox',
      toOptions('apple', 'banana', 'cherry'),
    )
    options.value = toOptions('cherry')
    await settle()

    await open(root)
    expect(highlighted(root)).toBe('cherry')
    await press('Enter')
    expect(onUpdate.mock.calls).toEqual([['cherry']])
    expect(root.get<HTMLInputElement>('input').element.value).toBe('Cherry')
  })

  it('keeps every option reachable when two swap places', async () => {
    const { options, root } = await setup('combobox', [
      { value: 'apple', disabled: true },
      { value: 'banana' },
      { value: 'cherry' },
    ])
    options.value = [
      { value: 'banana' },
      { value: 'apple', disabled: true },
      { value: 'cherry' },
    ]
    await settle()

    await open(root)
    expect(highlighted(root)).toBe('banana')
    await press('ArrowDown')
    expect(highlighted(root)).toBe('cherry')
    await press('ArrowDown')
    expect(highlighted(root)).toBe('banana')
  })
})

describe('GhostSelect options that change value in place', () => {
  it('finds, disables and labels options by the value they show now', async () => {
    const { options, onUpdate, root } = await setup(
      'select',
      toOptions('apple', 'banana', 'cherry'),
    )
    options.value = [
      { value: 'cherry' },
      { value: 'date', disabled: true },
      { value: 'elderberry' },
    ]
    await settle()
    expect(root.get('[data-value="date"]').attributes('aria-disabled')).toBe(
      'true',
    )

    root.get<HTMLElement>('[role="combobox"]').element.focus()
    await press('ArrowDown')
    await press('e')
    expect(document.activeElement?.getAttribute('data-value')).toBe(
      'elderberry',
    )
    await press('Enter')
    expect(onUpdate.mock.calls).toEqual([['elderberry']])
    expect(root.get('[data-part="value"]').text()).toBe('Elderberry')
  })
})
