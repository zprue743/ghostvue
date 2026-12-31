import type { Locator, Page } from '@playwright/test'

import type { GhostExampleId } from '../../examples/registry'
import { axeScan, expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { addFocusSentinels } from '../support/keyboard'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostEditable evidence (docs/components/editable-spec.md, "Test plan").
 * Closing the field removes the focused element, and engines differ in whether
 * and when that fires blur, so commits are counted on a real page.
 */

const EXAMPLES = [
  'editable/page-title',
  'editable/form-field',
  'editable/failed-save',
  'editable/inside-overlays',
  'editable/headless',
] as const satisfies readonly GhostExampleId[]

const open = (page: Page, url: string, id: GhostExampleId) =>
  waitForExamplePreview(page, url, id)

/** Counts changes of the text that a commit writes. */
async function countChanges(target: Locator): Promise<() => Promise<number>> {
  const counter = await target.evaluateHandle((element) => {
    const state = { changes: 0 }
    new MutationObserver((records) => {
      state.changes += records.length
    }).observe(element, { characterData: true, childList: true, subtree: true })
    return state
  })
  return () => counter.evaluate((state) => state.changes)
}

test.describe('GhostEditable @component:GhostEditable', () => {
  test('Enter and Space open the field, and Enter commits once @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/page-title')
    const trigger = preview.getByRole('button', { name: 'Q3 launch plan' })
    const field = preview.getByRole('textbox', { name: 'Project title' })
    const saved = preview.locator('strong')
    const changes = await countChanges(saved)
    // The button does not take the title out of its heading.
    await expect(
      preview.getByRole('heading', { name: 'Q3 launch plan', exact: true }),
    ).toBeVisible()
    await expect(trigger).toHaveAccessibleDescription('Edit Project title')

    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    // The text is selected, so typing replaces it.
    await page.keyboard.type('Q4 plan')
    await expect(saved).toHaveText('Q3 launch plan')
    await page.keyboard.press('Enter')
    const renamed = preview.getByRole('button', { name: 'Q4 plan' })
    await expect(renamed).toBeFocused()
    await expect(saved).toHaveText('Q4 plan')
    expect(await changes()).toBe(1)

    await page.keyboard.press('Space')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue('Q4 plan')
    await page.keyboard.press('Enter')
    await expect(renamed).toBeFocused()
    expect(await changes()).toBe(1)
  })

  test('Escape restores the text and ends only the edit @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/inside-overlays')

    await preview.getByRole('button', { name: 'View options' }).click()
    const popover = page.getByRole('dialog', { name: 'View options' })
    await popover.getByRole('button', { name: 'My tasks' }).click()
    await expect(popover.getByRole('textbox')).toBeFocused()
    await page.keyboard.type('Lost')
    await page.keyboard.press('Escape')
    await expect(
      popover.getByRole('button', { name: 'My tasks' }),
    ).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(popover).toHaveCount(0)

    await preview.getByRole('button', { name: 'Project details' }).click()
    const dialog = page.getByRole('dialog', { name: 'Project details' })
    const name = dialog.getByRole('button', { name: 'Website relaunch' })
    for (const stop of ['textbox', 'Save', 'Cancel']) {
      await name.click()
      await expect(dialog.getByRole('textbox')).toBeFocused()
      await page.keyboard.type('Lost')
      if (stop !== 'textbox')
        await dialog.getByRole('button', { name: stop }).focus()
      await page.keyboard.press('Escape')
      await expect(name).toBeFocused()
    }
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(
      preview.getByText('View: My tasks. Project: Website relaunch.'),
    ).toBeVisible()
  })

  test('Tab saves on the way out, or reaches Save and Cancel @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    let preview = await open(page, playgroundUrl, 'editable/page-title')
    const { before, after } = await addFocusSentinels(page)
    const saved = preview.locator('strong')
    for (const [key, title, target] of [
      ['Tab', 'Second', after],
      ['Shift+Tab', 'Third', before],
    ] as const) {
      await preview.locator('h2').getByRole('button').click()
      await expect(preview.getByRole('textbox')).toBeFocused()
      await page.keyboard.type(title)
      await page.keyboard.press(key)
      await expect(saved).toHaveText(title)
      await expect(target).toBeFocused()
    }

    preview = await open(page, playgroundUrl, 'editable/form-field')
    await preview.getByRole('button', { name: 'Open invoices' }).focus()
    await page.keyboard.press('Enter')
    const field = preview.getByRole('textbox')
    const [save, cancel] = [
      preview.getByRole('button', { name: 'Save' }),
      preview.getByRole('button', { name: 'Cancel' }),
    ]
    await expect(field).toBeFocused()
    await page.keyboard.type('Paid invoices')
    await page.keyboard.press('Tab')
    await expect(save).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(cancel).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(save).toBeFocused()
    await expect(field).toHaveValue('Paid invoices')
    await page.keyboard.press('Space')
    await expect(
      preview.getByRole('button', { name: 'Paid invoices' }),
    ).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await page.keyboard.type('Lost')
    await cancel.focus()
    await page.keyboard.press('Enter')
    await expect(
      preview.getByRole('button', { name: 'Paid invoices' }),
    ).toBeFocused()
  })

  test('pressing another control saves and leaves focus to that control @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/page-title')
    const { after } = await addFocusSentinels(page)
    const changes = await countChanges(preview.locator('strong'))
    await preview.locator('h2').getByRole('button').click()
    await preview.getByRole('textbox').fill('By pointer')
    // Text input keeps the pointer's target focused in every engine.
    await after.evaluate((element) => {
      const input = document.createElement('input')
      input.setAttribute('aria-label', 'Next')
      element.before(input)
    })
    const next = page.getByRole('textbox', { name: 'Next' })
    await next.click()
    await expect(next).toBeFocused()
    await expect(preview.locator('strong')).toHaveText('By pointer')
    expect(await changes()).toBe(1)
  })

  for (const reducedMotion of ['reduce', 'no-preference'] as const)
    test(`closing the overlay settles the edit once (${reducedMotion}) @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await page.emulateMedia({ reducedMotion })
      const preview = await open(
        page,
        playgroundUrl,
        'editable/inside-overlays',
      )
      const values = preview.getByText('View:')
      const changes = await countChanges(values)
      await preview.getByRole('button', { name: 'View options' }).click()
      const popover = page.getByRole('dialog', { name: 'View options' })
      await popover.getByRole('button', { name: 'My tasks' }).click()
      await popover.getByRole('textbox').fill('Kept')
      await page.mouse.click(5, 5)
      await expect(popover).toHaveCount(0)
      await expect(values).toHaveText('View: Kept. Project: Website relaunch.')
      expect(await changes()).toBe(1)

      await preview.getByRole('button', { name: 'Project details' }).click()
      const dialog = page.getByRole('dialog', { name: 'Project details' })
      await dialog.getByRole('button', { name: 'Website relaunch' }).click()
      await dialog.getByRole('textbox').fill('Shop relaunch')
      await page.mouse.click(5, 5)
      await expect(dialog).toHaveCount(0)
      await expect(preview.getByRole('status')).toHaveText(
        'Not saved: Shop relaunch',
      )
      await expect(values).toHaveText('View: Kept. Project: Website relaunch.')
    })

  test('an invalid draft stays open and explains itself @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/page-title')
    await preview.locator('h2').getByRole('button').click()
    const field = preview.getByRole('textbox')
    await field.fill('')
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(field).toHaveAccessibleDescription('Enter a title.')
    await expect(preview.getByRole('status')).toHaveText('Enter a title.')
    await expectNoAxeViolations(page)
    await page.keyboard.press('Tab')
    await expect(field).toHaveValue('')
    await expect(field).not.toBeFocused()
    await field.fill('Fixed')
    await expect(field).not.toHaveAttribute('aria-invalid')
    await page.keyboard.press('Enter')
    await expect(preview.locator('strong')).toHaveText('Fixed')
  })

  test('a form submits the saved text, and a reset closes the field @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/form-field')
    const sent = preview.locator('form > [role="status"]')
    // The label of the field opens the editor too.
    await preview.getByText('View name', { exact: true }).click()
    const field = preview.getByRole('textbox', { name: 'View name' })
    await expect(field).toBeFocused()
    await expect(field).toHaveAccessibleDescription('Shown in the sidebar.')
    await page.keyboard.type('Paid invoices')
    await preview.getByRole('button', { name: 'Submit form' }).click()
    await expect(sent).toHaveText('Sent: Open invoices')
    await field.focus()
    await page.keyboard.press('Enter')
    const saved = preview.getByRole('button', { name: 'Paid invoices' })
    await expect(saved).toBeFocused()
    // Enter in the field saved without submitting the form.
    await expect(sent).toHaveText('Sent: Open invoices')
    await preview.getByRole('button', { name: 'Submit form' }).click()
    await expect(sent).toHaveText('Sent: Paid invoices')

    await saved.click()
    await field.fill('Lost')
    await preview.getByRole('button', { name: 'Reset' }).click()
    await expect(
      preview.getByRole('button', { name: 'Open invoices' }),
    ).toBeVisible()
  })

  test('a refused save restores the text and offers the draft again @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/failed-save')
    await preview.getByRole('button', { name: 'Backlog' }).click()
    await preview.getByRole('textbox').fill('Ideas')
    await page.keyboard.press('Enter')
    const retry = preview.getByRole('button', { name: 'Try again with Ideas' })
    await expect(retry).toBeVisible()
    const restored = preview.getByRole('button', { name: 'Backlog' })
    await expect(restored).toHaveAccessibleDescription(
      'Edit Column name Could not save Ideas.',
    )
    await retry.click()
    await expect(preview.getByRole('button', { name: 'Ideas' })).toBeVisible()
    await expect(preview.getByText('Saved as Ideas.')).toBeVisible()
  })

  test('opening the field does not move the page', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of ['editable/page-title', 'editable/failed-save'] as const) {
      const preview = await open(page, playgroundUrl, id)
      const root = preview.locator('.ghost-editable')
      const height = async () => (await root.boundingBox())?.height
      const before = await height()
      await root.getByRole('button').click()
      await expect(root.getByRole('textbox')).toBeFocused()
      expect(Math.abs(((await height()) ?? 0) - (before ?? 0))).toBeLessThan(1)
    }
  })

  test('the text keeps its font, and nothing below moves @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/editable-text.html`)
    for (const place of ['h1', 'h2', 'cell'])
      for (const size of ['sm', 'md', 'lg']) {
        const name = `${place} ${size}`
        const region = page.getByRole('region', { name, exact: true })
        const font = (part: string) =>
          region.locator(`[data-part="${part}"]`).evaluate((element) => {
            const style = getComputedStyle(element)
            return {
              family: style.fontFamily,
              size: style.fontSize,
              spacing: style.letterSpacing,
              weight: style.fontWeight,
            }
          })
        const top = async () =>
          (await region.getByText('Below').boundingBox())?.y ?? 0
        const [closedFont, closedTop] = [await font('display'), await top()]
        await region.getByRole('button').click()
        const field = region.getByRole('textbox')
        await expect(field).toBeFocused()
        expect(await font('input'), name).toEqual(closedFont)
        expect(Math.abs((await top()) - closedTop), name).toBeLessThan(1)
        // The whole line fits between the borders.
        expect(
          await field.evaluate((input) => {
            const style = getComputedStyle(input)
            const px = (value: string) => Number.parseFloat(value)
            return (
              input.clientHeight -
              px(style.paddingTop) -
              px(style.paddingBottom) -
              px(style.fontSize)
            )
          }),
          name,
        ).toBeGreaterThanOrEqual(0)
        await page.keyboard.press('Escape')
      }
  })

  test('a full table column leaves the field room to type @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.setViewportSize({ width: 600, height: 800 })
    await page.goto(`${playgroundUrl}/editable-text.html`)
    const region = page.getByRole('region', { name: 'squeezed' })
    await region.getByRole('button').click()
    const field = await region.getByRole('textbox').boundingBox()
    expect(field?.width).toBeGreaterThanOrEqual(120)
  })

  test('buttons and messages below a large field do not touch it @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/editable-text.html`)
    const narrow = page.getByRole('region', { name: 'wrapped' })
    await narrow.getByRole('button').click()
    const [title, cancel] = await Promise.all([
      narrow.getByRole('textbox').boundingBox(),
      narrow.getByRole('button', { name: 'Cancel' }).boundingBox(),
    ])
    expect(
      (cancel?.y ?? 0) - (title?.y ?? 0) - (title?.height ?? 0),
    ).toBeGreaterThanOrEqual(6)

    const region = page.getByRole('region', { name: 'refused' })
    await region.getByRole('button').click()
    const field = region.getByRole('textbox')
    await field.press('Enter')
    const [box, message] = await Promise.all([
      field.boundingBox(),
      region.locator('[data-part="error"]').boundingBox(),
    ])
    expect(
      (message?.y ?? 0) - (box?.y ?? 0) - (box?.height ?? 0),
    ).toBeGreaterThanOrEqual(6)
  })

  test('the pencil stays visible in forced colors', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    const preview = await open(page, playgroundUrl, 'editable/page-title')
    const [pencil, canvas] = await preview
      .locator('[data-part="trigger"]')
      .evaluate((trigger) => [
        getComputedStyle(trigger, '::after').backgroundColor,
        getComputedStyle(document.body).backgroundColor,
      ])
    expect(pencil).not.toBe(canvas)
  })

  test('every example passes axe in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    for (const id of EXAMPLES)
      for (const mode of ['light', 'dark'] as const)
        await axeScan(page, playgroundUrl, id, { mode })

    const preview = await open(page, playgroundUrl, 'editable/form-field')
    await preview.getByRole('button', { name: 'Open invoices' }).click()
    await expect(preview.getByRole('textbox')).toBeFocused()
    await expectNoAxeViolations(page)
  })
})

