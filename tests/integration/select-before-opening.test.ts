/** @vitest-environment jsdom */

import { flushPromises, mount } from '@vue/test-utils'
import {
  defineComponent,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  type Component,
} from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as themed from '../../packages/themes/src/index'
import * as headless from '../../packages/vue/src/index'
import { waitForFormResetDeferral } from '../../packages/vue/src/form-reset'
import { expectSsrHydration } from '../support/ssr-hydration'

/*
 * `getLabel` on GhostSelect and `lazy` on GhostSelectContent, from both
 * packages. The rules are in docs/components/select-spec.md#lazy-options-amendment.
 * Focus, size and position of the first opening need a browser:
 * tests/e2e/select-first-opening.spec.ts.
 */

const repos = [
  { id: '6f1c2b7e', name: 'api-server' },
  { id: '91d04a55', name: 'billing-jobs' },
  { id: 'c3e8d610', name: 'web-client' },
]

const created: string[] = []

/** Option content that records its life. */
const Probe = defineComponent({
  props: { name: { type: String, required: true } },
  setup(props) {
    onMounted(() => created.push(`+${props.name}`))
    onUnmounted(() => created.push(`-${props.name}`))
  },
  template: `<span>{{ name }}</span>`,
})

interface State {
  value: string | string[] | undefined
  lazy: boolean
  open: boolean | undefined
  getLabel: ((value: string) => string | undefined) | undefined
}

const packages = [
  ['@ghostvue/vue', headless],
  ['@ghostvue/themes', themed],
] as const

function repoSelect(
  parts: (typeof packages)[number][1],
  initial: Partial<State> = {},
  rootProps = '',
  valueSlot = '',
) {
  const names = ref(new Map(repos.map((repo) => [repo.id, repo.name])))
  const getLabel = vi.fn((id: string) => names.value.get(id))
  const state: State = reactive({
    value: '91d04a55',
    lazy: true,
    open: undefined,
    getLabel,
    ...initial,
  })
  const component = defineComponent({
    components: { ...(parts as unknown as Record<string, Component>), Probe },
    setup: () => ({ state, repos }),
    template: `<form><GhostSelect v-model="state.value" name="repo" :get-label="state.getLabel" ${rootProps}>
      <GhostSelectTrigger aria-label="Repository"><GhostSelectValue>${valueSlot}</GhostSelectValue></GhostSelectTrigger>
      <GhostSelectContent :portal="false" :lazy="state.lazy">
        <GhostSelectGroup>
          <GhostSelectLabel>Repositories</GhostSelectLabel>
          <GhostSelectOption v-for="repo in repos" :key="repo.id" :value="repo.id">
            <Probe :name="repo.name" />
          </GhostSelectOption>
        </GhostSelectGroup>
      </GhostSelectContent>
    </GhostSelect></form>`,
  })
  return { component, state, names, getLabel }
}

const wrappers: { unmount: () => void }[] = []

beforeEach(() => {
  created.length = 0
})

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount()
  vi.restoreAllMocks()
})

async function render(component: Component) {
  const wrapper = mount(component, { attachTo: document.body })
  wrappers.push(wrapper)
  await flushPromises()
  return {
    wrapper,
    trigger: wrapper.get<HTMLElement>('[role="combobox"]'),
    options: () => wrapper.findAll<HTMLElement>('[role="option"]'),
  }
}

const ALL = repos.map((repo) => `+${repo.name}`)

