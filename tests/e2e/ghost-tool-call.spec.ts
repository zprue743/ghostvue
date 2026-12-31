import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import {
  AxeBuilder,
  expect,
  playgroundTest as test,
  waitForAnimationsToSettle,
  waitForExamplePreview,
} from '../support'

/* Browser evidence for docs/components/tool-call-spec.md. */

const APPROVAL = 'tool-call/approval' satisfies GhostExampleId
const EDITS = 'tool-call/file-edits' satisfies GhostExampleId
const STATUSES = 'tool-call/statuses' satisfies GhostExampleId
const HISTORY = 'tool-call/history' satisfies GhostExampleId

const details = (scope: Locator) => scope.locator("[data-part='trigger']")
/** The example's own region. Each code block has one for Copy. */
const announcement = (scope: Locator) => scope.locator('p[role="status"]')
const approveIn = (scope: Locator) =>
  scope.getByRole('button', { name: /^Approve / })
const rejectIn = (scope: Locator) =>
  scope.getByRole('button', { name: /^Reject / })

async function centerOf(target: Locator): Promise<{ x: number; y: number }> {
  const box = await target.boundingBox()
  if (!box) throw new Error('The element has no box')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function focusRingBottom(trigger: Locator): Promise<number> {
  await expect(trigger).toBeFocused()
  return trigger.evaluate((el) => {
    const style = getComputedStyle(el)
    const width = Number.parseFloat(style.outlineWidth)
    const offset = Number.parseFloat(style.outlineOffset)
    return el.getBoundingClientRect().bottom + offset + width
  })
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  await waitForAnimationsToSettle(page, "[data-part='content']")
  const results = await new AxeBuilder({ page })
    .include('[data-testid="ghost-example-preview"]')
    .analyze()
  expect(results.violations, label).toEqual([])
}

test.describe('GhostToolCall', () => {
  test('keeps the custom approval and the settled trigger large enough to tap', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'tool-call/headless',
    )
    const checkbox = preview.getByRole('checkbox', { name: 'Always allow' })
    await checkbox.press('Space')
    await expect(checkbox).toBeChecked()
    const targets = preview.locator('button, label')
    for (const target of await targets.all()) {
      expect((await target.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    await preview.getByRole('button', { name: 'Do not send' }).press('Enter')
    await expect(details(preview)).toBeFocused()
    await expect(details(preview)).toHaveAccessibleName(/Rejected/)
    expect(
      (await details(preview).boundingBox())?.height,
    ).toBeGreaterThanOrEqual(44)
  })

  test('keeps tool headers readable beside the avatar and fits decisions on touch screens', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'prompt-composer/assistant',
    )
    await preview.getByRole('textbox').press('Enter')
    const request = preview.locator(
      '.ghost-tool-call[data-status="awaiting-approval"]',
    )
    await expect(approveIn(request)).toBeVisible()
    const input = request.locator('[data-part="input"] [data-part="viewport"]')
    await expect(input).toContainText('since 14:08 UTC')
    await waitForAnimationsToSettle(page, "[data-part='content']")
    await details(request).focus()
    const ringBottom = await focusRingBottom(details(request))
    const inputTop = await request
      .locator('[data-part="input"]')
      .evaluate((el) => el.getBoundingClientRect().top)
    expect(inputTop).toBeGreaterThanOrEqual(ringBottom)
    const name = details(request).locator('[data-part="name"]')
    const status = details(request).locator('[data-part="status"]')
    for (const direction of ['ltr', 'rtl']) {
      await page.evaluate((dir) => {
        document.documentElement.dir = dir
      }, direction)
      // All three words may stack, but each must fit on a single line.
      const lines = await name.evaluate(
        (el) =>
          el.getBoundingClientRect().height /
          Number.parseFloat(getComputedStyle(el).lineHeight),
      )
      expect(lines).toBeLessThan(3.1)
      for (const control of [
        details(request),
        approveIn(request),
        rejectIn(request),
      ]) {
        const box = await control.boundingBox()
        expect(box?.width).toBeGreaterThanOrEqual(44)
        expect(box?.height).toBeGreaterThanOrEqual(44)
      }
      expect(
        await input.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0)
    }
    // Translation can expand a normally short status or make it one long word.
    await status.evaluate((el) => {
      el.textContent = 'RequiresConfirmationBeforeRunning'
    })
    expect(
      await request.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBe(0)
  })

  test(
    'asks without taking focus, decides once per request, and keeps focus on the call',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const preview = await waitForExamplePreview(page, playgroundUrl, APPROVAL)
      const ask = preview.getByRole('button', { name: /^Ask/ })
      const status = announcement(preview)
      await ask.focus()
      await page.keyboard.press('Enter')

      // The request opens the input, is announced, and leaves focus alone.
      const trigger = details(preview)
      const approve = approveIn(preview)
      await expect(trigger).toHaveAccessibleName(
        /^Delete 2 files\s*,\s*Needs approval$/,
      )
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(status).toHaveText('Approval needed: delete_files')
      await expect(ask).toBeFocused()

      // Details button, copy, Approve, Reject.
      await trigger.focus()
      await page.keyboard.press('Tab')
      await expect(
        preview.getByRole('button', { name: 'Copy Input of delete_files' }),
      ).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(approve).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(rejectIn(preview)).toBeFocused()
      await page.keyboard.press('Shift+Tab')

      // Sending fails the first time, which is a second request.
      await page.keyboard.press('Enter')
      await expect(status).toHaveText('Sending the approval')
      await expect(approve).toHaveCount(0)
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(status).toContainText('Your approval was not sent')
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(trigger).toBeFocused()

      await approve.focus()
      await page.keyboard.press('Space')
      await expect(status).toHaveText('I deleted both exports.')
      await expect(trigger).toHaveAccessibleName(/, Complete$/)
      await expect(trigger).toBeFocused()

      // The result stays behind the button.
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await page.keyboard.press('Space')
      await expect(
        preview.getByText('Deleted 2 files.', { exact: true }),
      ).toBeVisible()
      await page.keyboard.press('Enter')
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    },
  )

  test('Tab goes from the details button to the footer, and Enter and Space reject', async ({
    page,
    playgroundUrl,
  }) => {
    const history = await waitForExamplePreview(page, playgroundUrl, HISTORY)
    const trigger = details(history).last()
    const retry = history.getByRole('button', {
      name: 'Retry check_storage_key',
    })
    await trigger.focus()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    const ringBottom = await focusRingBottom(trigger)
    expect((await retry.boundingBox())?.y).toBeGreaterThan(ringBottom)
    await page.keyboard.press('Tab')
    await expect(retry).toBeFocused()

    for (const key of ['Enter', 'Space']) {
      const preview = await waitForExamplePreview(page, playgroundUrl, APPROVAL)
      await preview.getByRole('button', { name: /^Ask/ }).press('Enter')
      await rejectIn(preview).focus()
      await page.keyboard.press(key)
      await expect(details(preview)).toHaveAccessibleName(/, Rejected$/)
      await expect(details(preview)).toBeFocused()
      await expect(announcement(preview)).toHaveText('I kept both files.')
    }
  })

  test('rejects with the pointer and runs nothing', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, APPROVAL)
    await preview.getByRole('button', { name: /^Ask/ }).click()
    await rejectIn(preview).click()
    await expect(details(preview)).toHaveAccessibleName(/, Rejected$/)
    await expect(announcement(preview)).toHaveText('I kept both files.')
    await expect(approveIn(preview)).toHaveCount(0)
  })

  test(
    'a double click, a held key or a press from the last request never decides the next one',
    { tag: '@cross-browser' },
    async ({ page, playgroundUrl }) => {
      const open = async () => {
        const preview = await waitForExamplePreview(page, playgroundUrl, EDITS)
        await expect(announcement(preview)).toHaveText(
          'Approval needed: config/export.json',
        )
        await waitForAnimationsToSettle(page, "[data-part='content']")
        return preview
      }
      const expectSecondWaits = async (preview: Locator, decided = 1) => {
        await expect(announcement(preview)).toHaveText(
          'Approval needed: docs/exports.md',
        )
        await expect(preview.locator('li')).toHaveCount(decided)
        await expect(approveIn(preview)).toHaveAccessibleName(
          'Approve edit_file docs/exports.md',
        )
      }

      // The example brings the second request into the same place at once.
      let preview = await open()
      const place = await centerOf(approveIn(preview))
      await approveIn(preview).dblclick()
      await expectSecondWaits(preview)
      // The second click did land on the second request's Approve.
      const next = await centerOf(approveIn(preview))
      expect(Math.abs(next.x - place.x)).toBeLessThan(20)
      expect(Math.abs(next.y - place.y)).toBeLessThan(5)
      // A click after that is a new one.
      await approveIn(preview).click({ delay: 20 })
      await expect(announcement(preview)).toHaveText('All edits are decided.')

      for (const key of ['Enter', 'Space']) {
        preview = await open()
        await approveIn(preview).focus()
        await page.keyboard.down(key)
        // The key repeats, now on the next call's details button.
        await page.keyboard.down(key)
        await page.keyboard.up(key)
        await expectSecondWaits(preview)
        await expect(details(preview)).toBeFocused()
        await expect(details(preview)).toHaveAttribute('aria-expanded', 'true')
      }

      // Pressed on the first request, released on the second.
      preview = await open()
      const center = await centerOf(approveIn(preview))
      await page.mouse.move(center.x, center.y)
      await page.mouse.down()
      await rejectIn(preview).evaluate((button: HTMLElement) => {
        button.click()
      })
      await expectSecondWaits(preview)
      await page.mouse.up()
      await expectSecondWaits(preview)
    },
  )

  test('shows each result in its own call when they finish out of order', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HISTORY)
    const log = preview.locator('.ghost-tool-call').first()
    const key = preview.locator('.ghost-tool-call').last()

    await details(key).click()
    await expect(key.getByText('The key was not accepted.')).toBeVisible()
    await preview.getByRole('button', { name: 'Run both again' }).click()
    await expect(details(key)).toHaveAccessibleName(/, Running$/)
    await expect(key.getByText('The key was not accepted.')).toHaveCount(0)

    await expect(details(key)).toHaveAccessibleName(/, Complete$/)
    await expect(details(log)).toHaveAccessibleName(/, Running$/)
    await expect(details(key)).toHaveAttribute('aria-expanded', 'true')
    await expect(key.getByText('2027-01-31')).toBeVisible()
    await expect(details(log)).toHaveAccessibleName(/, Complete$/)
    await details(log).click()
    await expect(log.getByText('No errors since Monday.')).toBeVisible()
    await expect(key.getByText('2027-01-31')).toBeVisible()
  })

  test('keeps focus on a call when its Cancel or Retry button goes away @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(page, playgroundUrl, HISTORY)
    const key = preview.locator('.ghost-tool-call').last()
    const button = (name: string) => preview.getByRole('button', { name })

    await button('Retry check_storage_key').press('Enter')
    await expect(details(key)).toBeFocused()
    await expect(details(key)).toHaveAccessibleName(/, Running$/)
    await button('Cancel check_storage_key').press('Enter')
    await expect(details(key)).toBeFocused()
    await expect(details(key)).toHaveAccessibleName(/, Cancelled$/)

    // The result takes the focused Cancel button away.
    await button('Retry check_storage_key').press('Enter')
    await button('Cancel check_storage_key').focus()
    await expect(details(key)).toHaveAccessibleName(/, Complete$/)
    await expect(details(key)).toBeFocused()

    // Focus anywhere else stays where it is.
    const start = button('Run both again')
    await start.press('Enter')
    await expect(details(key)).toHaveAccessibleName(/, Running$/)
    await expect(details(key)).toHaveAccessibleName(/, Complete$/)
    await expect(start).toBeFocused()
  })

  test('has no axe violations in every status, open and closed', async ({
    page,
    playgroundUrl,
  }) => {
    for (const mode of ['light', 'dark'] as const) {
      const preview = await waitForExamplePreview(
        page,
        playgroundUrl,
        STATUSES,
        { mode },
      )
      await expectNoViolations(page, `${mode}, as rendered`)
      for (const trigger of await details(preview).all()) await trigger.click()
      await expectNoViolations(page, `${mode}, toggled`)
    }
  })

  test('wraps a long input, keeps the page from scrolling, and mirrors in RTL', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    const preview = await waitForExamplePreview(page, playgroundUrl, STATUSES)
    const call = preview.locator("[data-status='awaiting-approval']")
    const code = call.locator('code')
    await code.evaluate((element) => {
      element.textContent = `rm ${'--force-everything '.repeat(20)}${'x'.repeat(200)}`
    })
    const viewport = call.locator("[data-part='viewport']")
    const overflow = (target: Locator) =>
      target.evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(await overflow(viewport)).toBe(0)
    const error = preview.locator(
      "[data-status='failed'] [data-part='output'] [data-part='viewport']",
    )
    await expect(error).toContainText('within 30 seconds.')
    expect(await overflow(error)).toBe(0)

    // A successful result can be source code. Keep its lines intact.
    const success = preview.locator(".ghost-tool-call[data-status='complete']")
    await details(success).click()
    const output = success.locator(
      "[data-part='output'] [data-part='viewport']",
    )
    await expect(output).toBeVisible()
    await output.locator('code').evaluate((el) => {
      el.textContent = 'x'.repeat(200)
    })
    expect(await overflow(output)).toBeGreaterThan(0)
    expect(await overflow(page.locator('html'))).toBe(0)

    const nameBox = () =>
      details(call).locator("[data-part='name']").boundingBox()
    const statusBox = () =>
      details(call).locator("[data-part='status']").boundingBox()
    expect((await nameBox())?.x).toBeLessThan((await statusBox())?.x ?? 0)
    await page.locator('html').evaluate((html) => {
      html.setAttribute('dir', 'rtl')
    })
    expect((await nameBox())?.x).toBeGreaterThan((await statusBox())?.x ?? 0)
  })

  test('wraps commands and failures without a sideways scroll in RTL @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    const preview = await waitForExamplePreview(page, playgroundUrl, STATUSES)
    await page.locator('html').evaluate((html) => {
      html.setAttribute('dir', 'rtl')
    })
    const command = preview.locator(
      "[data-status='awaiting-approval'] [data-part='input'] [data-part='viewport']",
    )
    const failure = preview.locator(
      "[data-status='failed'] [data-part='output'] [data-part='viewport']",
    )
    // A space at the wrap point used to hang beyond the right edge in
    // Firefox when the LTR code inherited right alignment from the page.
    await command.locator('code').evaluate((el) => {
      el.textContent = 'review ' + '--include checkout-api '.repeat(12)
    })
    await expect(failure).toContainText('within 30 seconds.')
    for (const viewport of [command, failure]) {
      await expect(viewport).toBeVisible()
      await expect(viewport).toHaveCSS('direction', 'ltr')
      expect(
        await viewport.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBe(0)
    }
  })

  test('shows decision focus immediately under reduced motion @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const preview = await waitForExamplePreview(page, playgroundUrl, STATUSES)
    const approve = approveIn(preview)
    const reject = rejectIn(preview)
    await approve.focus()
    await expect(approve).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(reject).toBeFocused()
    for (const action of [approve, reject]) {
      await expect(action).toHaveCSS('transition-duration', '0s')
      expect(
        await action.evaluate(
          (el) => getComputedStyle(el, '::after').transitionDuration,
        ),
      ).toBe('0s')
    }
    await page.keyboard.press('Shift+Tab')
    await expect(approve).toBeFocused()
  })

  test('shows every status as text in forced colors and does not pulse with reduced motion', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({
      forcedColors: 'active',
      reducedMotion: 'reduce',
    })
    const preview = await waitForExamplePreview(page, playgroundUrl, STATUSES)
    const badges = preview.locator('.ghost-badge')
    await expect(badges).toHaveText([
      'Pending',
      'Needs approval',
      'Running',
      'Complete',
      'Failed',
      'Rejected',
      'Cancelled',
    ])
    const running = preview.locator(
      "[data-status='running'] [data-part='status']",
    )
    await expect(running).toHaveCSS('animation-name', 'none')
    const colors = await running.evaluate((element) => {
      const style = getComputedStyle(element)
      return [style.color, style.backgroundColor]
    })
    expect(colors[0]).not.toBe(colors[1])
  })
})
