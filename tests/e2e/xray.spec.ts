import { expect, test, type Page } from '@playwright/test'

import type { GhostXray, startGhostXray } from '../../packages/vue/src/xray'
import { serveXrayApp } from '../support/xray-app'

declare global {
  interface Window {
    __GHOST_XRAY__?: GhostXray
    startGhostXray: typeof startGhostXray
    /** Listeners and observers that are active, see `countActive`. */
    activeCount: () => Record<string, number>
  }
}

let app: Awaited<ReturnType<typeof serveXrayApp>>

// One worker for the file, so that the page is built once.
test.describe.configure({ mode: 'default' })

test.beforeAll(async () => {
  test.setTimeout(120_000)
  app = await serveXrayApp()
})

test.afterAll(() => app.close())

async function start(page: Page): Promise<void> {
  await page.goto(app.url)
  await expect(page.getByTestId('save')).toBeVisible()
  await page.evaluate(() => void window.startGhostXray())
}

const overlay = (page: Page) => page.locator('[data-ghost-xray]')
const panel = (page: Page) => overlay(page).locator('.panel')
const labels = (page: Page) => overlay(page).locator('.part .label')

const describePart = (page: Page, testId: string) =>
  page.getByTestId(testId).evaluate((element) => {
    const part = window.__GHOST_XRAY__?.describe(element)
    if (!part) throw new Error('No part here.')
    const { element: described, tokens, ...rest } = part
    return {
      ...rest,
      isSame: described === element,
      tokens: tokens.map((token) => ({
        ...token,
        computed: getComputedStyle(element).getPropertyValue(token.name).trim(),
      })),
    }
  })

test('names every visible part, also in a dialog, a menu and a shadow root @cross-browser', async ({
  page,
}) => {
  await start(page)
  await expect(overlay(page)).toHaveCount(0)
  await page.keyboard.press('Alt+Shift+G')
  await expect(labels(page).getByText('button · root').first()).toBeVisible()
  await expect(labels(page).getByText('body', { exact: true })).toBeVisible()
  await expect(labels(page).getByText('dialog · content')).toHaveCount(0)

  await page.getByTestId('open').click()
  await page.getByTestId('role').click()
  await expect(labels(page).getByText('dialog · content')).toBeVisible()
  await expect(labels(page).getByText('select · option').first()).toBeVisible()

  // The trap and the focused part differ in line and label.
  const trap = overlay(page).locator('.trap')
  const focus = overlay(page).locator('.focus')
  await expect(trap).toHaveText('focus trap')
  await expect(trap).toHaveCSS('outline-style', 'double')
  await expect(focus).toHaveText('focus')
  await expect(focus).toHaveCSS('outline-style', 'solid')
  const isTrap = await page
    .getByTestId('dialog')
    .evaluate((dialog) => window.__GHOST_XRAY__?.focusTrap() === dialog)
  expect(isTrap).toBe(true)

  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(trap).toHaveCount(0)
  await page.keyboard.press('Alt+Shift+G')
  await expect(overlay(page)).toHaveCount(0)
})

test('changes nothing on the page that it shows @cross-browser', async ({
  page,
  context,
}) => {
  await context.route('https://ghostvue.dev/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: 'Warnings' }),
  )
  await start(page)
  await page.getByTestId('open').click()
  await page.getByTestId('role').click()
  await expect(page.getByTestId('roles')).toBeVisible()
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map(({ finished }) => finished)),
  )

  /** Focus, markup and layout of everything on the page. */
  const pageState = () =>
    page.evaluate(() => ({
      focused: document.activeElement?.outerHTML,
      markup: document.body.outerHTML,
      boxes: [document.documentElement, ...document.body.querySelectorAll('*')]
        .map((element) => JSON.stringify(element.getBoundingClientRect()))
        .join('\n'),
      scroll: [scrollX, scrollY, document.documentElement.scrollWidth],
    }))
  const before = await pageState()

  await page.keyboard.press('Alt+Shift+G')
  await expect(panel(page)).toBeVisible()
  expect(await pageState()).toEqual(before)

  // With Shift the panel stays and takes the pointer.
  const link = panel(page).getByRole('link', {
    name: 'GHOST161',
    includeHidden: true,
  })
  const { x, y } = (await link.boundingBox()) ?? { x: 0, y: 0 }
  await page.keyboard.down('Shift')
  await page.mouse.move(x + 4, y + 4, { steps: 5 })
  await page.keyboard.up('Shift')
  const opened = page.waitForEvent('popup')
  await page.mouse.down()
  await page.mouse.up()
  await expect(await opened).toHaveURL(/\/warnings#ghost161$/)
  expect(await pageState()).toEqual(before)

  await page.keyboard.press('Alt+Shift+G')
  await expect(overlay(page)).toHaveCount(0)
  expect(await pageState()).toEqual(before)
})

