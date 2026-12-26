import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import type { Page } from '@playwright/test'
import ts from 'typescript'

import type { startThemeTransition as StartThemeTransition } from '../../packages/themes/src/start-theme-transition'
import {
  expect,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * `startThemeTransition` in real browsers, whose view transitions skip, stall
 * and overlap in ways a fake does not, and the switching guide
 * (docs/themes/switching.md): its script runs exactly as printed.
 */
const origin = 'http://theme-switching.test'

type Helper = typeof StartThemeTransition
type HelperWindow = Window & { startThemeTransition: Helper }

/** Unhandled errors and rejections of the page, such as a skipped transition. */
function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

async function openHelperPage(page: Page): Promise<void> {
  const source = await readFile(
    resolve(process.cwd(), 'packages/themes/src/start-theme-transition.ts'),
    'utf8',
  )
  const script = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><title>Switch</title>
        <main id="a">A</main><aside id="b">B</aside>
        <script type="module">${script}
        window.startThemeTransition = startThemeTransition</script>`,
    }),
  )
  await page.goto(origin)
  await page.waitForFunction(() => 'startThemeTransition' in window)
}

const attributes = (page: Page, selector: string) =>
  page.locator(selector).evaluate((element) =>
    Object.fromEntries(
      element
        .getAttributeNames()
        .filter((name) => name.startsWith('data-ghost-'))
        .map((name) => [name, element.getAttribute(name)]),
    ),
  )

test('quick theme requests end on the newest values without errors @cross-browser', async ({
  page,
}) => {
  const errors = collectErrors(page)
  await openHelperPage(page)

  // Three calls in one task.
  await page.evaluate(async () => {
    const { startThemeTransition: start } = window as unknown as HelperWindow
    const root = document.documentElement
    await Promise.all([
      start(root, { theme: 'calm', mode: 'light' }),
      start(root, 'dark'),
      start(root, 'light'),
    ])
  })
  expect(await attributes(page, 'html')).toEqual({
    'data-ghost-theme': 'calm',
    'data-ghost-mode': 'light',
  })

  // One call per frame, on two elements, some before the first update ran.
  await page.evaluate(async () => {
    const { startThemeTransition: start } = window as unknown as HelperWindow
    const [a, b] = ['a', 'b'].map((id) => document.getElementById(id))
    if (!a || !b) throw new Error('Missing elements')
    const frame = () =>
      new Promise((done) => {
        requestAnimationFrame(done)
      })
    const calls: Promise<void>[] = []
    for (const [element, target] of [
      [a, { mode: 'dark', density: 'compact' }],
      [b, { theme: 'mono' }],
      [a, { mode: 'light', theme: 'vibrant' }],
      [b, { theme: null, mode: 'dark' }],
      [a, { density: 'spacious' }],
    ] as const) {
      calls.push(start(element, target))
      await frame()
    }
    await Promise.all(calls)
  })
  expect(await attributes(page, '#a')).toEqual({
    'data-ghost-mode': 'light',
    'data-ghost-density': 'spacious',
    'data-ghost-theme': 'vibrant',
  })
  expect(await attributes(page, '#b')).toEqual({ 'data-ghost-mode': 'dark' })

  // The app starts a view transition of its own, which skips the crossfade.
  await page.evaluate(async () => {
    const { startThemeTransition: start } = window as unknown as HelperWindow
    const change = start(document.documentElement, 'dark')
    if (typeof document.startViewTransition === 'function') {
      await document.startViewTransition(() => undefined).finished
    }
    await change
  })
  expect((await attributes(page, 'html'))['data-ghost-mode']).toBe('dark')
  expect(errors).toEqual([])
})

const stored = [
  {
    name: 'a full choice',
    value: '{"theme":"calm","mode":"dark","density":"compact"}',
    expected: {
      'data-ghost-theme': 'calm',
      'data-ghost-mode': 'dark',
      'data-ghost-density': 'compact',
    },
  },
  {
    name: 'an unknown palette and no fixed mode',
    value: '{"theme":"retired","mode":"auto","density":"spacious"}',
    expected: { 'data-ghost-density': 'spacious' },
  },
  { name: 'a value that is not JSON', value: 'dark', expected: {} },
  { name: 'nothing', value: null, expected: {} },
]

for (const { name, value, expected } of stored) {
  test(`the guide's script restores ${name} before the first paint`, async ({
    page,
  }) => {
    const guide = await readFile(
      resolve(process.cwd(), 'docs/themes/switching.md'),
      'utf8',
    )
    const script = /```html\n(<script>[\s\S]*?<\/script>)\n```/.exec(guide)?.[1]
    expect(script).toBeDefined()
    const errors = collectErrors(page)
    await page.addInitScript((entry) => {
      if (entry !== null) localStorage.setItem('appearance', entry)
    }, value)
    // The second script stands in for the app. It runs before the body exists.
    await page.route(`${origin}/**`, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html class="ghost-theme"><head><title>App</title>${script ?? ''}
          <script>window.early = document.documentElement.outerHTML.split('>')[0]
          window.painted = document.body !== null</script></head><body>App</body></html>`,
      }),
    )
    await page.goto(origin)

    const early = await page.evaluate(() => {
      const seen = window as unknown as { early: string; painted: boolean }
      const host = new DOMParser().parseFromString(
        `${seen.early}></html>`,
        'text/html',
      ).documentElement
      return {
        painted: seen.painted,
        attributes: Object.fromEntries(
          host
            .getAttributeNames()
            .filter((key) => key.startsWith('data-ghost-'))
            .map((key) => [key, host.getAttribute(key)]),
        ),
      }
    })
    expect(early).toEqual({ painted: false, attributes: expected })
    expect(errors).toEqual([])
  })
}

test('the theme settings example applies, remembers and resets a choice', async ({
  page,
  playgroundUrl,
}) => {
  const id = 'segmented-control/theme-settings'
  // A visit restores the choice without a crossfade of the page.
  await page.addInitScript(() => {
    const counter = window as unknown as { crossfades: number }
    counter.crossfades = 0
    const start = document.startViewTransition.bind(document)
    document.startViewTransition = (update) => {
      counter.crossfades += 1
      return start(update)
    }
  })
  const crossfades = () =>
    page.evaluate(
      () => (window as unknown as { crossfades: number }).crossfades,
    )
  await waitForExamplePreview(page, playgroundUrl, id)
  const card = page.getByRole('region', { name: 'Appearance' })
  const read = () =>
    card.evaluate((element) => [
      element.getAttribute('data-ghost-theme'),
      element.getAttribute('data-ghost-mode'),
      element.getAttribute('data-ghost-density'),
    ])
  const pick = (group: string, option: string) =>
    card
      .getByRole('group', { name: group })
      .getByText(option, { exact: true })
      .click()

  await expect.poll(read).toEqual(['default', null, null])
  expect(await crossfades()).toBe(0)
  await pick('Palette', 'Calm')
  await pick('Mode', 'Dark')
  await pick('Density', 'Compact')
  await expect.poll(read).toEqual(['calm', 'dark', 'compact'])
  await pick('Mode', 'System')
  await expect.poll(read).toEqual(['calm', null, 'compact'])

  await waitForExamplePreview(page, playgroundUrl, id)
  await expect.poll(read).toEqual(['calm', null, 'compact'])
  expect(await crossfades()).toBe(0)

  await card.getByRole('button', { name: 'Reset' }).click()
  await expect.poll(read).toEqual(['default', null, null])
  expect(await crossfades()).toBe(1)
})
