import type { Locator } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostMeter browser evidence (docs/components/meter-spec.md, "Test plan"), on
 * the registered examples.
 */

const STORAGE = 'meter/storage-quota' satisfies GhostExampleId
const BATTERY = 'meter/battery-levels' satisfies GhostExampleId

/** The filled part of the track, and which side it starts from. */
function fillOf(meter: Locator) {
  return meter.evaluate((root) => {
    const track = root.getBoundingClientRect()
    const fill = root.firstElementChild?.getBoundingClientRect()
    if (!fill) throw new Error('Expected an indicator')
    return {
      share: fill.width / track.width,
      fromLeft: fill.left - track.left,
      fromRight: track.right - fill.right,
    }
  })
}

test.describe('GhostMeter @component:GhostMeter', () => {
  test('the level is readable without color, in visible text and in the value text @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, STORAGE)
    const meter = preview.getByRole('meter', { name: 'Team storage' })
    const upload = preview.getByRole('button', { name: 'Upload 5 GB' })

    const steps = [
      { text: '38 of 50 GB used, filling up', level: 'suboptimum', now: '38' },
      { text: '43 of 50 GB used, filling up', level: 'suboptimum', now: '43' },
      { text: '48 of 50 GB used, almost full', level: 'critical', now: '48' },
      // Over the end of the range: the bar is full, the text is honest.
      {
        text: '53 of 50 GB used, over the limit',
        level: 'critical',
        now: '50',
      },
    ]
    for (const [index, { text, level, now }] of steps.entries()) {
      if (index > 0) await upload.press('Enter')
      await expect(meter).toHaveAttribute('aria-valuetext', text)
      await expect(preview.getByText(text, { exact: true })).toBeVisible()
      await expect(meter).toHaveAttribute('data-level', level)
      await expect(meter).toHaveAttribute('aria-valuenow', now)
      expect((await fillOf(meter)).share).toBeCloseTo(Number(now) / 50, 1)
    }
  })

  test('a missing reading has text and no meter, and no meter is a tab stop', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, BATTERY)
    await expect(preview.getByRole('meter')).toHaveCount(3)
    await expect(preview.getByText('Not reported yet')).toBeVisible()
    await expect(
      preview.getByRole('meter', { name: 'Cellar sensor' }),
    ).toHaveCount(0)
    await expect(preview.locator('.ghost-meter[tabindex]')).toHaveCount(0)
  })

  test('fills from the inline start in LTR and RTL @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, STORAGE)
    const meter = preview.getByRole('meter')
    const ltr = await fillOf(meter)
    expect(ltr.fromLeft).toBeCloseTo(0, 0)
    expect(ltr.fromRight).toBeGreaterThan(10)
    await preview.evaluate((element) => {
      element.setAttribute('dir', 'rtl')
    })
    const rtl = await fillOf(meter)
    expect(rtl.fromRight).toBeCloseTo(0, 0)
    expect(rtl.fromLeft).toBeGreaterThan(10)
  })

  test('forced colors: fill, track and outline differ, and the text keeps the level', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await waitForExamplePreview(page, playgroundUrl, BATTERY)
    const meter = preview.getByRole('meter', { name: 'Garage sensor' })
    const colors = await meter.evaluate((root) => {
      const fill = root.firstElementChild
      if (!fill) throw new Error('Expected an indicator')
      const style = getComputedStyle(root)
      return {
        track: style.backgroundColor,
        outline: style.outlineColor,
        outlineStyle: style.outlineStyle,
        fill: getComputedStyle(fill).backgroundColor,
      }
    })
    expect(colors.fill).not.toBe(colors.track)
    expect(colors.outline).not.toBe(colors.track)
    expect(colors.outlineStyle).toBe('solid')
    await expect(preview.getByText('9%, replace now')).toBeVisible()
  })

  for (const mode of ['light', 'dark'] as const) {
    test(`axe (${mode}): every level, over the limit, and a missing reading`, async ({
      page,
      playgroundUrl,
    }) => {
      const include = '[data-testid="ghost-example-preview"]'
      await waitForExamplePreview(page, playgroundUrl, BATTERY, mode)
      await expectNoAxeViolations(page, { include, exampleId: BATTERY, mode })
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        STORAGE,
        mode,
      )
      const upload = preview.getByRole('button', { name: 'Upload 5 GB' })
      for (let presses = 0; presses < 3; presses += 1) await upload.click()
      await expect(preview.getByRole('meter')).toHaveAttribute(
        'data-level',
        'critical',
      )
      await expectNoAxeViolations(page, { include, exampleId: STORAGE, mode })
    })
  }
})
