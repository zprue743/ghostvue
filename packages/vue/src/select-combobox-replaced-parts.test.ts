import { flushPromises, mount } from '@vue/test-utils'
import { defineComponent, ref } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'

import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostComboboxOption from './GhostComboboxOption.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'

// Templates rather than `h()`: see `replaced-parts.test.ts`.

type Step = 'old' | 'new' | 'none'

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
})

async function mountParts(template: string) {
  const step = ref<Step>('old')
  wrapper = mount(
    defineComponent({
      components: {
        GhostCombobox,
        GhostComboboxContent,
        GhostComboboxInput,
        GhostComboboxOption,
        GhostSelect,
        GhostSelectContent,
        GhostSelectOption,
        GhostSelectTrigger,
      },
      setup: () => ({ step }),
      template,
    }),
    { attachTo: document.body },
  )
  await flushPromises()
  return async (next: Step) => {
    step.value = next
    await flushPromises()
  }
}

function get(selector: string): HTMLElement {
  const element = document.querySelector(selector)
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Expected an element matching ${selector}`)
  }
  return element
}

const roots = [
  {
    root: 'GhostSelect',
    control: '<GhostSelectTrigger aria-label="Fruit" />',
  },
  {
    root: 'GhostCombobox',
    control: '<GhostComboboxInput aria-label="Fruit" />',
  },
]

describe.each(roots)('$root content replaced while open', (testCase) => {
  const { root, control } = testCase
  const option = `<${root}Option value="a">Apple</${root}Option>`

  function expectControlsList(): void {
    const id = get('[role="combobox"]').getAttribute('aria-controls')
    expect(id).toBeTruthy()
    expect(get('[data-part="listbox"]').id).toBe(id)
  }

  it('keeps a custom content id when its key changes', async () => {
    const show = await mountParts(
      `<${root} default-open>${control}<${root}Content v-if="step !== 'none'" :key="step" id="mine">${option}</${root}Content></${root}>`,
    )
    expectControlsList()
    await show('new')
    expect(get('[data-part="content"]').id).toBe('mine')
    expectControlsList()

    await show('none')
    expect(get('[role="combobox"]').getAttribute('aria-controls')).not.toMatch(
      /^mine/,
    )
  })

  it('follows a replacement placed before the old content', async () => {
    const show = await mountParts(
      `<${root} default-open>${control}` +
        `<${root}Content v-if="step === 'new'" id="next">${option}</${root}Content>` +
        `<${root}Content v-if="step === 'old'" id="mine">${option}</${root}Content>` +
        `</${root}>`,
    )
    await show('new')
    expect(get('[data-part="content"]').id).toBe('next')
    expectControlsList()
    await show('old')
    expectControlsList()
  })
})