test('follows the pointer or the keyboard, and stays while Shift is held @cross-browser', async ({
  page,
}) => {
  await start(page)
  await page.keyboard.press('Alt+Shift+G')
  const title = panel(page).locator('h2')
  await page.getByTestId('note').hover()
  await expect(title).toHaveText('note')
  await expect(panel(page)).toContainText('data-state="open"')

  await page.getByTestId('save').focus()
  await expect(title).toHaveText('note')
  await page.keyboard.press('ArrowRight')
  await expect(title).toHaveText('button · root')

  await page.getByTestId('note').hover()
  await expect(title).toHaveText('note')
  await page.keyboard.down('Shift')
  await page.getByTestId('tab').hover()
  await page.evaluate(() => new Promise(requestAnimationFrame))
  await expect(title).toHaveText('note')
  await page.keyboard.up('Shift')
  await page.mouse.move(12, 12)
  await expect(title).toHaveText('button · root')

  // Without Shift it makes room.
  const box = await panel(page).boundingBox()
  if (!box) throw new Error('The panel has no box.')
  await page.mouse.move(box.x + 20, box.y + 20)
  await expect(panel(page)).toHaveAttribute('data-side', 'left')
})

test('shows the tokens that are in use @cross-browser', async ({ page }) => {
  await start(page)
  const [outer, nested, note] = [
    await describePart(page, 'save'),
    await describePart(page, 'nested'),
    await describePart(page, 'note'),
  ]
  for (const part of [outer, nested]) {
    expect(part).toMatchObject({ part: 'root', scope: 'button', isSame: true })
    expect(part.tokens.length).toBeGreaterThan(10)
    for (const { value, computed } of part.tokens) {
      expect(value ?? '').toBe(computed)
    }
  }
  // The theme around the second button has its own values.
  const values = (part: typeof outer) =>
    new Map(part.tokens.map(({ name, value }) => [name, value]))
  const outerValues = values(outer)
  const changed = [...values(nested)].filter(
    ([name, value]) => outerValues.get(name) !== value,
  )
  expect(changed.length).toBeGreaterThan(0)

  const rules = Object.fromEntries(
    note.tokens
      .filter(({ rule }) => rule.includes('.note'))
      .map(({ name, value, rule }) => [
        name,
        { rule, isMissing: value === undefined },
      ]),
  )
  // The element has another value for it than its pseudo-element.
  expect(values(note).get('--ghost-also-here')).toBe('4px')
  const hasScope = await page.evaluate(() => 'CSSScopeRule' in window)
  expect(rules).toEqual({
    '--ghost-also-here': { rule: '.note::before', isMissing: false },
    '--ghost-border-default': {
      rule: expect.stringMatching(/^\.note\[data-state=["']open["']\]$/),
      isMissing: false,
    },
    '--ghost-not-there': { rule: '.note', isMissing: true },
    '--ghost-only-here': { rule: '.note::before', isMissing: false },
    ...(hasScope && {
      '--ghost-space-gap-xs': { rule: '.note', isMissing: false },
    }),
    '--ghost-space-gap-sm': {
      rule: '@container (min-width: 1px) .note',
      isMissing: false,
    },
    '--ghost-space-stack-sm': { rule: '.note', isMissing: false },
    '--ghost-text-primary': { rule: '.note', isMissing: false },
  })

  await page.keyboard.press('Alt+Shift+G')
  await page.getByTestId('note').hover()
  await expect(
    panel(page).locator('li', { hasText: '--ghost-not-there' }),
  ).toContainText('missing')
})

test('tells an unset optional token from a missing one @cross-browser', async ({
  page,
}) => {
  await start(page)
  const { tokens } = await describePart(page, 'hooks')
  const hasScope = await page.evaluate(() => 'CSSScopeRule' in window)
  const shown = tokens
    .filter(({ name }) => name.startsWith('--ghost-hook-'))
    .map(({ name, value, hasFallback, rule }) =>
      [
        name.replace('--ghost-hook-', ''),
        value ?? 'none',
        hasFallback ? 'fallback' : 'gap',
        ...(rule.match(/::\w+/g) ?? []),
      ].join(' '),
    )
  expect(shown.sort()).toEqual([
    // The pseudo-element has its own value, and counts apart.
    'before 2px gap ::before',
    'before none fallback',
    'comment none fallback',
    // Nothing tells whether the condition of a container rule holds.
    'container none gap',
    'container none gap',
    'empty none fallback',
    'inner none gap',
    // One rule is for the element and for a pseudo-element.
    'list none gap',
    'list none gap ::after',
    // A single use without a fallback counts for both rules.
    'mixed none gap',
    'mixed none gap',
    // A nested rule never styles a pseudo-element of the rule around it.
    'nested none gap',
    'nested none gap ::before',
    // The gap is in `::before`, which the other rule is not for.
    'other none fallback ::after',
    'other none gap ::before ::after',
    'outer none fallback',
    'pseudos none gap ::before',
    'pseudos none gap ::before ::after',
    ...(hasScope
      ? ['scope none gap', 'scope none gap ::before']
      : ['scope none fallback']),
    'set 2px fallback',
    'set-nowhere none gap ::before',
  ])

  // Nothing is wrong with a button in its default look.
  const button = await describePart(page, 'save')
  const unset = button.tokens.filter(({ value }) => value === undefined)
  expect(unset.map(({ name }) => name)).toContain('--ghost-button-background')
  expect(unset.filter(({ hasFallback }) => !hasFallback)).toEqual([])

  await page.keyboard.press('Alt+Shift+G')
  await page.getByTestId('hooks').hover()
  const item = (name: string) =>
    panel(page).locator('li', { hasText: `--ghost-hook-${name}:` })
  await expect(item('outer')).toContainText('not set')
  await expect(item('inner')).toContainText('missing')
  await expect(item('set')).toContainText('2px')
})

test('follows a part that scrolls in a shadow root @cross-browser', async ({
  page,
}) => {
  await start(page)
  await page.keyboard.press('Alt+Shift+G')
  const outline = overlay(page).locator('.part', { hasText: /^body$/ })
  const height = async () => (await outline.boundingBox())?.height
  const scrollTo = (top: number) =>
    page.locator('x-card div').evaluate((scroller, top) => {
      scroller.scrollTop = top
    }, top)
  await expect.poll(height).toBe(30)
  await scrollTo(10)
  await expect.poll(height).toBe(20)
  await scrollTo(50)
  await expect(outline).toHaveCount(0)
})

test('says how many stylesheets the browser keeps closed', async ({ page }) => {
  await page.route('https://cdn.example/closed.css', (route) =>
    route.fulfill({ contentType: 'text/css', body: '.note { top: 0 }' }),
  )
  await start(page)
  expect((await describePart(page, 'note')).unreadableSheets).toBe(0)
  await page.addStyleTag({ url: 'https://cdn.example/closed.css' })
  expect((await describePart(page, 'note')).unreadableSheets).toBe(1)
  await page.keyboard.press('Alt+Shift+G')
  await page.getByTestId('note').hover()
  await expect(panel(page)).toContainText('could not be read: 1')
})

/* eslint-disable @typescript-eslint/unbound-method -- Each is called with the
   object it was taken for. */

/** Counts listeners and observers from the first script of the page on. */
function countActive(): void {
  const observers = new Set<object>()
  const { addEventListener, removeEventListener } = EventTarget.prototype
  const entries: {
    target: EventTarget
    type: string
    listener: unknown
    capture: boolean
    signal: AbortSignal | undefined
  }[] = []
  const captureOf = (options: unknown) =>
    typeof options === 'object' && options
      ? Boolean((options as AddEventListenerOptions).capture)
      : Boolean(options)
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    entries.push({
      target: this,
      type,
      listener,
      capture: captureOf(options),
      signal: typeof options === 'object' ? options.signal : undefined,
    })
    addEventListener.call(this, type, listener, options)
  }
  EventTarget.prototype.removeEventListener = function (
    type,
    listener,
    options,
  ) {
    const index = entries.findIndex(
      (entry) =>
        entry.target === this &&
        entry.type === type &&
        entry.listener === listener &&
        entry.capture === captureOf(options),
    )
    if (index >= 0) entries.splice(index, 1)
    removeEventListener.call(this, type, listener, options)
  }
  for (const Observer of [ResizeObserver, MutationObserver]) {
    const { observe, disconnect } = Observer.prototype
    Observer.prototype.observe = function (...args: unknown[]) {
      observers.add(this)
      Reflect.apply(observe, this, args)
    }
    Observer.prototype.disconnect = function () {
      observers.delete(this)
      Reflect.apply(disconnect, this, [])
    }
  }
  window.activeCount = () => ({
    listeners: entries.filter(({ signal }) => !signal?.aborted).length,
    observers: observers.size,
    nodes: document.querySelectorAll('*').length,
  })
}

/* eslint-enable @typescript-eslint/unbound-method */

test('leaves nothing behind after stop()', async ({ page }) => {
  await page.addInitScript(countActive)
  await page.goto(app.url)
  await expect(page.getByTestId('save')).toBeVisible()
  const before = await page.evaluate(() => window.activeCount())

  // As after a hot reload: the entry runs again while the inspector is active.
  await page.evaluate(() => {
    const inspector = window.startGhostXray()
    inspector.toggle(true)
    if (window.startGhostXray() !== inspector) throw new Error('A second one.')
  })
  await expect(panel(page)).toBeVisible()
  const running = await page.evaluate(() => window.activeCount())
  expect(running['listeners']).toBeGreaterThan(before['listeners'] ?? 0)
  expect(running['observers']).toBeGreaterThan(before['observers'] ?? 0)

  await page.evaluate(() => window.__GHOST_XRAY__?.stop())
  expect(await page.evaluate(() => window.activeCount())).toEqual(before)
  expect(await page.evaluate(() => '__GHOST_XRAY__' in window)).toBe(false)
  await page.keyboard.press('Alt+Shift+G')
  await expect(overlay(page)).toHaveCount(0)
})
