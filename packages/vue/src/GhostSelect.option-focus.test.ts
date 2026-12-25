import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'

/*
 * Options that unmount while the list is open must not drop keyboard focus to
 * the page. Multiple mode covers the neighbor rule in
 * `GhostSelect.multiple.test.ts`; this file covers a single select and options
 * that are re-created.
 */

interface FixtureOption {
  value: string
  key?: string
  disabled?: boolean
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

function focusedValue(): string | null | undefined {
  return document.activeElement?.getAttribute('data-value')
}

const FRUIT: FixtureOption[] = [
  { value: 'apple' },
  { value: 'banana' },
  { value: 'cherry' },
]

/** Opens the list and moves focus to `banana`, the second option. */
async function openOnBanana(
  props: Record<string, unknown> = {},
  onSelect?: (options: { value: FixtureOption[] }) => void,
) {
  const options = ref<FixtureOption[]>(FRUIT)
  const open = ref(false)
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          GhostSelect<boolean>,
          {
            ...props,
            // The parent opens the list and, with `onSelect`, keeps it open.
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              open.value = next || onSelect !== undefined
            },
            'onUpdate:modelValue': () => onSelect?.(options),
          },
          {
            default: () => [
              h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
                h(GhostSelectValue),
              ),
              h(GhostSelectContent, { portal: false }, () =>
                options.value.map(({ value, key, disabled }) =>
                  h(
                    GhostSelectOption,
                    { key: key ?? value, value, disabled: disabled ?? false },
                    () => value,
                  ),
                ),
              ),
            ],
          },
        ),
    }),
    { attachTo: document.body },
  )
  await settle()
  const trigger = wrapper.get<HTMLElement>('[role="combobox"]').element
  trigger.focus()
  await press('ArrowDown')
  await press('ArrowDown')
  expect(focusedValue()).toBe('banana')
  return { options, trigger, root: wrapper }
}

describe('GhostSelect focus when the focused option unmounts', () => {
  it('moves to the next option, then the previous one, in a single select', async () => {
    const { options } = await openOnBanana()
    options.value = [{ value: 'apple' }, { value: 'cherry' }]
    await settle()
    expect(focusedValue()).toBe('cherry')

    options.value = [{ value: 'apple' }]
    await settle()
    expect(focusedValue()).toBe('apple')
  })

  it('moves to the list when no option is left, and keys still work', async () => {
    const { options, root, trigger } = await openOnBanana()
    options.value = []
    await settle()
    expect(document.activeElement).toBe(root.get('[role="listbox"]').element)

    options.value = FRUIT
    await settle()
    await press('Home')
    expect(focusedValue()).toBe('apple')
    await press('Escape')
    expect(document.activeElement).toBe(trigger)
  })

  it.each([
    { key: 'ArrowDown', multiple: false },
    { key: 'ArrowDown', multiple: true },
    { key: 'ArrowUp', multiple: false },
  ])(
    'enters a refilled list at its tab stop on $key (multiple: $multiple)',
    async ({ key, multiple }) => {
      const { options } = await openOnBanana({ multiple })
      options.value = []
      await settle()
      options.value = FRUIT
      await settle()
      expect(document.activeElement?.getAttribute('role')).toBe('listbox')

      await press(key)
      expect(focusedValue()).toBe('apple')
      await press('ArrowDown')
      expect(focusedValue()).toBe('banana')
    },
  )

  it.each([false, true])(
    'stays on the same option when every option gets a new key (multiple: %s)',
    async (multiple) => {
      const { options } = await openOnBanana({ multiple })
      options.value = FRUIT.map(({ value }) => ({ value, key: `new-${value}` }))
      await settle()
      expect(focusedValue()).toBe('banana')
      await press('ArrowDown')
      expect(focusedValue()).toBe('cherry')
    },
  )

  it('skips a disabled option that mounts in the same update', async () => {
    const { options } = await openOnBanana()
    options.value = [{ value: 'date', disabled: true }, { value: 'elderberry' }]
    await settle()
    expect(focusedValue()).toBe('elderberry')
  })

  it('leaves focus on the trigger when selecting removes the option', async () => {
    const { trigger } = await openOnBanana({}, (options) => {
      options.value = [{ value: 'apple' }, { value: 'cherry' }]
    })
    await press('Enter')
    expect(document.activeElement).toBe(trigger)
  })
})
