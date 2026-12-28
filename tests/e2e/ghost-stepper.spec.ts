import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import {
  expect,
  gotoPlayground,
  playgroundTest as test,
} from '../support/playground'

/*
 * GhostStepper keyboard, focus and wizard evidence
 * (docs/components/stepper-spec.md, "Test plan"). The booking walkthrough
 * runs on examples/stepper/booking-wizard; focus repair and RTL run on the
 * playground StepperReference fixture. Every case presses the documented key
 * and asserts real focus.
 */

/** Progress changes the playground fixture exposes for focus-repair tests. */
interface StepperHooks {
  __ghostStepper: { unpackAll: () => void; packAll: () => void }
}

const EXAMPLES = [
  'stepper/booking-wizard',
  'stepper/basic',
  'stepper/vertical',
  'stepper/status-only',
  'stepper/running-job',
  'stepper/custom-indicator',
] as const satisfies readonly GhostExampleId[]

function triggers(stepper: Locator): Locator {
  return stepper.locator(':scope > ol > li > [data-part="trigger"]')
}

/** A trigger by its full accessible name, which starts with "Step N of M". */
function step(stepper: Locator, position: number, label: string): Locator {
  return stepper.getByRole('button', {
    name: new RegExp(`^Step ${String(position)} of \\d+, ${label}\\b`),
  })
}

/**
 * Expected trigger name. Browsers insert a space where the visually hidden
 * position and status parts (absolutely positioned, so block-level) meet the
 * label, so Chromium computes "Dates , Completed" for "Dates, Completed".
 * Speech output is the same; the comparison ignores only that space.
 */
function accName(name: string): RegExp {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`^${escaped.replaceAll(', ', ' ?, ')}$`)
}

async function openWizard(page: Page, playgroundUrl: string) {
  await waitForExamplePreview(page, playgroundUrl, 'stepper/booking-wizard')
  const stepper = page.getByRole('navigation', { name: 'Booking steps' })
  await expect(stepper).toBeVisible()
  const heading = page.locator('#booking-step-heading')
  return { stepper, heading }
}

/** Types an ISO date into a date picker field and commits it with Enter. */
async function typeDate(page: Page, label: string, iso: string): Promise<void> {
  const input = page.getByRole('textbox', { name: label, exact: true })
  await input.fill(iso)
  await input.press('Enter')
}

async function fillDates(page: Page): Promise<void> {
  await typeDate(page, 'Check-in', '2026-12-12')
  await typeDate(page, 'Check-out', '2026-12-14')
}

/** From a fresh wizard, completes Dates, Guests and Room and lands on Contact. */
async function reachContact(page: Page, heading: Locator): Promise<void> {
  const next = page.getByRole('button', { name: 'Next' })
  await fillDates(page)
  await next.click()
  await expect(heading).toHaveText('Guests')
  await next.click()
  await expect(heading).toHaveText('Room')
  // The question names the group, not only the step heading above it.
  await page
    .getByRole('group', { name: 'Room', exact: true })
    .getByRole('radio', { name: /Deluxe king/ })
    .check()
  await next.click()
  await expect(heading).toHaveText('Contact')
}

