import { CalendarDate } from '@internationalized/date'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from 'vitest'
import { h, ref, type Component, type Ref, type VNode } from 'vue'

import GhostCheckbox from './GhostCheckbox.vue'
import GhostCheckboxGroup from './GhostCheckboxGroup.vue'
import GhostGantt from './GhostGantt.vue'
import GhostListbox from './GhostListbox.vue'
import GhostListboxOption from './GhostListboxOption.vue'
import GhostRadioGroup from './GhostRadioGroup.vue'
import GhostRadioGroupItem from './GhostRadioGroupItem.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'
import GhostTabs from './GhostTabs.vue'
import GhostTabsList from './GhostTabsList.vue'
import GhostTabsTrigger from './GhostTabsTrigger.vue'
import GhostToggleGroup from './GhostToggleGroup.vue'
import GhostToggleGroupItem from './GhostToggleGroupItem.vue'

/*
 * docs/architecture/component-state.md#empty-v-model: a parent that applies the
 * root's own first write to an empty `v-model` never switched modes, so
 * GHOST001 stays quiet in every root.
 */

type Model = string | string[] | undefined

interface Case {
  name: string
  /** Renders the root with `model` bound through `v-model` or a named model. */
  render: (model: Ref<Model>) => VNode
  /** Makes the first choice. */
  choose: (wrapper: VueWrapper) => Promise<void>
  expected: string | string[]
}

const bind = (model: Ref<Model>, name = 'modelValue') => ({
  [name]: model.value,
  [`onUpdate:${name}`]: (next: Model) => {
    model.value = next
  },
})

const pair = (item: Component, props?: Record<string, unknown>): VNode[] =>
  ['one', 'two'].map((value) =>
    h(item, { ...props, key: value, value, id: `item-${value}` }, () => value),
  )

const click =
  (...selectors: string[]) =>
  async (wrapper: VueWrapper): Promise<void> => {
    for (const selector of selectors) {
      await wrapper.get(selector).trigger('click')
      await flushPromises()
    }
  }

const selectCase = (multiple: boolean): Case => ({
  name: `GhostSelect, ${multiple ? 'multiple' : 'single'}`,
  render: (model) =>
    h(GhostSelect as Component, { ...bind(model), multiple }, () => [
      h(GhostSelectTrigger, { id: 'trigger', 'aria-label': 'Step' }),
      h(GhostSelectContent, { portal: false }, () =>
        pair(GhostSelectOption as Component),
      ),
    ]),
  choose: click('#trigger', '[data-value="two"]'),
  expected: multiple ? ['two'] : 'two',
})

const listboxCase = (multiple: boolean): Case => ({
  name: `GhostListbox, ${multiple ? 'multiple' : 'single'}`,
  render: (model) =>
    h(
      GhostListbox as Component,
      { ...bind(model), multiple, 'aria-label': 'Step' },
      () => pair(GhostListboxOption as Component),
    ),
  choose: click('#item-two'),
  expected: multiple ? ['two'] : 'two',
})

const CASES: Case[] = [
  selectCase(false),
  selectCase(true),
  listboxCase(false),
  listboxCase(true),
  {
    name: 'GhostCheckboxGroup',
    render: (model) =>
      h(GhostCheckboxGroup as Component, bind(model), () =>
        pair(GhostCheckbox as Component),
      ),
    choose: async (wrapper) => {
      await wrapper.findAll('input')[1]?.setValue(true)
    },
    expected: ['two'],
  },
  {
    name: 'GhostRadioGroup',
    render: (model) =>
      h(GhostRadioGroup as Component, bind(model), () =>
        pair(GhostRadioGroupItem as Component),
      ),
    choose: async (wrapper) => {
      await wrapper.findAll('input')[1]?.setValue(true)
    },
    expected: 'two',
  },
  {
    name: 'GhostToggleGroup, multiple',
    render: (model) =>
      h(
        GhostToggleGroup as Component,
        { ...bind(model), type: 'multiple', 'aria-label': 'Step' },
        () => pair(GhostToggleGroupItem as Component),
      ),
    choose: click('#item-two'),
    expected: ['two'],
  },
  {
    name: 'GhostTabs',
    render: (model) =>
      h(GhostTabs as Component, bind(model), () =>
        h(GhostTabsList, { 'aria-label': 'Step' }, () =>
          pair(GhostTabsTrigger as Component),
        ),
      ),
    choose: click('#item-two'),
    expected: 'two',
  },
  {
    name: 'GhostGantt, expanded',
    render: (model) =>
      h(GhostGantt as Component, {
        ...bind(model, 'expanded'),
        range: { start: day(1), finish: day(30) },
        tasks: [
          { id: 'release', title: 'Release', schedule: span(1, 10) },
          {
            id: 'build',
            parentId: 'release',
            title: 'Build',
            schedule: span(1, 5),
          },
        ],
        dependencies: [],
        'aria-label': 'Release plan',
      }),
    // Every group starts expanded, so the first choice collapses one.
    choose: click('[data-part="toggle"]'),
    expected: [],
  },
]

const day = (date: number) => new CalendarDate(2026, 6, date)
const span = (start: number, finish: number) => ({
  kind: 'span',
  start: day(start),
  finish: day(finish),
})

describe('an empty v-model', () => {
  let wrapper: VueWrapper | undefined
  let warn: MockInstance<typeof console.warn>

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    warn.mockRestore()
  })

  function mountCase(entry: Case): Ref<Model> {
    const model = ref<Model>()
    wrapper = mount(() => entry.render(model), { attachTo: document.body })
    return model
  }

  it.each(CASES)('logs nothing on the first pick: $name', async (entry) => {
    const model = mountCase(entry)
    if (!wrapper) throw new Error('Not mounted')
    await entry.choose(wrapper)
    expect(model.value).toEqual(entry.expected)
    expect(warn).not.toHaveBeenCalled()
  })

  it.each(CASES)(
    'logs GHOST001 once for a value set unprompted: $name',
    async (entry) => {
      const model = mountCase(entry)
      model.value = entry.expected
      await flushPromises()
      expect(warn).toHaveBeenCalledTimes(1)
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('GHOST001'))
    },
  )
})
