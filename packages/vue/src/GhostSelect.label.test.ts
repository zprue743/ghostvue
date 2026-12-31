import { flushPromises, mount } from '@vue/test-utils'
import { effectScope, h, nextTick, reactive, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostSelectValue from './GhostSelectValue.vue'
import { useGhostSelect } from './use-ghost-select'

/*
 * Where the label of a chosen value comes from (select spec, "Labels and
 * options before the first opening"): its mounted option, `getLabel`, the last
 * label an option gave, the value.
 */

const mounted: ReturnType<typeof mount>[] = []

afterEach(() => {
  while (mounted.length > 0) mounted.pop()?.unmount()
})

interface Fruit {
  value: string
  text: string
}

async function mountSelect(
  initial: {
    fruits?: Fruit[]
    value?: string | string[]
    getLabel?: (value: string) => string | undefined
  },
  slot?: (props: { labels: readonly string[] }) => unknown,
) {
  const state = reactive({
    fruits: initial.fruits ?? [],
    value: initial.value ?? 'a',
    getLabel: initial.getLabel,
  })
  const wrapper = mount(
    () =>
      h(
        GhostSelect<boolean>,
        {
          multiple: Array.isArray(initial.value),
          modelValue: state.value,
          getLabel: state.getLabel,
        },
        () => [
          h(GhostSelectTrigger, { 'aria-label': 'Fruit' }, () =>
            h(GhostSelectValue, null, slot ? { default: slot } : undefined),
          ),
          h(GhostSelectContent, { portal: false }, () =>
            state.fruits.map(({ value, text }) =>
              h(GhostSelectOption, { key: value, value }, () => text),
            ),
          ),
        ],
      ),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  await flushPromises()
  return {
    state,
    text: () => wrapper.get('[data-part="value"]').text(),
  }
}

const apple: Fruit = { value: 'a', text: 'Apple' }

describe('GhostSelect getLabel', () => {
  it('goes from the mounted option to getLabel, the last label and the value', async () => {
    const given = ref<string | undefined>('Given apple')
    const { state, text } = await mountSelect({
      fruits: [apple],
      getLabel: () => given.value,
    })
    expect(text()).toBe('Apple')

    state.fruits = []
    await flushPromises()
    expect(text()).toBe('Given apple')

    for (const nothing of [undefined, '']) {
      given.value = 'Given apple'
      await nextTick()
      given.value = nothing
      await nextTick()
      expect(text()).toBe('Apple')
    }

    // No option ever had this one.
    state.value = 'x'
    await nextTick()
    expect(text()).toBe('x')
  })

  it('names a value whose option has no text', async () => {
    const { state, text } = await mountSelect({
      fruits: [{ value: 'a', text: '' }],
      getLabel: () => 'Given apple',
    })
    expect(text()).toBe('Given apple')
    state.getLabel = () => undefined
    await nextTick()
    expect(text()).toBe('a')
    // Without getLabel an option without text still shows nothing.
    state.getLabel = undefined
    await nextTick()
    expect(text()).toBe('')
  })

  it('follows the reactive data it reads', async () => {
    const names = ref(new Map<string, string>())
    const { text } = await mountSelect({
      getLabel: (value) => names.value.get(value),
    })
    expect(text()).toBe('a')
    names.value.set('a', 'Apple')
    await nextTick()
    expect(text()).toBe('Apple')
    names.value = new Map([['a', 'Apfel']])
    await nextTick()
    expect(text()).toBe('Apfel')
  })

  it('joins the labels of several values and passes them to the slot', async () => {
    const getLabel = (value: string) =>
      value === 'b' ? 'Banana' : value === 'a' ? 'Given apple' : undefined
    const initial = { fruits: [apple], value: ['b', 'a', 'x'], getLabel }
    expect((await mountSelect(initial)).text()).toBe('Banana, Apple, x')

    const slot = vi.fn(({ labels }: { labels: readonly string[] }) =>
      labels.join(' + '),
    )
    expect((await mountSelect(initial, slot)).text()).toBe('Banana + Apple + x')
  })

  it('is called once for a chosen value, and not when options change', async () => {
    const getLabel = vi.fn((value: string) => `Given ${value}`)
    const { state } = await mountSelect({ getLabel })
    expect(getLabel.mock.calls).toEqual([['a']])

    state.fruits = [
      { value: 'b', text: 'Banana' },
      { value: 'c', text: 'Cherry' },
    ]
    await flushPromises()
    state.fruits = [{ value: 'c', text: 'Cherries' }]
    await flushPromises()
    expect(getLabel.mock.calls).toEqual([['a']])

    // The option names the value now, so it is not asked for.
    state.fruits = [apple]
    await flushPromises()
    expect(getLabel.mock.calls).toEqual([['a']])
  })

  it('works on useGhostSelect, and leaves the text of a mounted option alone', () => {
    const scope = effectScope()
    scope.run(() => {
      const select = useGhostSelect({
        defaultValue: 'a',
        getLabel: (value) => `Given ${value}`,
      })
      expect(select.getOptionText('a')).toBe('Given a')
      select.registerOption('a', 'Apple', false, () => null)
      expect(select.getOptionText('a')).toBe('Apple')
    })
    scope.stop()
  })
})
