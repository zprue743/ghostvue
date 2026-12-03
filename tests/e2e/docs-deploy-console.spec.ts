import type { Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { docsTest as test, expect } from '../support/docs'

/** The console plus the layers it portals to `<body>`. */
const consoleScope = [
  '.deploy-gallery',
  '.deploy-console-layer',
  '[data-ghost-toast-viewport]',
]

async function openConsole(page: Page, docsUrl: string) {
  // Rollouts advance on timers; the fake clock lets each test step them.
  await page.clock.install()
  await page.goto(`${docsUrl}/examples/deploy-console`)
  // The tree is hidden at narrow widths, so wait for the detail instead.
  await expect(
    page.getByRole('heading', { name: 'checkout-api production · us-east' }),
  ).toBeVisible()
}

/** A deployment row by its slot, whatever its status says right now. */
function slotRow(page: Page, slot: string) {
  return page.locator(
    `.deploy-tree [role="treeitem"][data-ghost-tree-value="${slot}"]`,
  )
}

function treeRow(page: Page, name: string) {
  return page
    .getByRole('tree', { name: 'Services' })
    .getByRole('treeitem', { name, exact: true })
}

test.describe('Deploy console showcase', () => {
  test('opens the command palette inside the console and promotes a release', async ({
    page,
    docsUrl,
  }) => {
    await openConsole(page, docsUrl)
    const commands = page.getByRole('button', { name: /^Commands/ })
    await expect(commands).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+K Meta+K',
    )
    const production = slotRow(page, 'checkout-api/production/us-east')
    await expect(production).toHaveAccessibleName('production · us-east Live')
    await expect(production).toHaveAttribute('aria-selected', 'true')
    await production.focus()

    await page.keyboard.press('ControlOrMeta+k')
    const palette = page.getByRole('dialog', { name: 'Deploy commands' })
    await expect(palette).toBeVisible()
    const input = palette.getByRole('combobox')
    await expect(input).toBeFocused()
    // The docs search did not open as well.
    await expect(page.locator('.VPLocalSearchBox')).toHaveCount(0)
    await expectNoAxeViolations(page, { include: consoleScope })

    // A second press inside the palette stays with the console.
    await page.keyboard.press('ControlOrMeta+k')
    await expect(page.locator('.VPLocalSearchBox')).toHaveCount(0)
    await expect(input).toBeFocused()

    await page.keyboard.type('promote checkout')
    const promote = palette.getByRole('option', {
      name: 'Promote checkout-api v2.15.0 to production',
    })
    await expect(promote).toBeVisible()
    await expect(palette.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await expect(promote).toHaveAttribute('data-highlighted', '')
    // Hold time still so each rollout step can be checked.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    await page.keyboard.press('Enter')
    await expect(palette).toBeHidden()
    await expect(production).toBeFocused()

    // The production slot is rolling out the staging release.
    const detail = page.getByRole('region', {
      name: /^checkout-api production/,
    })
    const bar = detail.getByRole('progressbar', {
      name: 'Rolling out v2.15.0 to production · us-east',
    })
    await expect(bar).toHaveAttribute('aria-valuenow', '0')
    await expect(treeRow(page, 'production · us-east Building')).toBeVisible()
    const status = page.locator('.deploy-console').getByRole('status')
    await expect(status).toHaveText(
      'Promoting checkout-api v2.15.0 to production · us-east',
    )

    await page.clock.runFor(1300)
    await expect(bar).toHaveAttribute('aria-valuenow', '40')
    // The old release serves until the rollout finishes.
    await expect(
      detail.getByRole('definition').filter({ hasText: 'v2.14.0 8c41f2a' }),
    ).toBeVisible()
    await page.clock.runFor(2000)
    await expect(bar).toBeHidden()
    await page.clock.resume()
    await expect(status).toHaveText(
      'checkout-api v2.15.0 is live on production · us-east',
    )
    await expect(production).toHaveAccessibleName('production · us-east Live')
    await expect(detail.getByText('v2.14.0', { exact: true })).toBeVisible()
    // Promotion kept the old release, so Roll back is offered now.
    const rollBack = detail.getByRole('button', { name: 'Roll back' })
    await expect(rollBack).toBeVisible()

    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    await rollBack.press('Enter')
    await expect(status).toHaveText('Rolling back checkout-api to v2.14.0')
    await page.clock.runFor(3500)
    await page.clock.resume()
    await expect(status).toHaveText(
      'checkout-api rolled back. v2.14.0 is serving production · us-east',
    )
    await expect(production).toHaveAccessibleName(
      'production · us-east Rolled back',
    )
    // Nothing is left to roll back to.
    await expect(rollBack).toHaveCount(0)

    // Production no longer serves v2.15.0, so staging can promote it again.
    await production.focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(palette.getByRole('combobox')).toBeFocused()
    await page.keyboard.type('promote checkout')
    await expect(promote).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(palette).toBeHidden()
    await slotRow(page, 'checkout-api/staging/us-east').press('Shift+F10')
    const stagingMenu = page.getByRole('menu', {
      name: 'Actions for checkout-api staging · us-east',
    })
    await expect(
      stagingMenu.getByRole('menuitem', { name: 'Promote to production' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
  })

  test('jumps to a service from the palette and opens its context menu', async ({
    page,
    docsUrl,
  }) => {
    await openConsole(page, docsUrl)
    const commands = page.getByRole('button', { name: /^Commands/ })
    await commands.focus()
    await page.keyboard.press('ControlOrMeta+k')
    const palette = page.getByRole('dialog', { name: 'Deploy commands' })
    await expect(palette.getByRole('combobox')).toBeFocused()
    await page.keyboard.type('edge-gateway staging')
    await page.keyboard.press('ArrowDown')
    await expect(
      palette.getByRole('option', {
        name: 'edge-gateway staging · eu-west Live',
      }),
    ).toHaveAttribute('data-highlighted', '')
    await page.keyboard.press('Enter')
    await expect(palette).toBeHidden()

    // Focus lands on the service's row, not back on the Commands button.
    const staging = treeRow(page, 'staging · eu-west Live')
    await expect(staging).toBeFocused()
    await expect(staging).toHaveAttribute('aria-selected', 'true')
    await expect(
      page.getByRole('heading', { name: 'edge-gateway staging · eu-west' }),
    ).toBeVisible()

    // Shift+F10 opens the row's menu; Escape returns focus to the row.
    await page.keyboard.press('Shift+F10')
    const menu = page.getByRole('menu', {
      name: 'Actions for edge-gateway staging · eu-west',
    })
    await expect(menu).toBeVisible()
    await expect(staging).toHaveAttribute('aria-haspopup', 'menu')
    const promote = menu.getByRole('menuitem', {
      name: 'Promote to production',
    })
    await expect(promote).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(
      menu.getByRole('menuitem', { name: 'View logs' }),
    ).toBeFocused()
    await expectNoAxeViolations(page, { include: consoleScope })
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(staging).toBeFocused()

    // The tree keeps one tab stop with the context menus in place.
    await expect(
      page.locator('.deploy-tree [role="treeitem"][tabindex="0"]'),
    ).toHaveCount(1)

    // Running an item acts on that row and returns focus to it. Time is
    // held so the rollout is still Building when the tree is checked.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000)
    await page.keyboard.press('Shift+F10')
    await expect(promote).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(menu).toBeHidden()
    await expect(staging).toBeFocused()
    await expect(treeRow(page, 'production · eu-west Building')).toBeVisible()

    // The arrow keys still move through the tree after the menu closes.
    await page.keyboard.press('ArrowUp')
    await expect(treeRow(page, 'production · eu-west Building')).toBeFocused()
  })

  test('moves through the menubar and switches the detail tab', async ({
    page,
    docsUrl,
  }) => {
    await openConsole(page, docsUrl)
    const menubar = page.getByRole('menubar', { name: 'Console' })
    const deployment = menubar.getByRole('menuitem', { name: 'Deployment' })
    const view = menubar.getByRole('menuitem', { name: 'View' })
    const go = menubar.getByRole('menuitem', { name: 'Go' })

    // Shift+Tab from the tree reaches the menubar's single tab stop.
    await treeRow(page, 'production · us-east Live').focus()
    await page.keyboard.press('Shift+Tab')
    await expect(deployment).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(view).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(go).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(deployment).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(go).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(view).toBeFocused()

    await page.keyboard.press('ArrowDown')
    const viewMenu = page.getByRole('menu', { name: 'View' })
    await expect(viewMenu).toBeVisible()
    await expect(view).toHaveAttribute('aria-expanded', 'true')
    const overview = viewMenu.getByRole('menuitemradio', { name: 'Overview' })
    await expect(overview).toBeFocused()
    await expect(overview).toHaveAttribute('aria-checked', 'true')
    await expectNoAxeViolations(page, { include: consoleScope })
    await page.keyboard.press('ArrowDown')
    await expect(
      viewMenu.getByRole('menuitemradio', { name: 'Logs' }),
    ).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(viewMenu).toBeHidden()
    await expect(view).toBeFocused()
    await expect(page.getByRole('tab', { name: 'Logs' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(
      page
        .getByRole('tabpanel', { name: 'Logs' })
        .getByText('Health check passed'),
    ).toBeVisible()
    await expect(page.getByRole('tabpanel', { name: 'Overview' })).toHaveCount(
      0,
    )
    await expect(
      page
        .locator('.deploy-console')
        .getByText('Rollback window', { exact: true }),
    ).toBeHidden()

    // Actions that do not apply to the selection are disabled, not hidden.
    await page.keyboard.press('ArrowLeft')
    await expect(deployment).toBeFocused()
    await page.keyboard.press('Enter')
    const deployMenu = page.getByRole('menu', { name: 'Deployment' })
    await expect(
      deployMenu.getByRole('menuitem', { name: 'Promote to production' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await page.keyboard.press('Escape')
    await expect(deployMenu).toBeHidden()
    await expect(deployment).toBeFocused()

    // Go > Command palette opens the palette from the menubar.
    await page.keyboard.press('ArrowLeft')
    await expect(go).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    const palette = page.getByRole('dialog', { name: 'Deploy commands' })
    await expect(palette.getByRole('combobox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(palette).toBeHidden()
    await expect(go).toBeFocused()
  })

  test('leaves the docs search shortcut working outside the console', async ({
    page,
    docsUrl,
  }) => {
    await openConsole(page, docsUrl)
    const siteSearch = page.locator('.VPLocalSearchBox')
    await page.getByRole('button', { name: 'View source' }).focus()
    await page.keyboard.press('ControlOrMeta+k')
    await expect(siteSearch).toBeVisible()
    await expect(
      page.getByRole('dialog', { name: 'Deploy commands' }),
    ).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(siteSearch).toBeHidden()

    // With nothing focused the press belongs to the docs too.
    await page.evaluate(() => {
      if (document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
    })
    await page.keyboard.press('ControlOrMeta+k')
    await expect(siteSearch).toBeVisible()
  })

  test('collapses the service tree at 390px', async ({ page, docsUrl }) => {
    await page.setViewportSize({ width: 390, height: 900 })
    await page.clock.install()
    await page.goto(`${docsUrl}/examples/deploy-console`)
    const toggle = page.getByRole('button', { name: 'Services', exact: true })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    const tree = page.getByRole('tree', { name: 'Services' })
    await expect(tree).toBeHidden()
    await expect(
      page.getByRole('heading', { name: 'checkout-api production · us-east' }),
    ).toBeVisible()
    await toggle.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(tree).toBeVisible()
    await toggle.press('Tab')
    await expect(treeRow(page, 'production · us-east Live')).toBeFocused()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390)
    await expectNoAxeViolations(page, { include: '.deploy-gallery' })

    // Jumping from the palette opens the collapsed tree on the target row.
    await toggle.press('Enter')
    await expect(tree).toBeHidden()
    await toggle.press('ControlOrMeta+k')
    const palette = page.getByRole('dialog', { name: 'Deploy commands' })
    await page.keyboard.type('media-worker staging')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(palette).toBeHidden()
    await expect(tree).toBeVisible()
    await expect(treeRow(page, 'staging · us-east Queued')).toBeFocused()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`passes axe in every flagship in ${mode} mode`, async ({
      page,
      docsUrl,
    }) => {
      await page.emulateMedia({ colorScheme: mode })
      await openConsole(page, docsUrl)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      const themes = page.getByRole('radiogroup', {
        name: 'Documentation theme',
      })
      for (const name of ['Default', 'Calm', 'Vibrant', 'Mono']) {
        await themes.getByRole('radio', { name, exact: true }).click()
        await expect(page.locator('html')).toHaveAttribute(
          'data-ghost-theme',
          name.toLowerCase(),
        )
        await expectNoAxeViolations(page, { include: '.deploy-gallery' })
      }
    })
  }

  for (const mode of ['light', 'dark'] as const) {
    test(`renders the ${mode} console @visual`, async ({ page, docsUrl }) => {
      await page.setViewportSize(
        mode === 'light'
          ? { width: 1280, height: 1100 }
          : { width: 390, height: 1400 },
      )
      await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' })
      await openConsole(page, docsUrl)
      await expect(page.locator('html')).toHaveAttribute(
        'data-ghost-mode',
        mode,
      )
      await page.evaluate(() => document.fonts.ready)
      await page.evaluate(() => {
        window.scrollTo(0, 0)
      })
      await expect(page.locator('.deploy-gallery')).toHaveScreenshot(
        `deploy-console-${mode}.png`,
      )
    })
  }
})
