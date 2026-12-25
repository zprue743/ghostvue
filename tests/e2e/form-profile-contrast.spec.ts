import type { Page } from '@playwright/test'

import {
  AxeBuilder,
  waitForAnimationsToSettle,
  waitForExamplePreview,
} from '../support'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Text contrast in the themed profile form, with its error messages showing.
 * Inputs fade between modes, so a scan right after a mode switch can read a
 * gray text on a gray fill that is on screen for a few frames. These wait for
 * the final colors, and the last test shows why that wait matters.
 */
const modes = ['light', 'dark'] as const
const fieldNames = [
  'Display name',
  'Support email',
  'Seat limit',
  'Billing postal code',
  'Webhook URL 1',
  'Organization ID',
] as const

async function openInvalidForm(page: Page, url: string) {
  const preview = await waitForExamplePreview(
    page,
    url,
    'form/profile-schema',
    { mode: 'light' },
  )
  await preview.getByLabel('Support email').fill('not-an-email')
  await preview.getByLabel('Seat limit').fill('none')
  await page.keyboard.press('Enter')
  await expect(preview.getByLabel('Support email')).toBeFocused()
  await expect(
    preview.getByText('Enter an address like team@company.com.'),
  ).toBeVisible()
  await expect(
    preview.getByText('Seat limit must be a whole number of at least 1.'),
  ).toBeVisible()
  return preview
}

async function setMode(page: Page, mode: string): Promise<void> {
  await page.evaluate((value) => {
    for (const host of document.querySelectorAll('[data-ghost-mode]')) {
      host.setAttribute('data-ghost-mode', value)
    }
    document.documentElement.setAttribute('data-ghost-mode', value)
  }, mode)
}

/** Every text node axe measured in the preview, with its rendered ratio. */
async function measureContrast(page: Page) {
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .withRules(['color-contrast'])
    .analyze()
  const read = (rules: typeof results.passes) =>
    rules.flatMap((rule) =>
      rule.nodes.map((node) => {
        const data = node.any[0]?.data as
          | {
              fgColor: string
              bgColor: string
              contrastRatio: number
              messageKey: string | null
            }
          | undefined
        return { target: node.target.join(' '), ...data }
      }),
    )
  return {
    failures: read(results.violations),
    unknown: read(results.incomplete),
    passes: read(results.passes),
  }
}

test.describe('Themed profile form contrast', () => {
  for (const mode of modes) {
    test(`text and error messages reach 4.5:1 in ${mode} mode`, async ({
      page,
      playgroundUrl,
    }, testInfo) => {
      const preview = await openInvalidForm(page, playgroundUrl)
      await setMode(page, mode)
      await waitForAnimationsToSettle(page, 'body')

      const { failures, unknown, passes } = await measureContrast(page)
      await testInfo.attach(`contrast-${mode}.json`, {
        body: JSON.stringify(passes, null, 2),
        contentType: 'application/json',
      })
      expect(failures).toEqual([])
      // axe can't read text on a gradient. The token contrast check covers the
      // gradient stops of the one button that has one.
      expect(unknown.map((text) => text.messageKey)).toEqual(['bgGradient'])
      expect(
        Math.min(...passes.map((text) => text.contrastRatio ?? 0)),
      ).toBeGreaterThanOrEqual(4.5)

      // axe skips disabled controls, so check that the others were measured.
      const measured = passes.map((text) => text.target)
      for (const name of fieldNames.slice(0, -1)) {
        const id = await preview.getByLabel(name).getAttribute('id')
        expect(measured).toContain(`#${id ?? 'missing'}`)
      }
    })
  }

  test('a scan during the mode fade sees colors that the settled form never shows', async ({
    page,
    playgroundUrl,
  }) => {
    await openInvalidForm(page, playgroundUrl)
    await waitForAnimationsToSettle(page, 'body')
    // Hold every fade part way, as a slow runner can. The switch and the hold
    // share one call, so no fade can finish in between.
    await page.evaluate(() => {
      for (const host of document.querySelectorAll('[data-ghost-mode]')) {
        host.setAttribute('data-ghost-mode', 'dark')
      }
      for (const animation of document.getAnimations()) {
        const { duration } = animation.effect?.getComputedTiming() ?? {}
        animation.pause()
        animation.currentTime = Number(duration) * 0.3
      }
    })
    expect((await measureContrast(page)).failures.length).toBeGreaterThan(0)

    await page.evaluate(() => {
      for (const animation of document.getAnimations()) animation.play()
    })
    await waitForAnimationsToSettle(page, 'body')
    expect((await measureContrast(page)).failures).toEqual([])
  })
})
