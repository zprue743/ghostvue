import { mount } from '@vue/test-utils'
import { defineComponent, inject, nextTick, onMounted, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ghostSelectContextKey, type GhostSelectContext } from './ghost-select'
import GhostCombobox from './GhostCombobox.vue'
import GhostComboboxContent from './GhostComboboxContent.vue'
import GhostComboboxEmpty from './GhostComboboxEmpty.vue'
import GhostComboboxInput from './GhostComboboxInput.vue'
import GhostComboboxOption from './GhostComboboxOption.vue'
import GhostCommandPalette from './GhostCommandPalette.vue'
import GhostCommandPaletteContent from './GhostCommandPaletteContent.vue'
import GhostCommandPaletteEmpty from './GhostCommandPaletteEmpty.vue'
import GhostCommandPaletteInput from './GhostCommandPaletteInput.vue'
import GhostCommandPaletteItem from './GhostCommandPaletteItem.vue'
import GhostCommandPaletteList from './GhostCommandPaletteList.vue'
import GhostSelect from './GhostSelect.vue'
import GhostSelectContent from './GhostSelectContent.vue'
import GhostSelectOption from './GhostSelectOption.vue'
import GhostSelectTrigger from './GhostSelectTrigger.vue'

/*
 * Options register one tick after they mount. A parent that replaces its list in
 * its own `onMounted`, for example from local storage, unmounts the first options
 * before that tick. They must not register afterwards: nothing would ever remove
 * them, and the keyboard could choose an option that is not on the page.
 */

const choose = vi.fn<(value: unknown) => void>()

const comboboxTemplate = `
  <GhostCombobox default-open @update:model-value="choose">
    <GhostComboboxInput aria-label="Item" />
    <GhostComboboxContent :portal="false">
      <GhostComboboxOption v-for="item in items" :key="item" :value="item">
        {{ item }}
      </GhostComboboxOption>
      <GhostComboboxEmpty>Nothing here</GhostComboboxEmpty>
    </GhostComboboxContent>
  </GhostCombobox>`

const paletteTemplate = `
  <GhostCommandPalette default-open @command="choose($event.id)">
    <GhostCommandPaletteContent :portal="false" aria-label="Commands">
      <GhostCommandPaletteInput />
      <GhostCommandPaletteList>
        <GhostCommandPaletteItem v-for="item in items" :id="item" :key="item">
          {{ item }}
        </GhostCommandPaletteItem>
        <GhostCommandPaletteEmpty>Nothing here</GhostCommandPaletteEmpty>
      </GhostCommandPaletteList>
    </GhostCommandPaletteContent>
  </GhostCommandPalette>`

const selectTemplate = `
  <GhostSelect>
    <ContextProbe />
    <GhostSelectTrigger aria-label="Item" />
    <GhostSelectContent :portal="false">
      <GhostSelectOption v-for="item in items" :key="item" :value="item">
        {{ item }}
      </GhostSelectOption>
    </GhostSelectContent>
  </GhostSelect>`

/** Reads the select's registry: a leftover option there has no visible effect. */
let selectContext: GhostSelectContext | undefined
const ContextProbe = defineComponent({
  setup() {
    selectContext = inject(ghostSelectContextKey)
    return () => null
  },
})

let wrapper: ReturnType<typeof mount> | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  choose.mockClear()
})

async function settle(): Promise<void> {
  for (let i = 0; i < 8; i++) {
    await nextTick()
  }
}

/** Mounts `template` with one old item that `onMounted` replaces with `next`. */
async function mountReplaced(template: string, next: string[]) {
  const mounted = mount(
    defineComponent({
      components: {
        ContextProbe,
        GhostCombobox,
        GhostComboboxContent,
        GhostComboboxEmpty,
        GhostComboboxInput,
        GhostComboboxOption,
        GhostCommandPalette,
        GhostCommandPaletteContent,
        GhostCommandPaletteEmpty,
        GhostCommandPaletteInput,
        GhostCommandPaletteItem,
        GhostCommandPaletteList,
        GhostSelect,
        GhostSelectContent,
        GhostSelectOption,
        GhostSelectTrigger,
      },
      setup() {
        const items = ref(['Old'])
        onMounted(() => {
          items.value = next
        })
        return { items, choose }
      },
      template,
    }),
    { attachTo: document.body },
  )
  wrapper = mounted
  await settle()
  return mounted
}

async function press(element: Element, key: string): Promise<void> {
  element.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  )
  await settle()
}

describe.each([
  ['GhostCombobox', comboboxTemplate],
  ['GhostCommandPalette', paletteTemplate],
])('%s items replaced while mounting', (_name, template) => {
  it('counts, highlights and chooses only the items on the page', async () => {
    const mounted = await mountReplaced(template, ['New'])
    const input = mounted.get('[role="combobox"]')

    expect(mounted.get('[data-part="announcer"]').text()).toBe(
      '1 results available',
    )
    // From no highlight, ArrowUp goes to the last item, where the old one was.
    await press(input.element, 'ArrowUp')
    expect(input.attributes('aria-activedescendant')).toBe(
      mounted.get('[role="option"]').attributes('id'),
    )
    await press(input.element, 'Enter')
    expect(choose.mock.calls).toEqual([['New']])
  })

  it('shows the empty message when no item is left', async () => {
    const mounted = await mountReplaced(template, [])

    // `v-show` on the part itself: the list around it stays invisible until it
    // is positioned, which jsdom does later.
    expect(
      mounted.get<HTMLElement>('[data-part="empty"]').element.style.display,
    ).toBe('')
    const input = mounted.get('[role="combobox"]')
    await press(input.element, 'ArrowUp')
    await press(input.element, 'Enter')
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    expect(choose).not.toHaveBeenCalled()
  })
})

describe('GhostSelect options replaced while mounting', () => {
  it('registers only the options on the page', async () => {
    await mountReplaced(selectTemplate, ['New'])

    expect(selectContext?.optionOrder.value).toEqual(['New'])
  })
})
