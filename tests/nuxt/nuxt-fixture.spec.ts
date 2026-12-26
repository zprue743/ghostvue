import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { expect, test, type Page } from '@playwright/test'

import {
  collectProblems,
  startNuxtServer,
  waitForHydration,
} from '../support/nuxt-server'

/**
 * SSR + hydration checks for the `@ghostvue/nuxt` fixture (apps/nuxt-fixture),
 * built by `pnpm test:nuxt` in two variants:
 *
 * - `headless`: module defaults. Components resolve to `@ghostvue/vue` and no
 *   GhostVue CSS reaches the page.
 * - `themed`: `components: 'themed'` plus `css: ['calm']`. Wrappers resolve to
 *   `@ghostvue/themes` and theme CSS is injected.
 *
 * The page imports nothing itself, so every Ghost* tag and the `useGhostId`
 * call exercise auto-imports end to end.
 */

const fixtureRoot = resolve(process.cwd(), 'apps/nuxt-fixture')

/** Starts the server of one variant, owned by a single test. */
function startFixture(variant: 'headless' | 'themed') {
  const entry = resolve(fixtureRoot, `.output/${variant}/server/index.mjs`)
  if (!existsSync(entry)) {
    throw new Error(
      `Missing ${entry}. Build the fixture first with pnpm test:nuxt (or pnpm --filter @ghostvue/nuxt-fixture fixture:build).`,
    )
  }
  return startNuxtServer(entry)
}

/** Text of every same-origin stylesheet rule on the page. */
async function stylesheetText(page: Page): Promise<string> {
  return page.evaluate(() =>
    [...document.styleSheets]
      .flatMap((sheet) => {
        try {
          return [...sheet.cssRules].map((rule) => rule.cssText)
        } catch {
          return []
        }
      })
      .join('\n'),
  )
}

async function exerciseHydratedPage(page: Page): Promise<void> {
  // Hydration never moves focus (GhostDataGrid, among others).
  expect(
    await page.evaluate(() => document.activeElement === document.body),
  ).toBe(true)

  const counter = page.getByTestId('counter')
  await expect(counter).toHaveText(/Clicked 0 times/)
  await counter.click()
  await expect(counter).toHaveText(/Clicked 1 times/)

  const airplane = page.getByRole('switch', { name: 'Airplane mode' })
  await expect(airplane).toHaveAttribute('aria-checked', 'false')
  await airplane.click()
  await expect(airplane).toHaveAttribute('aria-checked', 'true')

  const input = page.getByRole('textbox', { name: 'Display name' })
  await expect(input).toHaveAccessibleDescription('Visible to teammates.')

  const profile = page.getByRole('tab', { name: 'Profile' })
  await profile.focus()
  await page.keyboard.press('ArrowRight')
  const billing = page.getByRole('tab', { name: 'Billing' })
  await expect(billing).toBeFocused()
  await expect(billing).toHaveAttribute('aria-selected', 'true')

  // The SSR id and the hydrated id must agree, or Vue would also warn.
  const composableId = page.getByTestId('composable-id')
  const id = await composableId.getAttribute('id')
  expect(id).toBeTruthy()
  await expect(composableId).toContainText(id ?? '')

  // GhostDataGrid: server error IDs survive hydration, hydration moves no
  // focus, and the hydrated grid handles keys on its single Tab stop.
  const grid = page.getByRole('grid', { name: 'Sprint tasks' })
  const design = grid.getByRole('rowheader', { name: 'Design' })
  const buildEstimate = grid
    .getByRole('row', { name: /Build/ })
    .getByRole('gridcell')
  await expect(design).toHaveAttribute('tabindex', '0')
  await expect(buildEstimate).toHaveAccessibleDescription(
    'Build estimate is stale.',
  )
  await design.focus()
  await page.keyboard.press('ArrowDown')
  await expect(grid.getByRole('rowheader', { name: 'Build' })).toBeFocused()

  const mentions = page.getByTestId('nuxt-cg-mentions')
  const digest = page.getByTestId('nuxt-cg-digest')
  await expect(mentions).toBeChecked()
  await expect(digest).not.toBeChecked()
  await digest.click()
  await expect(digest).toBeChecked()

  // The server-rendered tab stop survives hydration on the selected option.
  const folders = page.getByRole('listbox', { name: 'Folders' })
  const sent = folders.getByRole('option', { name: 'Sent' })
  await expect(folders.locator('[tabindex="0"]')).toHaveCount(1)
  await expect(sent).toHaveAttribute('tabindex', '0')
  await sent.focus()
  await page.keyboard.press('ArrowDown')
  const drafts = folders.getByRole('option', { name: 'Drafts' })
  await expect(drafts).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(drafts).toHaveAttribute('aria-selected', 'true')
}

