import { mount } from '@vue/test-utils'
import { defineComponent, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import { useGhostCombobox } from './use-ghost-combobox'
import { useGhostSelect } from './use-ghost-select'

/*
 * Labels of options that left the list. A remote search replaces every option
 * per query, so labels nobody selected must not pile up, while the selected
 * and form-reset labels must outlive any number of searches.
 */

/** Documented in the select and combobox specs ("last 100"). */
const LIMIT = 100
const BATCH = 500
const BATCHES = 20

const hosts: ReturnType<typeof mount>[] = []

afterEach(() => {
  for (const host of hosts.splice(0)) {
    host.unmount()
  }
})

interface Control {
  register: (value: string, text: string) => void
  unregister: (value: string) => void
  getOptionText: (value: string) => string | undefined
  reset: () => void
}

type Value = string | string[] | undefined

interface Options {
  multiple: boolean
  modelValue?: () => Value
  defaultValue?: Value
}

const noElement = (): HTMLElement | null => null

function inHost<T>(setup: () => T): T {
  const results: T[] = []
  hosts.push(
    mount(
      defineComponent({
        setup() {
          results.push(setup())
          return () => null
        },
      }),
    ),
  )
  const [result] = results
  if (result === undefined) {
    throw new Error('composable did not run')
  }
  return result
}

const controls: Record<string, (options: Options) => Control> = {
  Select(options) {
    const select = inHost(() => useGhostSelect<boolean>(options))
    return {
      register: (value, text) => {
        select.registerOption(value, text, false, noElement)
      },
      unregister: select.unregisterOption,
      getOptionText: select.getOptionText,
      reset: select.applyFormReset,
    }
  },
  Combobox(options) {
    const combobox = inHost(() => useGhostCombobox(options))
    return {
      register: (value, text) => {
        combobox.registerOption(value, text, false, `id-${value}`, noElement)
      },
      unregister: combobox.unregisterOption,
      getOptionText: combobox.getOptionText,
      reset: combobox.applyFormReset,
    }
  },
}

/** Registers and removes 10,000 options in batches, like repeated searches. */
async function churn(control: Control): Promise<string[]> {
  const seen: string[] = []
  for (let batch = 0; batch < BATCHES; batch += 1) {
    const values = Array.from(
      { length: BATCH },
      (_, index) => `item-${String(batch * BATCH + index)}`,
    )
    for (const value of values) {
      control.register(value, `Label ${value}`)
    }
    await nextTick()
    for (const value of values) {
      control.unregister(value)
    }
    await nextTick()
    seen.push(...values)
  }
  return seen
}

function known(control: Control, values: string[]): string[] {
  return values.filter((value) => control.getOptionText(value) !== undefined)
}

describe.each(Object.keys(controls))('%s labels of removed options', (name) => {
  function create(options: Options): Control {
    const factory = controls[name]
    if (!factory) {
      throw new Error(`Unknown control ${name}`)
    }
    return factory(options)
  }

  it('keeps only the most recent unselected labels, on every repeat', async () => {
    const control = create({ multiple: false })
    for (let round = 0; round < 2; round += 1) {
      const seen = await churn(control)
      expect(seen).toHaveLength(BATCH * BATCHES)
      expect(known(control, seen)).toEqual(seen.slice(-LIMIT))
    }
  })

  it('never drops the label of an option that is on screen', async () => {
    const control = create({ multiple: false })
    control.register('mounted', 'Mounted')
    await churn(control)
    expect(control.getOptionText('mounted')).toBe('Mounted')
  })

  it.each([false, true])(
    'keeps selected and reset labels through searches (multiple: %s)',
    async (multiple) => {
      const model = ref<Value>(multiple ? ['picked'] : 'picked')
      const control = create({
        multiple,
        modelValue: () => model.value,
        defaultValue: multiple ? ['initial'] : 'initial',
      })
      control.register('picked', 'Picked')
      control.register('initial', 'Initial')
      await nextTick()
      control.unregister('picked')
      control.unregister('initial')
      await churn(control)
      expect(control.getOptionText('picked')).toBe('Picked')
      expect(control.getOptionText('initial')).toBe('Initial')

      // The same option returns with another name.
      control.register('picked', 'Renamed')
      expect(control.getOptionText('picked')).toBe('Renamed')
      control.unregister('picked')
      await churn(control)
      expect(control.getOptionText('picked')).toBe('Renamed')
    },
  )

  it('knows the reset label after another option was selected', async () => {
    const control = create({ multiple: false, defaultValue: 'initial' })
    control.register('initial', 'Initial')
    await nextTick()
    control.unregister('initial')
    await churn(control)
    control.reset()
    await nextTick()
    expect(control.getOptionText('initial')).toBe('Initial')
  })

  it.each([false, true])(
    'keeps a label deselected in the update that replaces the results (option on screen: %s)',
    async (onScreen) => {
      const model = ref<Value>('saved')
      const control = create({ multiple: false, modelValue: () => model.value })
      control.register('saved', 'Saved')
      await nextTick()
      if (!onScreen) {
        control.unregister('saved')
      }
      const results = Array.from({ length: BATCH }, (_, i) => `r-${String(i)}`)
      for (const value of results) {
        control.register(value, value)
      }
      await nextTick()

      model.value = 'other'
      if (onScreen) {
        control.unregister('saved')
      }
      for (const value of results) {
        control.unregister(value)
      }
      await nextTick()
      expect(control.getOptionText('saved')).toBe('Saved')
      expect(known(control, results)).toEqual(results.slice(1 - LIMIT))
    },
  )

  it('treats a deselected label as recent, so an undo still shows it', async () => {
    const model = ref<Value>('saved')
    const control = create({ multiple: false, modelValue: () => model.value })
    control.register('saved', 'Saved')
    await nextTick()
    control.unregister('saved')
    await churn(control)

    model.value = 'other'
    await nextTick()
    expect(control.getOptionText('saved')).toBe('Saved')

    // Once it is no longer selected, later searches may push it out.
    await churn(control)
    expect(control.getOptionText('saved')).toBeUndefined()
  })
})