describe.each(packages)(
  'a select before its first opening, %s',
  (_n, parts) => {
    it.each([
      ['one value', '', '91d04a55', 'billing-jobs'],
      [
        'several values',
        'multiple',
        ['c3e8d610', '6f1c2b7e'],
        'web-client, api-server',
      ],
    ])(
      'renders the label and no option on the server, and hydrates: %s',
      async (_case, rootProps, value, text) => {
        const { component, getLabel } = repoSelect(parts, { value }, rootProps)
        const count = [value].flat().length
        await expectSsrHydration(component, {
          assertServerHtml: (html) => {
            const page = new DOMParser().parseFromString(html, 'text/html')
            const trigger = page.querySelector('[role="combobox"]')
            expect(trigger?.textContent).toBe(text)
            expect(page.querySelector('[role="option"]')).toBeNull()
            expect(page.querySelector('[role="group"]')).toBeNull()
            // The list itself is there, so the trigger names an element.
            const listId = trigger?.getAttribute('aria-controls') ?? ''
            expect(page.getElementById(listId)?.getAttribute('role')).toBe(
              'listbox',
            )
            // Once for each chosen value, and never for another option.
            expect(getLabel.mock.calls).toEqual(
              [value].flat().map((id) => [id]),
            )
            getLabel.mockClear()
          },
          assertHydrated: async (container) => {
            await flushPromises()
            const trigger = container.querySelector('[role="combobox"]')
            expect(trigger?.textContent).toBe(text)
            expect(container.querySelector('[role="option"]')).toBeNull()
            expect(getLabel).toHaveBeenCalledTimes(count)
          },
        })
      },
    )

    it('renders the options of a lazy list that starts open on the server', async () => {
      const { component } = repoSelect(parts, {}, 'default-open')
      await expectSsrHydration(component, {
        assertServerHtml: (html) => {
          expect(html.match(/role="option"/g)).toHaveLength(repos.length)
        },
      })
    })

    it('renders every option on the server without lazy', async () => {
      const { component } = repoSelect(parts, { lazy: false })
      await expectSsrHydration(component, {
        assertServerHtml: (html) => {
          expect(html.match(/role="option"/g)).toHaveLength(repos.length)
          expect(html).toContain('billing-jobs')
        },
      })
    })

    it('creates the options in the update that opens the list, and keeps them', async () => {
      const { component } = repoSelect(parts)
      const { trigger, options } = await render(component)
      expect(created).toEqual([])
      expect(options()).toHaveLength(0)

      // One update: there is no frame with an empty list.
      await trigger.trigger('click')
      expect(created).toEqual(ALL)
      expect(trigger.attributes('aria-expanded')).toBe('true')

      for (let round = 0; round < 2; round++) {
        await trigger.trigger('click')
        await flushPromises()
        expect(options()).toHaveLength(repos.length)
      }
      expect(created).toEqual(ALL)
    })

    it('creates the options when the app opens the list', async () => {
      const { component, state } = repoSelect(
        parts,
        { open: false },
        ':open="state.open"',
      )
      const { trigger } = await render(component)
      // A request to open that the app refuses creates nothing.
      await trigger.trigger('click')
      await flushPromises()
      expect(created).toEqual([])
      state.open = true
      await nextTick()
      expect(created).toEqual(ALL)
    })

    it('destroys nothing when lazy goes on, and creates the options when it goes off', async () => {
      const first = repoSelect(parts, { lazy: false })
      await render(first.component)
      first.state.lazy = true
      await nextTick()
      expect(created).toEqual(ALL)

      created.length = 0
      const second = repoSelect(parts)
      await render(second.component)
      expect(created).toEqual([])
      second.state.lazy = false
      await nextTick()
      expect(created).toEqual(ALL)
    })

    it.each([
      ['ArrowDown', '91d04a55', 'billing-jobs'],
      ['ArrowUp', '91d04a55', 'billing-jobs'],
      ['Enter', '91d04a55', 'billing-jobs'],
      [' ', '91d04a55', 'billing-jobs'],
      ['ArrowDown', undefined, 'api-server'],
      ['ArrowUp', undefined, 'web-client'],
    ])(
      'opens with "%s" on the same option as without lazy, value %s',
      async (key, value, name) => {
        for (const lazy of [false, true]) {
          const { component } = repoSelect(parts, { lazy, value })
          const { wrapper, trigger } = await render(component)
          trigger.element.focus()
          await trigger.trigger('keydown', { key })
          await flushPromises()
          expect(document.activeElement?.textContent).toBe(name)

          // A letter right after that moves in the list.
          const list = wrapper.get('[role="listbox"]')
          await list.trigger('keydown', { key: 'a' })
          expect(document.activeElement?.textContent).toBe('api-server')
          await list.trigger('keydown', { key: 'Enter' })
          await flushPromises()
          expect(trigger.text()).toBe('api-server')
          expect(document.activeElement).toBe(trigger.element)
        }
      },
    )

    it('skips a disabled first option on the first opening', async () => {
      const wrapper = await render(
        defineComponent({
          components: parts as unknown as Record<string, Component>,
          template: `<GhostSelect>
          <GhostSelectTrigger aria-label="Fruit"><GhostSelectValue /></GhostSelectTrigger>
          <GhostSelectContent :portal="false" lazy>
            <GhostSelectOption value="a" disabled>Apple</GhostSelectOption>
            <GhostSelectOption value="b">Banana</GhostSelectOption>
          </GhostSelectContent>
        </GhostSelect>`,
        }),
      )
      await wrapper.trigger.trigger('keydown', { key: 'ArrowDown' })
      await flushPromises()
      expect(document.activeElement?.textContent).toBe('Banana')
    })

    it.each([true, false])(
      'skips a disabled first option in a list without a trigger (lazy %s)',
      async (lazy) => {
        const open = ref(false)
        wrappers.push(
          mount(
            defineComponent({
              components: parts as unknown as Record<string, Component>,
              setup: () => ({ lazy, open }),
              template: `<GhostSelect v-model:open="open">
              <GhostSelectContent :portal="false" :lazy="lazy">
                <GhostSelectOption value="a" disabled>Apple</GhostSelectOption>
                <GhostSelectOption value="b">Banana</GhostSelectOption>
              </GhostSelectContent>
            </GhostSelect>`,
            }),
            { attachTo: document.body },
          ),
        )
        await flushPromises()
        open.value = true
        await flushPromises()
        expect(document.activeElement?.textContent).toBe('Banana')
      },
    )

    it('submits, resets and checks required before the first opening', async () => {
      const { component, state } = repoSelect(
        parts,
        {},
        'required default-value="c3e8d610"',
      )
      const { wrapper, trigger, options } = await render(component)
      const form = wrapper.element as HTMLFormElement
      const sent = () => new FormData(form).getAll('repo')
      expect(sent()).toEqual(['91d04a55'])
      expect(form.checkValidity()).toBe(true)

      form.reset()
      await waitForFormResetDeferral()
      await nextTick()
      expect(sent()).toEqual(['c3e8d610'])
      expect(trigger.text()).toBe('web-client')

      state.value = undefined
      await flushPromises()
      expect(sent()).toEqual([''])
      expect(form.checkValidity()).toBe(false)
      expect(options()).toHaveLength(0)
    })

    it('warns once when the default text shows the value of a list that was never open', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { component, state } = repoSelect(parts, { getLabel: undefined })
      const { trigger } = await render(component)
      expect(trigger.text()).toBe('91d04a55')
      state.value = 'c3e8d610'
      await flushPromises()
      expect(warn).toHaveBeenCalledTimes(1)
      const message = String(warn.mock.calls[0]?.[0])
      expect(message).toContain('GHOST300')
      expect(message).toContain('"91d04a55"')
      expect(message).toContain('getLabel')
      expect(message).toContain('default slot')
    })

    it('warns through a wrapper that forwards a slot nobody filled', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const { component } = repoSelect(
        parts,
        { getLabel: undefined },
        '',
        '<slot name="value" />',
      )
      const { trigger } = await render(component)
      expect(trigger.text()).toBe('91d04a55')
      expect(warn).toHaveBeenCalledTimes(1)
      expect(String(warn.mock.calls[0]?.[0])).toContain('GHOST300')
    })

    it.each<[string, Partial<State>, string, string]>([
      ['a label', {}, '', ''],
      ['a label equal to the value', { getLabel: (value) => value }, '', ''],
      ['the slot', { getLabel: undefined }, '', '{{ "Billing" }}'],
      ['no value', { getLabel: undefined, value: undefined }, '', ''],
      ['options from the start', { getLabel: undefined, lazy: false }, '', ''],
      ['an open list', { getLabel: undefined }, 'default-open', ''],
    ])('does not warn with %s', async (_case, initial, rootProps, slot) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      await render(repoSelect(parts, initial, rootProps, slot).component)
      expect(warn).not.toHaveBeenCalled()
    })
  },
)