test.describe('GhostStepper @component:GhostStepper', () => {
  test('keyboard: Tab and Shift+Tab visit the enabled triggers in order; Enter and Space activate', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'stepper/vertical')
    const stepper = page.getByRole('navigation', {
      name: 'Onboarding checklist',
    })
    const profile = step(stepper, 1, 'Complete your profile')
    const calendar = step(stepper, 2, 'Connect a calendar')
    const hours = step(stepper, 3, 'Set working hours')
    const billing = step(stepper, 4, 'Add billing details')
    await expect(billing).toBeDisabled()
    await expect(calendar).toHaveAttribute('aria-current', 'step')

    await profile.focus()
    await page.keyboard.press('Tab')
    await expect(calendar).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(hours).toBeFocused()
    // The disabled Billing step is skipped: Tab leaves the stepper.
    await page.keyboard.press('Tab')
    await expect(hours).not.toBeFocused()
    await expect(billing).not.toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(hours).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(calendar).toBeFocused()

    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(hours).toHaveAttribute('aria-current', 'step')
    await expect(hours).toBeFocused()
    await expect(calendar).not.toHaveAttribute('aria-current')

    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(profile).toBeFocused()
    await page.keyboard.press('Space')
    await expect(profile).toHaveAttribute('aria-current', 'step')
    await expect(profile).toBeFocused()
    await expect(page.getByText('Open task: profile')).toBeVisible()

    // Enter on the current step is a no-op.
    await page.keyboard.press('Enter')
    await expect(profile).toHaveAttribute('aria-current', 'step')
  })

  test('status only: nothing is focusable and the current step keeps aria-current', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'stepper/status-only')
    const list = page.getByRole('list', { name: 'Checkout progress' })
    await expect(list).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(list.getByRole('button')).toHaveCount(0)
    await expect(list.locator('[aria-current="step"]')).toContainText(
      'Step 3 of 4, Payment',
    )
  })

  test('running job: the current step spins, says so in text, and the status line follows the job', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'stepper/running-job')
    const list = page.getByRole('list', { name: 'Publish steps' })
    const items = list.getByRole('listitem')
    const spinner = list.locator('.ghost-spinner')
    // Scoped to the example: the spinner's own status role is aria-hidden.
    const status = page.getByRole('status')
    const button = page.getByRole('button', { name: 'Finish step' })

    await expect(items.nth(0)).toContainText('Install packages, Completed')
    await expect(items.nth(2)).toContainText('Step 3 of 4, Run tests')
    await expect(items.nth(2)).toContainText('Running now')
    await expect(items.nth(2).locator('.ghost-spinner')).toBeVisible()
    await expect(spinner).toHaveCount(1)
    await expect(status).toHaveText('Step 3 of 4 is running')

    // The ring takes the filled indicator's text color, not its fill.
    const colors = await spinner.evaluate((element) => {
      const indicator = element.closest('[data-part="indicator"]')
      return {
        ring: getComputedStyle(element).color,
        text: indicator && getComputedStyle(indicator).color,
        fill: indicator && getComputedStyle(indicator).backgroundColor,
      }
    })
    expect(colors.ring).toBe(colors.text)
    expect(colors.ring).not.toBe(colors.fill)

    await button.focus()
    await page.keyboard.press('Enter')
    await expect(status).toHaveText('Step 4 of 4 is running')
    await expect(items.nth(2)).toContainText('Run tests, Completed')
    await expect(items.nth(3).locator('.ghost-spinner')).toBeVisible()

    await page.keyboard.press('Enter')
    await expect(status).toHaveText('All 4 steps finished')
    await expect(spinner).toHaveCount(0)
    await expect(list).not.toContainText('Running now')
    await expect(page.getByRole('button', { name: 'Run again' })).toBeFocused()
  })

  test('booking wizard: validation blocks a forward move, Next moves after a valid step, focus lands on the heading', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper, heading } = await openWizard(page, playgroundUrl)
    const next = page.getByRole('button', { name: 'Next' })
    const dates = step(stepper, 1, 'Dates')
    const guests = step(stepper, 2, 'Guests')
    const room = step(stepper, 3, 'Room')

    // Fresh wizard: only step 1 is reachable.
    await expect(dates).toBeEnabled()
    for (const locked of [guests, room]) await expect(locked).toBeDisabled()

    await next.click()
    await expect(page.getByText('Choose a check-in date.')).toBeVisible()
    await expect(heading).toHaveText('Dates')
    await expect(next).toBeFocused()
    await expect(dates).toHaveAccessibleName(
      accName('Step 1 of 5, Dates, Has errors'),
    )
    await expect(dates.locator('xpath=..')).toHaveAttribute('data-invalid', '')

    await fillDates(page)
    await next.click()
    await expect(heading).toHaveText('Guests')
    await expect(heading).toBeFocused()
    await expect(dates).toHaveAccessibleName(
      accName('Step 1 of 5, Dates, Completed'),
    )
    await expect(guests).toHaveAttribute('aria-current', 'step')
    await expect(room).toBeDisabled()

    // Go back freely; the frontier (Guests) stays reachable, Room does not.
    await dates.focus()
    await page.keyboard.press('Enter')
    await expect(heading).toHaveText('Dates')
    await expect(heading).toBeFocused()
    await expect(guests).toBeEnabled()
    await expect(room).toBeDisabled()
  })

  test('booking wizard: jump to a completed step, then a server error marks the Contact step', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper, heading } = await openWizard(page, playgroundUrl)
    await reachContact(page, heading)

    // On Contact with steps 1 to 3 complete: back to Dates, then to Room.
    await step(stepper, 1, 'Dates').click()
    await expect(heading).toHaveText('Dates')
    const room = step(stepper, 3, 'Room')
    await expect(room).toHaveAccessibleName(
      accName('Step 3 of 5, Room, Completed'),
    )
    await room.click()
    await expect(heading).toHaveText('Room')
    await expect(heading).toBeFocused()

    await page.getByRole('button', { name: 'Next' }).click()
    await expect(heading).toHaveText('Contact')
    await page.getByLabel('Name').fill('Jordan Lee')
    await page.getByLabel('Email').fill('taken@example.com')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(heading).toHaveText('Review')

    await page.getByRole('button', { name: 'Confirm booking' }).click()
    await expect(heading).toHaveText('Contact')
    const email = page.getByLabel('Email')
    await expect(email).toBeFocused()
    await expect(
      page.getByText('This email already has a booking.', { exact: false }),
    ).toBeVisible()
    const contact = step(stepper, 4, 'Contact')
    await expect(contact).toHaveAccessibleName(
      accName('Step 4 of 5, Contact, Has errors'),
    )
    await expect(contact).toHaveAttribute('aria-current', 'step')
    await expect(contact).toHaveAttribute('data-invalid', '')
    await expect(contact).toHaveAttribute('data-completed', '')

    // Correcting another field does not hide the server's answer.
    await page.getByLabel('Name').fill('Jordan Li')
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(
      page.getByText('This email already has a booking.', { exact: false }),
    ).toBeVisible()

    // Fixing the email clears the error and the booking goes through.
    await email.fill('jordan@example.com')
    await expect(contact).toHaveAccessibleName(accName('Step 4 of 5, Contact'))
    await page.getByRole('button', { name: 'Next' }).click()
    await page.getByRole('button', { name: 'Confirm booking' }).click()
    await expect(page.getByRole('status')).toContainText(
      'Confirmation sent to jordan@example.com',
    )
    await expectNoAxeViolations(page, { exampleId: 'stepper/booking-wizard' })
  })

  test('booking wizard: focus stays on the activated trigger while an async move is pending', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper, heading } = await openWizard(page, playgroundUrl)
    await fillDates(page)
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(heading).toHaveText('Guests')
    await step(stepper, 1, 'Dates').click()
    await expect(heading).toHaveText('Dates')

    // Guests is the frontier: activating it validates Dates first (async).
    const guests = step(stepper, 2, 'Guests')
    await guests.focus()
    await page.keyboard.press('Enter')
    await expect(guests).toBeFocused()
    await expect(heading).toHaveText('Dates')
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe(
      'BUTTON',
    )
    await expect(heading).toHaveText('Guests')
    await expect(heading).toBeFocused()
  })

  test('booking wizard: an edit during validation keeps the step incomplete and the move from happening', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper, heading } = await openWizard(page, playgroundUrl)
    await fillDates(page)
    await page.getByRole('button', { name: 'Next' }).click()
    // Check-out before check-in, typed while the forward move validates.
    await typeDate(page, 'Check-out', '2026-12-10')
    await expect(
      page.getByText('Check out at least one night after check-in.'),
    ).toBeVisible()
    await expect(heading).toHaveText('Dates')
    const dates = step(stepper, 1, 'Dates')
    await expect(dates).toHaveAccessibleName(
      accName('Step 1 of 5, Dates, Has errors'),
    )
    await expect(dates).not.toHaveAttribute('data-completed', '')
    await expect(step(stepper, 2, 'Guests')).toBeDisabled()
  })

  test('booking wizard: of two overlapping moves only the latest applies', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper, heading } = await openWizard(page, playgroundUrl)
    await fillDates(page)
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(heading).toHaveText('Guests')

    // Next validates Guests (two async passes); going back to Dates is
    // immediate, so the first move's validation resolves last.
    await page.getByRole('button', { name: 'Next' }).click()
    await step(stepper, 1, 'Dates').click()
    await expect(heading).toHaveText('Dates')
    await page.waitForTimeout(600)
    await expect(heading).toHaveText('Dates')
    await expect(step(stepper, 2, 'Guests')).not.toHaveAttribute(
      'data-completed',
      '',
    )
  })

  test('focus repair: a focused trigger that becomes disabled hands focus to the current step', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlayground(page, playgroundUrl)
    const stepper = page.getByTestId('stepper-headless')
    const snacks = step(stepper, 3, 'Snacks')
    await snacks.focus()
    await expect(snacks).toBeFocused()
    await page.evaluate(() => {
      ;(window as unknown as StepperHooks).__ghostStepper.unpackAll()
    })
    await expect(snacks).toBeDisabled()
    await expect(step(stepper, 1, 'Passport')).toBeFocused()
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe(
      'BUTTON',
    )
    await page.evaluate(() => {
      ;(window as unknown as StepperHooks).__ghostStepper.packAll()
    })
  })

  test('RTL: the horizontal layout mirrors and Tab follows DOM order', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlayground(page, playgroundUrl)
    const stepper = page.getByTestId('stepper-rtl')
    const all = triggers(stepper)
    await expect(all).toHaveCount(3)
    const first = await all.nth(0).boundingBox()
    const second = await all.nth(1).boundingBox()
    expect(first && second && first.x > second.x).toBe(true)

    await all.nth(0).focus()
    await page.keyboard.press('Tab')
    await expect(all.nth(1)).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(all.nth(0)).toBeFocused()
  })

  test('Next and Back skip disabled steps and stop at the ends', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'stepper/basic')
    const stepper = page.getByRole('navigation', { name: 'Setup steps' })
    const current = stepper.locator('[aria-current="step"]')
    const status = page.getByRole('status')
    const back = page.getByRole('button', { name: 'Back', exact: true })
    const next = page.getByRole('button', { name: 'Next', exact: true })
    const finish = page.getByRole('button', { name: 'Finish', exact: true })
    const skip = (name: string) => page.getByRole('checkbox', { name })

    // The middle step.
    await skip('My team has a workspace').check()
    await expect(back).toBeDisabled()
    await next.press('Enter')
    await expect(current).toContainText('Invite team')
    await expect(next).toHaveCount(0)
    await back.press('Enter')
    await expect(current).toContainText('Account')

    // The last step: the middle one is now the end.
    await skip('My team has a workspace').uncheck()
    await skip('I work alone').check()
    await next.press('Enter')
    await expect(current).toContainText('Workspace')
    await finish.press('Enter')
    await expect(status).toHaveText('Setup finished.')
    await expect(current).toContainText('Workspace')

    // The first step: there is nothing to go back to.
    await skip('Single sign-on made my account').check()
    await expect(back).toBeDisabled()
    await expect(finish).toBeEnabled()

    // Every other step is disabled.
    await skip('My team has a workspace').check()
    await expect(back).toBeDisabled()
    await finish.press('Enter')
    await expect(current).toContainText('Workspace')
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES) {
      for (const mode of ['light', 'dark'] as const) {
        await axeScan(page, playgroundUrl, id, { mode })
      }
    }
  })
})