test.describe('GhostEditable on a phone @component:GhostEditable', () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  })

  test('390px: one tap opens a field that iOS does not zoom into', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await open(page, playgroundUrl, 'editable/form-field')
    const trigger = preview.getByRole('button', { name: 'Open invoices' })
    expect((await trigger.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await trigger.tap()
    const field = preview.getByRole('textbox')
    await expect(field).toBeFocused()
    expect(
      await field.evaluate((input) =>
        Number.parseFloat(getComputedStyle(input).fontSize),
      ),
    ).toBeGreaterThanOrEqual(16)
    for (const name of ['Save', 'Cancel']) {
      const box = await preview.getByRole('button', { name }).boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
  })

  test('390px: large text does not make the page wider, and small text grows to 16px', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/editable-text.html`)
    for (const [name, size] of [
      ['h1 md', '36px'],
      ['cell md', '16px'],
    ] as const) {
      const region = page.getByRole('region', { name, exact: true })
      const below = region.getByText('Below')
      const before = (await below.boundingBox())?.y ?? 0
      await region.getByRole('button').tap()
      await expect(region.getByRole('textbox')).toHaveCSS('font-size', size)
      const after = (await below.boundingBox())?.y ?? 0
      expect(Math.abs(after - before)).toBeLessThan(1)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        ),
      ).toBeLessThanOrEqual(0)
    }
  })
})
