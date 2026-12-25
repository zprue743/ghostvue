import type { Locator, Page } from '@playwright/test'

import { AxeBuilder, expect, playgroundTest as test } from '../support'

/*
 * Exits for menus (docs/components/presence-spec.md, "Exits for menus and
 * lists"). Every host runs the same steps, named A to G as in that section.
 * The fixture page is apps/playground/surface-exits.html.
 *
 * The exit is stretched to ten seconds and ended by finishing the surface's
 * own animations, so no step races it or waits for a fixed time.
 */

interface Host {
  name: string
  kind: 'dropdown' | 'context' | 'menubar'
  content: string
  /** Name that `update:open` is recorded under. */
  event: string
  /** Keys that open the surface once focus is on {@link Host.opener}. */
  key: string
  /** Moves focus to the element that opens the surface. */
  reach: (page: Page) => Promise<void>
  /** Has focus after Escape. */
  opener: (page: Page) => Locator
  firstItem: string
}

const trigger = (page: Page) => page.getByTestId('File-trigger')

async function openShare(page: Page): Promise<void> {
  await trigger(page).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
}

const HOSTS: Host[] = [
  {
    name: 'dropdown menu',
    kind: 'dropdown',
    content: 'File-content',
    event: 'File',
    key: 'Enter',
    reach: (page) => trigger(page).focus(),
    opener: trigger,
    firstItem: 'Delete',
  },
  {
    name: 'context menu',
    kind: 'context',
    content: 'File-content',
    event: 'File',
    key: 'Shift+F10',
    reach: (page) => trigger(page).focus(),
    opener: trigger,
    firstItem: 'Delete',
  },
  {
    name: 'menubar menu',
    kind: 'menubar',
    content: 'File-content',
    event: 'File',
    key: 'Enter',
    reach: (page) => trigger(page).focus(),
    opener: trigger,
    firstItem: 'Delete',
  },
  {
    name: 'submenu',
    kind: 'dropdown',
    content: 'File-Share-content',
    event: 'Share',
    key: 'ArrowRight',
    reach: openShare,
    opener: (page) =>
      page.getByRole('menuitem', { name: 'Share', exact: true }),
    firstItem: 'Share link',
  },
]

async function openPage(
  page: Page,
  playgroundUrl: string,
  query: string,
): Promise<void> {
  await page.goto(new URL(`/surface-exits.html?${query}`, playgroundUrl).href)
  await page.addStyleTag({
    content: `[role='menu'][data-state='closed'] {
      --ghost-motion-exit-duration: 10s;
      --ghost-motion-fade-duration: 10s;
    }`,
  })
  await expect(trigger(page)).toBeVisible()
}

async function finishMotion(page: Page, state: string): Promise<void> {
  await page.evaluate((selector) => {
    for (const element of document.querySelectorAll(selector)) {
      for (const animation of element.getAnimations()) animation.finish()
    }
  }, `[role="menu"][data-state="${state}"]`)
}

/** Ends every entry, so a close does not reverse and shorten a running one. */
const settle = (page: Page) => finishMotion(page, 'open')

/** Ends the exit of every surface that is still fading. */
const finishExits = (page: Page) => finishMotion(page, 'closed')

async function openWithKey(page: Page, host: Host): Promise<Locator> {
  await page.keyboard.press(host.key)
  await expect(
    page.getByRole('menuitem', { name: host.firstItem, exact: true }),
  ).toBeFocused()
  const surface = page.getByTestId(host.content)
  await expect(surface).toHaveAttribute('data-state', 'open')
  await settle(page)
  return surface
}

async function expectExiting(surface: Locator): Promise<void> {
  await expect(surface).toHaveAttribute('data-state', 'closed')
  await expect(surface).toHaveAttribute('inert', '')
  await expect(surface).toHaveCSS('pointer-events', 'none')
}

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .include('.surface-exits')
    .analyze()
  expect(results.violations).toEqual([])
}

function eventsOf(page: Page, name: string): Promise<string[]> {
  return page
    .getByTestId('events')
    .innerText()
    .then((text) =>
      text.split(' ').filter((entry) => entry.startsWith(`${name}:`)),
    )
}

