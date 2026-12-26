import type { Page } from '@playwright/test'

import {
  expect,
  expectNoAxeViolations,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

const NARROW = { width: 390, height: 700 }
const WIDE = { width: 1280, height: 700 }

function parts(page: Page) {
  const drawer = page.getByRole('dialog', { name: 'Main navigation' })
  return {
    drawer,
    nav: page.getByRole('navigation', { name: 'Main navigation' }),
    trigger: page.getByRole('button', { name: 'Menu', exact: true }),
    close: drawer.getByRole('button', { name: 'Close' }),
    link: (name: string) => page.getByRole('link', { name }),
  }
}

/** Nothing the drawer did to the page outlives it. */
async function expectPageReleased(page: Page): Promise<void> {
  await expect(page.locator('[inert]')).toHaveCount(0)
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
}

/** `/navigation-shell.html` is a test-only page the shell owns, as in an app. */
async function openPage(page: Page, url: string, query = ''): Promise<void> {
  await page.goto(`${url}/navigation-shell.html${query}`)
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
}

/** The drawer hides the page behind it, so this does not wait for the heading. */
async function openPageUnderDrawer(page: Page, url: string): Promise<void> {
  await page.goto(`${url}/navigation-shell.html?default-open`)
  await expect(page.locator('[data-shell-layout]').first()).toBeAttached()
}

test('the current link of the icon rail shows its focus in forced colors', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await waitForExamplePreview(page, playgroundUrl, 'navigation-shell/icon-rail')
  const current = page.locator('.console__link[aria-current="page"]')
  const look = () =>
    current.evaluate((el) => {
      const { outline, outlineOffset, borderInlineStart } = getComputedStyle(el)
      return { outline, outlineOffset, borderInlineStart }
    })
  const resting = await look()
  // Something other than the background marks the page, which colors drop.
  expect(resting.borderInlineStart).not.toMatch(/^0px/)

  await page.keyboard.press('Tab')
  for (let i = 0; i < 6; i += 1) {
    if (await current.evaluate((el) => el === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(current).toBeFocused()
  expect((await look()).outline).not.toBe(resting.outline)
})

test.describe('GhostNavigationShell keyboard', () => {
  test('opens from Enter and Space, keeps Tab and Shift+Tab inside, closes from Escape, Close and a link, and restores focus @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    await waitForExamplePreview(page, playgroundUrl, 'navigation-shell/basic')
    const trigger = page.getByRole('button', { name: 'Menu' })
    const drawer = page.getByRole('dialog', { name: 'Docs' })
    const close = drawer.getByRole('button', { name: 'Close' })
    const changelog = drawer.getByRole('link', { name: 'Changelog' })

    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expectNoAxeViolations(page)

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveAttribute('aria-modal', 'true')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(close).toBeFocused()
    await expectNoAxeViolations(page)

    // Close is the first stop and the last link is the last one.
    await page.keyboard.press('Shift+Tab')
    await expect(changelog).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Space')
    await expect(close).toBeFocused()
    await page.keyboard.press('Space')
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(close).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(close).toBeFocused()
    await changelog.focus()
    await page.keyboard.press('Enter')
    await expect(drawer).toHaveCount(0)
    await expect(page).toHaveURL(/#changelog$/)
    await expect(trigger).toBeFocused()
    await expectPageReleased(page)
  })

  test('opens from Enter and Space, wraps Tab and Shift+Tab, and closes from Escape in the themed example', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    await waitForExamplePreview(page, playgroundUrl, 'navigation-shell/themed')
    const trigger = page.getByRole('button', { name: 'Menu' })
    const drawer = page.getByRole('dialog', { name: 'Shop' })
    const close = drawer.getByRole('button', { name: 'Close' })
    const reports = drawer.getByRole('link', { name: 'Reports' })

    await trigger.focus()
    await page.keyboard.press('Space')
    await expect(close).toBeFocused()
    await expectNoAxeViolations(page)
    await page.keyboard.press('Shift+Tab')
    await expect(reports).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(close).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(close).toBeFocused()
    await reports.focus()
    await page.keyboard.press('Enter')
    await expect(drawer).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible()
    await expect(trigger).toBeFocused()
  })
})

test.describe('GhostNavigationShell in a page', () => {
  test('shows a sticky rail in the wide layout', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(WIDE)
    await openPage(page, playgroundUrl)
    const { nav, trigger, link } = parts(page)

    await expect(nav).toBeVisible()
    await expect(trigger).toHaveCount(0)
    await expectNoAxeViolations(page)

    await link('Pricing').click()
    await expect(
      page.getByRole('heading', { name: 'Pricing' }),
    ).toBeInViewport()
    const box = await nav.boundingBox()
    expect(box).toMatchObject({ x: 0, y: 0, width: 256, height: WIDE.height })
  })

  test('closes the drawer for a followed link and browser Back, not for a new tab', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    await openPage(page, playgroundUrl)
    const { drawer, trigger, link } = parts(page)

    await trigger.click()
    const popup = page.waitForEvent('popup')
    await link('New tab').click()
    await (await popup).close()
    await expect(drawer).toBeVisible()

    // The page scrolls to the target although the drawer held the scroll lock.
    await link('Pricing').click()
    await expect(drawer).toHaveCount(0)
    await expect(page).toHaveURL(/#pricing$/)
    await expect(
      page.getByRole('heading', { name: 'Pricing' }),
    ).toBeInViewport()

    await page.getByRole('button', { name: 'Open from page' }).focus()
    await page.keyboard.press('Enter')
    await expect(drawer).toBeVisible()
    await page.goBack()
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expectPageReleased(page)
  })

  test('keeps focus through a resize in both directions @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    await openPage(page, playgroundUrl)
    const { drawer, nav, trigger, link } = parts(page)
    const fromPage = page.getByRole('button', { name: 'Open from page' })

    // From inside the drawer, which closes at once and frees the page.
    await trigger.click()
    await link('Pricing').focus()
    await page.setViewportSize(WIDE)
    await expect(drawer).toHaveCount(0)
    await expect(nav).toBeFocused()
    await expectPageReleased(page)

    // From the rail, and no drawer comes back.
    await link('Overview').focus()
    await page.setViewportSize(NARROW)
    await expect(trigger).toBeFocused()
    await expect(drawer).toHaveCount(0)

    // From the menu button.
    await page.setViewportSize(WIDE)
    await expect(nav).toBeFocused()

    // From a menu opened in the panel, which is rendered in a portal.
    await page.setViewportSize(NARROW)
    await trigger.click()
    await page.getByRole('button', { name: 'Workspace' }).click()
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(
      page.getByRole('menuitem', { name: 'Northwind' }),
    ).toBeFocused()
    await page.setViewportSize(WIDE)
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(drawer).toHaveCount(0)
    await expect(nav).toBeFocused()
    await expectPageReleased(page)

    // Focus in the page stays where it is.
    await fromPage.focus()
    await page.setViewportSize(NARROW)
    await expect(trigger).toBeVisible()
    await expect(fromPage).toBeFocused()
  })

  test('defaultOpen opens a narrow page, and nothing after a wide start @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    await openPageUnderDrawer(page, playgroundUrl)
    const { close, drawer, trigger } = parts(page)
    await expect(drawer).toBeVisible()
    await expect(close).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.setViewportSize(WIDE)
    await openPageUnderDrawer(page, playgroundUrl)
    await expect(drawer).toHaveCount(0)
    await page.setViewportSize(NARROW)
    await expect(trigger).toBeVisible()
    await expect(drawer).toHaveCount(0)
    await expectPageReleased(page)
  })

  for (const dir of ['ltr', 'rtl'] as const) {
    test(`keeps every name in the icon rail and in the drawer, ${dir}`, async ({
      page,
      playgroundUrl,
    }) => {
      const names = ['Projects', 'API traffic', 'Billing']
      await page.setViewportSize(WIDE)
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'navigation-shell/icon-rail',
      )
      await page.evaluate((value) => {
        document.documentElement.dir = value
      }, dir)
      const rail = page.getByRole('navigation', { name: 'Console' })
      const toggle = rail.getByRole('button', { name: 'Collapse navigation' })
      const links = rail.getByRole('link')
      await expect(toggle).toHaveAttribute('aria-pressed', 'false')
      const wideBox = await rail.boundingBox()

      await toggle.press('Enter')
      await expect(toggle).toHaveAttribute('aria-pressed', 'true')
      await expect(toggle).toBeFocused()
      expect((await rail.boundingBox())?.width).toBeCloseTo(64, 0)
      expect(wideBox?.width).toBeCloseTo(256, 0)
      await expect(links).toHaveCount(names.length)
      for (const [index, name] of names.entries()) {
        const link = links.nth(index)
        await page.keyboard.press('Tab')
        await expect(link).toBeFocused()
        await expect(link).toHaveAccessibleName(name)
        const box = await link.boundingBox()
        expect(box?.width).toBeLessThan(64)

        // The tip shows the name to the eye; the link already says it.
        const tip = page.locator('[data-part="content"][data-state="open"]', {
          hasText: name,
        })
        await expect(tip).toBeVisible()
        await expect(link).toHaveAccessibleDescription('')
        // Beside the link, on whichever side has room, and never over it.
        const tipBox = await tip.boundingBox()
        const gap = Math.max(
          (tipBox?.x ?? 0) - ((box?.x ?? 0) + (box?.width ?? 0)),
          (box?.x ?? 0) - ((tipBox?.x ?? 0) + (tipBox?.width ?? 0)),
        )
        expect(gap).toBeGreaterThan(0)
      }
      await expectNoAxeViolations(page)
      await page.keyboard.press('Enter')
      await expect(links.nth(2)).toHaveAttribute('aria-current', 'page')

      // The drawer shows full text, whatever the rail does.
      await page.setViewportSize(NARROW)
      await page.getByRole('button', { name: 'Menu' }).click()
      const drawer = page.getByRole('dialog', { name: 'Console' })
      await expect(
        drawer.getByRole('button', { name: 'Collapse navigation' }),
      ).toHaveCount(0)
      for (const name of names) {
        const link = drawer.getByRole('link', { name, exact: true })
        expect((await link.boundingBox())?.width).toBeGreaterThan(100)
        await expect(link.getByText(name)).toBeInViewport()
      }
      await expectNoAxeViolations(page)
    })
  }

  test('opens from the right in RTL, for the page and for a subtree without a trigger', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(NARROW)
    for (const query of ['?dir=rtl', '?subtree=rtl&trigger=none']) {
      await openPage(page, playgroundUrl, query)
      const { drawer } = parts(page)
      await page.getByRole('button', { name: 'Open from page' }).click()
      await expect(drawer).toHaveAttribute('data-dir', 'rtl')
      // Past the slide, the panel rests against the right edge.
      await expect
        .poll(async () => {
          const box = await drawer.boundingBox()
          return box && box.x + box.width > NARROW.width / 2 && box.x > 0
        })
        .toBe(true)
    }
  })

  test('paints the right layout before it mounts, and hydrates without a mismatch', async ({
    page,
    playgroundUrl,
  }) => {
    const problems: string[] = []
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        problems.push(message.text())
      }
    })
    const cases = [
      { width: 767, breakpoint: 'md', wide: false },
      { width: 768, breakpoint: 'md', wide: true },
      { width: 1023, breakpoint: 'lg', wide: false },
      { width: 1024, breakpoint: 'lg', wide: true },
    ]
    for (const { width, breakpoint, wide } of cases) {
      await page.setViewportSize({ width, height: 700 })
      await openPage(page, playgroundUrl, `?server&breakpoint=${breakpoint}`)
      const { nav, trigger } = parts(page)
      const heading = page.getByRole('heading', { name: 'Overview' })
      const root = page.locator('.ghost-navigation-shell')

      await expect(root).not.toHaveAttribute('data-shell-layout')
      await expect(nav).toHaveCount(wide ? 1 : 0)
      await expect(trigger).toHaveCount(wide ? 0 : 1)
      const before = await heading.boundingBox()

      await page.evaluate(() => {
        ;(window as unknown as { hydrate: () => void }).hydrate()
      })
      await expect(root).toHaveAttribute(
        'data-shell-layout',
        wide ? 'wide' : 'narrow',
      )
      await expect(nav).toHaveCount(wide ? 1 : 0)
      await expect(trigger).toHaveCount(wide ? 0 : 1)
      expect(await heading.boundingBox()).toEqual(before)
    }
    expect(problems).toEqual([])
  })

  test('prints the page without the navigation, at full width', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize(WIDE)
    await openPage(page, playgroundUrl)
    await page.emulateMedia({ media: 'print' })
    const { nav } = parts(page)
    await expect(nav).toHaveCount(0)
    const content = page.locator('.ghost-navigation-shell-content')
    expect((await content.boundingBox())?.x).toBe(0)
  })
})
