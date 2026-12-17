import type { Locator, Page } from '@playwright/test'

import { AxeBuilder, waitForExamplePreview } from '../support'
import {
  gotoPlayground,
  playgroundTest as test,
  expect,
} from '../support/playground'

/** The `<label>` card root around a radio or checkbox input. */
function cardOf(input: Locator): Locator {
  return input.locator('xpath=ancestor::label[1]')
}

async function clickPadding(card: Locator): Promise<void> {
  // Top-right corner of the card, inside the border and padding, away from the
  // indicator, the label text and the description text.
  const box = await card.boundingBox()
  if (!box) throw new Error('card has no layout box')
  await card.page().mouse.click(box.x + box.width - 6, box.y + 6)
}

async function indicatorOutline(input: Locator): Promise<string> {
  return input.evaluate(
    (element) => getComputedStyle(element, '::before').outlineStyle,
  )
}

async function openRoomChooser(page: Page, playgroundUrl: string) {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'radio-group/room-chooser',
  )
  const radio = (name: string) => preview.getByRole('radio', { name })
  return { preview, radio }
}

test.describe('choice cards', () => {
  test('room chooser selects from any part of a card and keeps radio keyboard behavior', async ({
    page,
    playgroundUrl,
  }) => {
    const { preview, radio } = await openRoomChooser(page, playgroundUrl)
    const ocean = radio('Ocean suite')
    const garden = radio('Garden room')
    const loft = radio('Loft')
    const family = radio('Family suite')

    // Name is the default slot only; the detail line is the description.
    await expect(ocean).toBeChecked()
    await expect(ocean).toHaveAccessibleName('Ocean suite')
    await expect(ocean).toHaveAccessibleDescription(
      'King bed · Sleeps 2 · $240 a night',
    )
    await expect(cardOf(ocean)).toHaveAttribute('data-state', 'checked')
    await expect(loft).toBeDisabled()
    await expect(cardOf(loft)).toHaveAttribute('data-disabled', '')

    // Description line, label text, and bare padding each select the card.
    await cardOf(family).locator('[data-part="description"]').click()
    await expect(family).toBeChecked()
    await expect(cardOf(family)).toHaveAttribute('data-state', 'checked')
    await expect(cardOf(ocean)).not.toHaveAttribute('data-state')

    await cardOf(garden).locator('[data-part="label"]').click()
    await expect(garden).toBeChecked()

    await clickPadding(cardOf(ocean))
    await expect(ocean).toBeChecked()

    // A disabled card ignores clicks.
    await clickPadding(cardOf(loft))
    await cardOf(loft).locator('[data-part="label"]').click({ force: true })
    await expect(loft).not.toBeChecked()
    await expect(ocean).toBeChecked()

    // Tab enters the group on the selected radio, and the card draws the one
    // focus ring.
    await preview.locator('legend').click()
    await page.keyboard.press('Tab')
    await expect(ocean).toBeFocused()
    await expect(cardOf(ocean)).toHaveCSS('outline-style', 'solid')
    expect(await indicatorOutline(ocean)).toBe('none')

    // Arrows move and select, skipping the sold-out loft.
    await page.keyboard.press('ArrowUp')
    await expect(garden).toBeFocused()
    await expect(garden).toBeChecked()
    await page.keyboard.press('ArrowDown')
    await expect(ocean).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(family).toBeFocused()
    await expect(family).toBeChecked()
    await expect(cardOf(family)).toHaveAttribute('data-state', 'checked')

    // Space on the selected radio keeps it selected.
    await page.keyboard.press('Space')
    await expect(family).toBeChecked()

    // Enter submits the owning form natively.
    await page.keyboard.press('Enter')
    await expect(preview.getByRole('status')).toHaveText(
      'Submitted room=family',
    )

    // Native reset restores the defaultValue seed.
    await preview.getByRole('button', { name: 'Reset' }).click()
    await expect(ocean).toBeChecked()
    await expect(cardOf(ocean)).toHaveAttribute('data-state', 'checked')
    await expect(cardOf(family)).not.toHaveAttribute('data-state')

    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })

  test('room extras give each checkbox card its own tab stop and toggle with Space', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox-group/room-extras',
    )
    const breakfast = preview.getByRole('checkbox', { name: 'Breakfast' })
    const late = preview.getByRole('checkbox', { name: 'Late checkout' })
    const parking = preview.getByRole('checkbox', { name: 'Parking' })
    const status = preview.getByRole('status')

    await expect(late).toHaveAccessibleDescription('Leave at 2 PM · $30')
    await expect(breakfast).toBeChecked()
    await expect(cardOf(breakfast)).toHaveAttribute('data-state', 'checked')

    await preview.locator('legend').click()
    await page.keyboard.press('Tab')
    await expect(breakfast).toBeFocused()
    await expect(cardOf(breakfast)).toHaveCSS('outline-style', 'solid')
    expect(await indicatorOutline(breakfast)).toBe('none')
    await page.keyboard.press('Tab')
    await expect(late).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(parking).toBeFocused()

    // Arrow keys do nothing for checkboxes.
    await page.keyboard.press('ArrowUp')
    await expect(parking).toBeFocused()
    await expect(parking).not.toBeChecked()

    await page.keyboard.press('Space')
    await expect(parking).toBeChecked()
    await expect(status).toHaveText('Extras: breakfast, parking')

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(breakfast).toBeFocused()
    await page.keyboard.press('Space')
    await expect(breakfast).not.toBeChecked()
    await expect(cardOf(breakfast)).not.toHaveAttribute('data-state')
    await expect(status).toHaveText('Extras: parking')

    // Enter does not toggle a checkbox.
    await page.keyboard.press('Enter')
    await expect(breakfast).not.toBeChecked()

    await clickPadding(cardOf(late))
    await expect(late).toBeChecked()
    await expect(status).toHaveText('Extras: parking, late-checkout')

    const results = await new AxeBuilder({ page }).analyze()
    expect(results.violations).toEqual([])
  })

  test('plan and add-ons shows an error on an empty plan, then totals both groups', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'radio-card/plan-and-add-ons',
    )
    const planGroup = preview.getByRole('group', { name: 'Plan' })
    const solo = preview.getByRole('radio', { name: 'Solo' })
    const team = preview.getByRole('radio', { name: 'Team' })
    const storage = preview.getByRole('checkbox', { name: 'Extra storage' })
    const sso = preview.getByRole('checkbox', { name: 'Single sign-on' })
    const status = preview.getByRole('status')
    const submit = preview.getByRole('button', { name: 'Continue' })

    // An empty submit marks the group, describes it, and moves focus there.
    await submit.click()
    await expect(planGroup).toHaveAttribute('aria-invalid', 'true')
    await expect(planGroup).toHaveAccessibleDescription(
      'Choose a plan to continue.',
    )
    await expect(solo).toBeFocused()
    await expect(solo).not.toBeChecked()
    const invalidAxe = await new AxeBuilder({ page }).analyze()
    expect(invalidAxe.violations).toEqual([])

    // Choosing a plan from the keyboard clears the error.
    await page.keyboard.press('ArrowDown')
    await expect(team).toBeFocused()
    await expect(team).toBeChecked()
    await expect(planGroup).not.toHaveAttribute('aria-invalid', 'true')
    await expect(preview.getByText('Choose a plan to continue.')).toHaveCount(0)
    await expect(status).toHaveText('Team: $40 a month')

    // One Tab leaves the radio group for the first add-on card.
    await page.keyboard.press('Tab')
    await expect(storage).toBeFocused()
    await page.keyboard.press('Space')
    await expect(storage).toBeChecked()
    await expect(status).toHaveText('Team + Extra storage: $48 a month')

    // The disabled add-on ignores clicks and is skipped by Tab.
    await expect(sso).toBeDisabled()
    await cardOf(sso).locator('[data-part="label"]').click({ force: true })
    await expect(sso).not.toBeChecked()
    await storage.focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(submit).toBeFocused()
  })

  test('cards inside a disabled fieldset look disabled and ignore clicks without data-disabled', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlayground(page, playgroundUrl)
    const section = page.getByTestId('choice-card-section')
    const coast = page.getByTestId('choice-card-fieldset-coast')
    const mountain = page.getByTestId('choice-card-fieldset-mountain')
    const tolls = page.getByTestId('choice-card-fieldset-tolls')

    await expect(coast).toBeDisabled()
    await expect(cardOf(mountain)).not.toHaveAttribute('data-disabled')
    await expect(cardOf(mountain)).toHaveCSS('cursor', 'not-allowed')
    await expect(cardOf(mountain)).not.toHaveCSS('opacity', '1')

    await cardOf(mountain).click({ force: true })
    await cardOf(tolls).click({ force: true })
    await expect(mountain).not.toBeChecked()
    await expect(tolls).not.toBeChecked()
    await expect(page.getByTestId('choice-card-fieldset-values')).toHaveText(
      'Route: coast; extras: ferry',
    )

    const results = await new AxeBuilder({ page })
      .include('[data-testid="choice-card-section"]')
      .analyze()
    expect(results.violations).toEqual([])
    await expect(section).toBeVisible()
  })
})

test.describe('choice card visual baselines', { tag: '@visual' }, () => {
  test.use({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
  })

  for (const forced of [false, true]) {
    const suffix = forced ? '-forced-colors' : ''

    test(`state gallery matches snapshots in light and dark${forced ? ' with forced colors' : ''}`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({
        reducedMotion: 'reduce',
        ...(forced ? { forcedColors: 'active' as const } : {}),
      })
      await gotoPlayground(page, playgroundUrl)
      await page.evaluate(() => document.fonts.ready)

      for (const mode of ['light', 'dark'] as const) {
        const shot = page.getByTestId(`choice-card-shot-${mode}`)
        const selected = shot.getByRole('radio', { name: 'Overnight' })
        await expect(cardOf(selected)).toHaveAttribute('data-state', 'checked')
        if (forced) {
          await expect(cardOf(selected)).toHaveCSS(
            'border-top-width',
            /^2(\.\d+)?px$/,
          )
        }
        await shot.scrollIntoViewIfNeeded()
        await expect(shot).toHaveScreenshot(
          `choice-card-states${suffix}-${mode}.png`,
          { animations: 'disabled' },
        )
      }
    })
  }
})