for (const host of HOSTS) {
  test.describe(host.name, () => {
    for (const mode of ['portaled', 'inline'] as const) {
      const query = `kind=${host.kind}${mode === 'inline' ? '&inline' : ''}`

      test(`${mode}: closing is finished before the exit ends @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, query)
        await host.reach(page)
        const surface = await openWithKey(page, host)

        // A. Close.
        await page.keyboard.press('Escape')
        await expect(host.opener(page)).toBeFocused()
        await expectExiting(surface)
        if (host.kind !== 'context') {
          await expect(host.opener(page)).toHaveAttribute(
            'aria-expanded',
            'false',
          )
        }

        // B. Use the page while the surface fades.
        await page.keyboard.press('Tab')
        const next = page.getByTestId('after')
        await expect(next).toBeFocused()
        await expectExiting(surface)
        await finishExits(page)
        await expect(
          page.getByRole('menu', { includeHidden: true }),
        ).toHaveCount(0)
        await expect(next).toBeFocused()
      })

      test(`${mode}: reopening keeps the element and starts over @cross-browser`, async ({
        page,
        playgroundUrl,
      }) => {
        await openPage(page, playgroundUrl, query)
        await host.reach(page)
        const surface = await openWithKey(page, host)
        const node = await surface.elementHandle()

        // C. Reopen while it fades. Late endings of the first exit do nothing.
        await page.keyboard.press('Escape')
        await expectExiting(surface)
        await openWithKey(page, host)
        await surface.evaluate((element) =>
          element.dispatchEvent(new TransitionEvent('transitionend')),
        )
        expect(
          await surface.evaluate((element, old) => element === old, node),
        ).toBe(true)
        await expect(surface).not.toHaveAttribute('inert')
        await expect(surface).not.toHaveCSS('pointer-events', 'none')
        expect(await eventsOf(page, host.event)).toEqual([
          `${host.event}:true`,
          `${host.event}:false`,
          `${host.event}:true`,
        ])

        // D. Close again. One Escape is enough, and the surface goes once.
        await page.keyboard.press('Escape')
        await expect(host.opener(page)).toBeFocused()
        await expectExiting(surface)
        await finishExits(page)
        await expect(surface).toHaveCount(0)
        await expect(host.opener(page)).toBeFocused()
      })
    }

    test('reduced motion only fades', async ({ page, playgroundUrl }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openPage(page, playgroundUrl, `kind=${host.kind}`)
      await host.reach(page)
      const surface = await openWithKey(page, host)
      await page.keyboard.press('Escape')
      await expect(host.opener(page)).toBeFocused()
      await expectExiting(surface)
      const properties = await surface.evaluate((element) =>
        element
          .getAnimations()
          .map((animation) =>
            animation instanceof CSSTransition
              ? animation.transitionProperty
              : 'other',
          ),
      )
      expect(properties).toEqual(['opacity'])
      await expect(surface).toHaveCSS('scale', 'none')
      await finishExits(page)
      await expect(surface).toHaveCount(0)
    })

    test('unmounting the owner leaves nothing behind', async ({
      page,
      playgroundUrl,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      await openPage(page, playgroundUrl, `kind=${host.kind}`)
      await host.reach(page)
      const surface = await openWithKey(page, host)
      await page.keyboard.press('Escape')
      await expectExiting(surface)
      await page.getByTestId('unmount').click()
      await expect(page.getByRole('menu', { includeHidden: true })).toHaveCount(
        0,
      )
      expect(errors).toEqual([])
    })

    test('has no accessibility violations while open, fading and closed', async ({
      page,
      playgroundUrl,
    }) => {
      await openPage(page, playgroundUrl, `kind=${host.kind}&inline`)
      await host.reach(page)
      const surface = await openWithKey(page, host)
      await expectNoViolations(page)
      await page.keyboard.press('Escape')
      await expectExiting(surface)
      await expectNoViolations(page)
      await finishExits(page)
      await expect(surface).toHaveCount(0)
      await expectNoViolations(page)
    })
  })
}

test('a second click on the item that closed the menu lands behind it', async ({
  page,
  playgroundUrl,
}) => {
  await openPage(page, playgroundUrl, 'kind=dropdown')
  const host = HOSTS[0]
  if (!host) throw new Error('No host')
  await host.reach(page)
  const surface = await openWithKey(page, host)
  const box = await page.getByRole('menuitem', { name: 'Delete' }).boundingBox()
  if (!box) throw new Error('The item is not laid out')
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.click(x, y)
  await expectExiting(surface)
  await page.mouse.click(x, y)
  await expect(page.getByTestId('deleted')).toHaveText('1')
})

for (const mode of ['portaled', 'inline'] as const) {
  const inline = mode === 'inline' ? '&inline' : ''

  test(`${mode}: moving along a menubar leaves no fading menus`, async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, `kind=menubar${inline}`)
    await trigger(page).focus()
    await page.keyboard.press('Enter')
    const menus = page.getByRole('menu', { includeHidden: true })
    const first = (name: string) =>
      page.getByTestId(`${name}-content`).getByRole('menuitem', {
        name: 'Delete',
      })
    await expect(first('File')).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(first('Edit')).toBeFocused()
    await expect(menus).toHaveCount(1)
    await page.keyboard.press('ArrowRight')
    await expect(first('View')).toBeFocused()
    await expect(menus).toHaveCount(1)

    // One Escape closes the bar's only layer.
    await settle(page)
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('View-trigger')).toBeFocused()
    await expectExiting(page.getByTestId('View-content'))

    // A menu that is already fading goes when a sibling opens, and stays
    // gone when that one closes.
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('Enter')
    await expect(first('Edit')).toBeFocused()
    await expect(menus).toHaveCount(1)
    await settle(page)
    await page.keyboard.press('Escape')
    await expectExiting(page.getByTestId('Edit-content'))
    await expect(menus).toHaveCount(1)
  })

  test(`${mode}: a sibling submenu replaces the open one at once`, async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, `kind=dropdown${inline}`)
    await openShare(page)
    await page.keyboard.press('ArrowRight')
    const share = page.getByTestId('File-Share-content')
    const exported = page.getByTestId('File-Export-content')
    await expect(share).toHaveAttribute('data-state', 'open')
    await page.getByRole('menuitem', { name: 'Export', exact: true }).click()
    await expect(exported).toHaveAttribute('data-state', 'open')
    await expect(share).toHaveCount(0)

    // Also when the first one was already fading.
    await settle(page)
    await page.keyboard.press('Escape')
    await expectExiting(exported)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowRight')
    await expect(share).toHaveAttribute('data-state', 'open')
    await expect(exported).toHaveCount(0)
  })

  test(`${mode}: a menu takes its open submenus with it`, async ({
    page,
    playgroundUrl,
  }) => {
    await openPage(page, playgroundUrl, `kind=dropdown${inline}`)
    await openShare(page)
    await page.keyboard.press('ArrowRight')
    await expect(
      page.getByRole('menuitem', { name: 'Share link' }),
    ).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    await expect(
      page.getByRole('menuitem', { name: 'Share by mail' }),
    ).toBeFocused()
    await settle(page)
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('after')).toBeFocused()
    for (const id of [
      'File-content',
      'File-Share-content',
      'File-Share-more-content',
    ]) {
      await expectExiting(page.getByTestId(id))
    }
    // Ending only the root's exit removes the whole branch.
    await page.getByTestId('File-content').evaluate((element) => {
      for (const animation of element.getAnimations()) animation.finish()
    })
    await expect(page.getByRole('menu', { includeHidden: true })).toHaveCount(0)
  })
}

test('a context menu reopened elsewhere is not painted at the old point', async ({
  page,
  playgroundUrl,
}) => {
  await openPage(page, playgroundUrl, 'kind=context')
  const box = await trigger(page).boundingBox()
  if (!box) throw new Error('The trigger is not laid out')
  const from = { x: box.x + 4, y: box.y + 4 }
  const to = { x: box.x + box.width - 4, y: box.y + box.height - 4 }
  const surface = page.getByTestId('File-content')
  await page.mouse.click(from.x, from.y, { button: 'right' })
  await expect(surface).toHaveAttribute('data-state', 'open')
  await settle(page)
  const left = await surface.evaluate((element) => element.style.left)
  await page.keyboard.press('Escape')
  await expectExiting(surface)

  const painted = await surface.evaluateHandle((element) => {
    const record: string[] = []
    const frame = (): void => {
      if (element.dataset['state'] === 'open') record.push(element.style.left)
      if (element.isConnected) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
    return record
  })
  await page.mouse.click(to.x, to.y, { button: 'right' })
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
  await expect
    .poll(() => painted.evaluate((record) => record.length))
    .toBeGreaterThan(2)
  expect(await painted.jsonValue()).not.toContain(left)
})

test('a headless menu without motion goes in the frame it closes', async ({
  page,
  playgroundUrl,
}) => {
  await openPage(page, playgroundUrl, 'kind=dropdown&headless')
  await trigger(page).focus()
  await page.keyboard.press('Enter')
  const surface = page.getByTestId('File-content')
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
  const isRendered = await surface.evaluate(async (element) => {
    element.ownerDocument.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    await new Promise(requestAnimationFrame)
    return element.isConnected
  })
  expect(isRendered).toBe(false)
})