test.describe('GhostStepper on a phone @component:GhostStepper', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('390px: no horizontal scroll, hidden labels stay in the accessible name, 44px targets', async ({
    page,
    playgroundUrl,
  }) => {
    const { stepper } = await openWizard(page, playgroundUrl)
    expect(
      await page.evaluate(() => matchMedia('(pointer: coarse)').matches),
    ).toBe(true)
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth,
      ),
    ).toBe(true)

    const review = step(stepper, 5, 'Review')
    await expect(review).toHaveAccessibleName(accName('Step 5 of 5, Review'))
    const label = review.locator('[data-part="label"]')
    expect((await label.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1)
    await expect(
      step(stepper, 1, 'Dates').locator('[data-part="label"]'),
    ).toBeVisible()

    // Every trigger, including ones whose label is clipped down to the
    // indicator, keeps a 44px target in both dimensions.
    for (const trigger of await triggers(stepper).all()) {
      const box = await trigger.boundingBox()
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    }
  })
})

test.describe('GhostStepper finished job', { tag: '@visual' }, () => {
  test('matches the baseline with no current step', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'stepper/running-job',
    )
    const finish = preview.getByRole('button', { name: 'Finish step' })
    await finish.click()
    await finish.click()
    await expect(preview.locator('[aria-current]')).toHaveCount(0)
    await expectNoAxeViolations(page)
    await page.mouse.move(0, 0)
    await preview
      .getByRole('button', { name: 'Run again' })
      .evaluate((button: HTMLElement) => {
        button.blur()
      })
    await expect(preview).toHaveScreenshot('stepper-finished-job.png')
  })
})