test.describe('@ghostvue/nuxt fixture', () => {
  test('headless default: SSR renders auto-imported components, hydrates cleanly, and injects no CSS', async ({
    page,
  }) => {
    const fixture = await startFixture('headless')
    try {
      const problems = collectProblems(page)

      // Server markup alone already contains the auto-imported components.
      const html = await (await fetch(fixture.url)).text()
      expect(html).toContain('data-fixture-variant="headless"')
      expect(html).toMatch(/<button[^>]*class="ghost-button"/)
      expect(html).toContain('role="switch"')
      expect(html).toMatch(
        /role="option"[^>]*tabindex="0"[^>]*aria-selected="true"/,
      )
      expect(html).not.toContain('ghost-themed-scope')
      expect(html).not.toMatch(/<link[^>]*rel="stylesheet"/)

      await page.goto(fixture.url)
      await waitForHydration(page)
      await exerciseHydratedPage(page)

      const css = await stylesheetText(page)
      expect(css).not.toMatch(/--ghost-|\.ghost-|ghostvue-theme/)
      expect(problems).toEqual([])
    } finally {
      await fixture.close()
    }
  })

  test('themed opt-in: resolves themed wrappers, injects the chosen theme CSS, and hydrates cleanly', async ({
    page,
  }) => {
    const fixture = await startFixture('themed')
    try {
      const problems = collectProblems(page)

      const html = await (await fetch(fixture.url)).text()
      expect(html).toContain('data-fixture-variant="themed"')
      // Themed GhostButton wraps the primitive in its recipe scope.
      expect(html).toContain('ghost-themed-scope')
      expect(html).toMatch(/<link[^>]*rel="stylesheet"/)

      await page.goto(fixture.url)
      await waitForHydration(page)
      await exerciseHydratedPage(page)

      const css = await stylesheetText(page)
      expect(css).toContain('ghostvue-theme')
      expect(css).toContain('[data-ghost-theme="calm"]')
      expect(problems).toEqual([])
    } finally {
      await fixture.close()
    }
  })

  test('reconciles pre-hydration GhostCheckboxGroup clicks back to the SSR model', async ({
    page,
  }) => {
    const fixture = await startFixture('headless')
    try {
      const problems = collectProblems(page)
      let releaseScripts!: () => void
      const scriptsReleased = new Promise<void>((resolve) => {
        releaseScripts = resolve
      })

      await page.route('**/_nuxt/*.js', async (route) => {
        await scriptsReleased
        await route.continue()
      })

      await page.goto(fixture.url, { waitUntil: 'commit' })
      const digest = page.getByTestId('nuxt-cg-digest')
      await expect(digest).toBeVisible()
      await expect(digest).not.toBeChecked()
      // Native click before Vue hydrates mutates DOM checked.
      await digest.click()
      await expect(digest).toBeChecked()

      releaseScripts()
      await waitForHydration(page)

      // Hydration reconciles DOM back to the SSR model where digest is unchecked.
      await expect(digest).not.toBeChecked()
      expect(problems).toEqual([])
    } finally {
      await fixture.close()
    }
  })
})
