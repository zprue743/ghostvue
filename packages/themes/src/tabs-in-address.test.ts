import { flushPromises, mount } from '@vue/test-utils'
import { computed, defineComponent, h } from 'vue'
import {
  createMemoryHistory,
  createRouter,
  useRoute,
  useRouter,
} from 'vue-router'
import { expect, it } from 'vitest'

import {
  GhostTabs,
  GhostTabsContent,
  GhostTabsList,
  GhostTabsTrigger,
} from './index'

/*
 * The "Tabs in the address" recipe of docs/components/tabs.md with the real Vue
 * Router. The example has a small router of its own, so it can't show this.
 */

const values = ['overview', 'usage', 'audit']

const known = (value: unknown): string | undefined =>
  values.find((name) => name === value && name !== 'audit')

const Report = defineComponent({
  setup() {
    const route = useRoute()
    const router = useRouter()
    const tab = computed({
      get: (): string => known(route.query['tab']) ?? 'overview',
      set: (value: string) =>
        void router.push({ query: { ...route.query, tab: value } }),
    })
    return () =>
      h(
        GhostTabs,
        {
          modelValue: tab.value,
          activationMode: 'manual',
          'onUpdate:modelValue': (value: string) => {
            tab.value = value
          },
        },
        () => [
          h(GhostTabsList, { 'aria-label': 'Report' }, () =>
            values.map((value) =>
              h(
                GhostTabsTrigger,
                { value, id: value, disabled: value === 'audit' },
                () => value,
              ),
            ),
          ),
          values.map((value) =>
            h(GhostTabsContent, { value, lazy: true }, () => `${value} panel`),
          ),
        ],
      )
  },
})

async function visit(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/reports', component: Report }],
  })
  await router.push(path)
  const wrapper = mount(Report, { global: { plugins: [router] } })
  return {
    router,
    click: async (id: string) => {
      await wrapper.get(`#${id}`).trigger('click')
      await flushPromises()
    },
    go: async (delta: number) => {
      router.go(delta)
      await flushPromises()
    },
    state: () => [
      router.currentRoute.value.fullPath,
      wrapper.get('[aria-selected="true"]').text(),
      wrapper.get('[role="tabpanel"]:not([hidden])').text(),
    ],
  }
}

it('follows Back and Forward with one history entry for each opened tab', async () => {
  const { click, go, state } = await visit('/reports?month=june')
  expect(state()).toEqual(['/reports?month=june', 'overview', 'overview panel'])
  await click('usage')
  await click('usage')
  const usage = ['/reports?month=june&tab=usage', 'usage', 'usage panel']
  expect(state()).toEqual(usage)
  await go(-1)
  expect(state()).toEqual(['/reports?month=june', 'overview', 'overview panel'])
  await go(1)
  expect(state()).toEqual(usage)
})

it.each([
  ['usage', 'usage'],
  ['removed', 'overview'],
  ['audit', 'overview'],
  ['usage&tab=audit', 'overview'],
])('opens a link with tab=%s on %s', async (query, selected) => {
  const { state } = await visit(`/reports?tab=${query}`)
  expect(state().slice(1)).toEqual([selected, `${selected} panel`])
})
