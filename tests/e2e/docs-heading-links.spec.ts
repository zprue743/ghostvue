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

const linkToSelect = 'main a[href$="/select#multiple-selection"]'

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
    await page.locator(linkToSelect).first().click()
    const heading = page.locator('#multiple-selection')
    await expect(heading).toBeInViewport()
    const before = await heading.boundingBox()
    const height = () =>
      page.evaluate(() => document.documentElement.scrollHeight)
    const emptyHeight = await height()

    release()
    await expectExamplesLoaded(page)
    // The examples did push the page, or this would prove nothing.
    expect(await height()).toBeGreaterThan(emptyHeight + 500)
    const after = await heading.boundingBox()
    expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(2)
  })

  test('a reader who scrolls in the meantime is not pulled back', async ({
    page,
    docsUrl,
  }) => {
    await openComboboxGuide(page, docsUrl)
    const release = await holdExampleChunks(page)
    await page.locator(linkToSelect).first().click()
    await expect(page.locator('#multiple-selection')).toBeInViewport()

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
    await page.locator(linkToSelect).first().click()
    await expect(page.locator('#multiple-selection')).toBeInViewport()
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
