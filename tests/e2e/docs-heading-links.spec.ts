import type { Page } from '@playwright/test'

import { docsTest as test, expect } from '../support/docs'

/*
 * A link to a heading on another page. The examples above the heading load
 * after the page and push it down, so the page has to follow it.
 */

/** Holds back example chunks until the returned function is called. */
async function holdExampleChunks(page: Page): Promise<() => void> {
  let release: () => void = () => undefined
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/assets/chunks/*.js', async (route) => {
    await released
    await route.continue()
  })
  return release
}

async function openComboboxGuide(page: Page, docsUrl: string): Promise<void> {
  await page.goto(`${docsUrl}/components/combobox`, {
    waitUntil: 'networkidle',
  })
}

/**
 * Follow the link and wait until the Select page has scrolled to the heading.
 * The Combobox page has a heading with the same id, so the heading alone does
 * not show that the new page is there.
 */
async function followLinkToSelect(page: Page): Promise<void> {
  await page
    .locator('main a[href$="/select#multiple-selection"]')
    .first()
    .click()
  await expect(page.locator('main h1')).toContainText('Select')
  await expect(page.locator('#multiple-selection')).toBeInViewport()
}

/**
 * Where the heading is once a frame is done. The page corrects its scroll
 * position inside a frame, so a read between two frames can see it too early.
 */
async function headingTop(page: Page): Promise<number> {
  return page.locator('#multiple-selection').evaluate(
    (heading) =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() =>
          setTimeout(() => {
            resolve(heading.getBoundingClientRect().top)
          }),
        )
      }),
  )
}

/** Every example on the page shows its demo, and nothing is still loading. */
async function expectExamplesLoaded(page: Page): Promise<void> {
  await expect
    .poll(() =>
      page
        .locator('.ghost-example__stage')
        .evaluateAll((stages) =>
          stages.every(
            (stage) =>
              stage.childElementCount > 0 &&
              !stage.querySelector('.ghost-example__status'),
          ),
        ),
    )
    .toBe(true)
}

test.describe('links to a heading on another page', () => {
  test('the heading stays in view while the examples above it load @cross-browser', async ({
    page,
    docsUrl,
  }) => {
    await openComboboxGuide(page, docsUrl)
    const release = await holdExampleChunks(page)
    await followLinkToSelect(page)
    const before = await headingTop(page)
    const height = () =>
      page.evaluate(() => document.documentElement.scrollHeight)
    const emptyHeight = await height()

    release()
    await expectExamplesLoaded(page)
    // The examples did push the page, or this would prove nothing.
    expect(await height()).toBeGreaterThan(emptyHeight + 500)
    expect(Math.abs((await headingTop(page)) - before)).toBeLessThanOrEqual(2)
  })

  test('a reader who scrolls in the meantime is not pulled back', async ({
    page,
    docsUrl,
  }) => {
    await openComboboxGuide(page, docsUrl)
    const release = await holdExampleChunks(page)
    await followLinkToSelect(page)

    await page.mouse.move(640, 400)
    await page.mouse.wheel(0, -100_000)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

    release()
    await expectExamplesLoaded(page)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('Back returns to where the reader was, not to the heading in the URL', async ({
    page,
    docsUrl,
  }) => {
    await openComboboxGuide(page, docsUrl)
    await followLinkToSelect(page)
    await expectExamplesLoaded(page)
    await page.mouse.move(640, 400)
    await page.mouse.wheel(0, -100_000)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
    await page.mouse.wheel(0, 300)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(300)

    await page.locator('.VPNav a[href="/components/"]').first().click()
    await expect(page).toHaveURL(/\/components\/$/)
    await page.goBack()
    await expect(page).toHaveURL(/#multiple-selection$/)
    await expectExamplesLoaded(page)
    expect(await page.evaluate(() => window.scrollY)).toBe(300)
  })
})
