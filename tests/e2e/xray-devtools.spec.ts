import { expect, test, type Page } from '@playwright/test'

import type { GhostXray } from '../../packages/vue/src/xray'
import { serveSourceApp, type XrayApp } from '../support/xray-app'

/*
 * The "GhostVue" group in Vue DevTools (docs/plans/x-ray.md#devtools). The
 * page runs the code that DevTools itself runs in a page and asks it what its
 * window asks when a component is selected. The window is not part of this.
 */

/** As the DevTools do: before Vue, and idle until somebody opens them. */
const DEVTOOLS = `import { devtools, devtoolsAppRecords, initDevTools, toggleHighPerfMode } from '@vue/devtools-kit'

initDevTools()
const { api } = devtools.ctx
const record = (app) => devtoolsAppRecords.value.find((record) => record.app === app)

Object.assign(window, {
  setDevtoolsOpen: (open) => toggleHighPerfMode(!open),
  /**
   * What the state panel shows for the component of an element: the innermost
   * one with that name, or the themed one that the page wrote around it.
   */
  async inspect(testId, name, themed = false) {
    const element = document.querySelector('[data-testid="' + testId + '"]')
    let instance = element.__vueParentComponent
    while ((instance.type.__name ?? instance.type.name) !== name) instance = instance.parent
    if (themed) instance = instance.parent
    const { id } = record(instance.appContext.app)
    await api.toggleApp(id)
    await api.getInspectorTree({ inspectorId: 'components', filter: '' })
    const { state } = await api.getInspectorState({
      inspectorId: 'components',
      nodeId: id + ':' + (instance === instance.root ? 'root' : instance.uid),
    })
    return state.filter(({ type }) => type === 'GhostVue')
  },
})
`

const PAGE = `<script setup lang="ts">
import { GhostButton, GhostCheckbox, GhostCheckboxGroup, GhostDialog, GhostDialogContent, GhostDialogTitle } from '@ghostvue/themes'
defineProps<{ id: string }>()
</script>

<template>
  <section :data-ghost-theme="id === 'one' ? 'vibrant' : undefined">
    <GhostButton :data-testid="id + '-save'">Save</GhostButton>
    <GhostCheckboxGroup aria-label="Days">
      <GhostCheckbox :data-testid="id + '-day'" value="mon" form="other" aria-label="Monday" />
    </GhostCheckboxGroup>
    <ul>
      <li v-for="n in 3" :key="n" class="row" data-part="row" :data-state="'row ' + n" :data-testid="id + '-row-' + n" />
    </ul>
    <GhostDialog :modal="false" :open="id === 'one'">
      <GhostDialogContent :data-testid="id + '-dialog'">
        <GhostDialogTitle>Edit</GhostDialogTitle>
      </GhostDialogContent>
    </GhostDialog>
  </section>
</template>

<style>
.row { color: var(--ghost-not-there); inset: var(--ghost-hook, auto); margin: var(--ghost-space-gap-sm); }
</style>
`

const MAIN = `import './devtools'
import '@ghostvue/themes/default.css'
import '@ghostvue/themes/vibrant.css'
import { connectGhostDevtools } from '@ghostvue/vue/devtools'
import { startGhostXray } from '@ghostvue/vue/xray'
import { createApp } from 'vue'
import Page from './Page.vue'

document.querySelector('#one')?.classList.add('ghost-theme')
const [one, two, three] = ['one', 'two', 'three'].map((id) => createApp(Page, { id }))
// For the application that DevTools shows first, it runs the setup now and again
// when somebody opens it.
one.mount('#one')
connectGhostDevtools(one)
connectGhostDevtools(two)
two.mount('#two')
three.mount('#three')
startGhostXray()
Object.assign(window, { reconnect: () => connectGhostDevtools(one) })
`

const HTML = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><title>DevTools</title><link rel="icon" href="data:," /></head>
  <body>
    <div id="one"></div><div id="two"></div><div id="three"></div>
    <script type="module" src="./main.ts"></script>
  </body>
</html>
`

interface GroupEntry {
  key: string
  value: unknown
  editable: boolean
}

declare global {
  interface Window {
    __GHOST_XRAY__?: GhostXray
    setDevtoolsOpen: (open: boolean) => void
    inspect: (
      testId: string,
      name: string,
      themed?: boolean,
    ) => Promise<GroupEntry[]>
    reconnect: () => void
  }
}

let app: XrayApp

test.describe.configure({ mode: 'default' })

test.beforeAll(async () => {
  test.setTimeout(120_000)
  app = await serveSourceApp({
    'devtools.ts': `// @ts-nocheck\n${DEVTOOLS}`,
    'Page.vue': PAGE,
    'main.ts': MAIN,
    'index.html': HTML,
  })
})

test.afterAll(() => app.close())

async function open(page: Page): Promise<void> {
  await page.goto(app.url)
  await expect(page.getByTestId('three-save')).toBeVisible()
  await page.evaluate(() => {
    window.setDevtoolsOpen(true)
  })
}

const keysOf = (page: Page, testId: string, name: string) =>
  page.evaluate(
    async ([testId = '', name = '']) =>
      (await window.inspect(testId, name)).map(({ key }) => key),
    [testId, name],
  )

test('shows the same as X-Ray @cross-browser', async ({ page }) => {
  await open(page)
  const compare = (testId: string, name: string) =>
    page.evaluate(
      async ([testId = '', name = '']) => {
        const element = document.querySelector(`[data-testid="${testId}"]`)
        const part = element && window.__GHOST_XRAY__?.describe(element)
        const [entry, warnings, ...others] = await window.inspect(testId, name)
        if (!part || !entry) throw new Error(`Nothing for ${testId}.`)
        const {
          element: shown,
          tokens,
          rules,
          ...rest
        } = entry.value as {
          element: Element
          tokens: Record<string, string>
          rules: Record<string, string[]>
        }
        const list = (value: readonly { code: string }[] = []) =>
          value.map(({ code }) => code)
        return {
          key: entry.key,
          others: others.length,
          isSameElement: shown === element,
          group: {
            ...rest,
            tokens: Object.entries(rules).flatMap(([name, rules]) =>
              rules.map((rule) => [name, tokens[name], rule].join(' | ')),
            ),
            warnings: list(warnings?.value as { code: string }[] | undefined),
          },
          xray: {
            states: part.states,
            aria: part.aria,
            tokens: part.tokens.map(({ name, value, rule, hasFallback }) =>
              [name, value ?? (hasFallback ? 'not set' : 'missing'), rule].join(
                ' | ',
              ),
            ),
            warnings: list(part.diagnostics),
          },
        }
      },
      [testId, name],
    )

  const button = await compare('one-save', 'GhostButton')
  expect(button).toMatchObject({
    key: 'button · root',
    isSameElement: true,
    others: 0,
  })
  expect(button.group).toEqual(button.xray)
  expect(button.xray.tokens.length).toBeGreaterThan(10)

  const checkbox = await compare('one-day', 'GhostCheckbox')
  expect(checkbox.group).toEqual(checkbox.xray)
  expect(checkbox.group.warnings).toEqual(['GHOST015'])

  // The page wrote the themed button, which puts a scope around the other one.
  const themed = await page.evaluate(async () => {
    const group = async (themed: boolean) =>
      JSON.stringify(await window.inspect('two-save', 'GhostButton', themed))
    return { is: await group(true), expected: await group(false) }
  })
  expect(themed.is).toContain('button · root')
  expect(themed.is).toBe(themed.expected)

  // Teleported out of the component in the page, not in Vue.
  const dialog = await compare('one-dialog', 'GhostDialogContent')
  expect(dialog.key).toBe('dialog · content')
  expect(dialog.group).toEqual(dialog.xray)
})

test('describes a repeated part once and tells an unset token from a missing one', async ({
  page,
}) => {
  await open(page)
  const [row, ...others] = await page.evaluate(async () =>
    (await window.inspect('one-row-1', 'Page')).map(
      ({ key, value, editable }) => {
        const { count, states, tokens } = value as {
          count: number
          states: Record<string, string>
          tokens: Record<string, string>
        }
        return {
          ...{ key, editable, count, state: states['data-state'] },
          missing: tokens['--ghost-not-there'],
          notSet: tokens['--ghost-hook'],
        }
      },
    ),
  )
  expect(row).toEqual({
    key: 'row',
    editable: false,
    count: 3,
    state: 'row 1',
    missing: 'missing',
    notSet: 'not set',
  })
  expect(others).toEqual([])
})

test('belongs to one application and is added once', async ({ page }) => {
  await open(page)
  const both = async () => [
    await keysOf(page, 'one-day', 'GhostCheckbox'),
    await keysOf(page, 'two-day', 'GhostCheckbox'),
  ]
  const once = ['checkbox · root', 'warnings']
  expect(await both()).toEqual([once, once])

  // The third application is not connected.
  expect(await keysOf(page, 'three-day', 'GhostCheckbox')).toEqual([])

  expect(await keysOf(page, 'one-day', 'GhostCheckbox')).toEqual(once)
  await page.evaluate(() => {
    window.setDevtoolsOpen(false)
    window.setDevtoolsOpen(true)
    window.reconnect()
  })
  expect(await both()).toEqual([once, once])
})
