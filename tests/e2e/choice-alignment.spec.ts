import type { Locator, Page } from '@playwright/test'

import { waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

/** Distance from the start edge of the painted box to the start edge of `field`. */
async function offsetFrom(control: Locator, field: Locator): Promise<number> {
  const other = await field.elementHandle()
  return control.evaluate((element, fieldElement) => {
    const target = element.getBoundingClientRect()
    const reference = (fieldElement as Element).getBoundingClientRect()
    // The box is painted by ::before, in the middle of the target.
    const box = Number.parseFloat(getComputedStyle(element, '::before').width)
    const inset = (target.width - box) / 2
    return getComputedStyle(element).direction === 'rtl'
      ? reference.right - (target.right - inset)
      : target.left + inset - reference.left
  }, other)
}

async function setDirection(page: Page, dir: 'ltr' | 'rtl'): Promise<void> {
  await page.evaluate((value) => {
    document.documentElement.dir = value
  }, dir)
}

async function layoutBox(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('element has no layout box')
  return box
}

/** Every target is at least `size`, and none covers the label before it. */
async function expectSeparateTargets(
  labels: Locator,
  role: 'checkbox' | 'radio',
  size: number,
): Promise<void> {
  const boxes = await Promise.all(
    (await labels.all()).map(async (label) => ({
      label: await layoutBox(label),
      target: await layoutBox(label.getByRole(role)),
    })),
  )
  expect(boxes.length).toBeGreaterThan(1)
  for (const [index, { target }] of boxes.entries()) {
    expect(target.width).toBeGreaterThanOrEqual(size)
    expect(target.height).toBeGreaterThanOrEqual(size)
    const before = boxes[index - 1]?.label
    if (!before) continue
    const sameRow = Math.abs(before.y - target.y) < 1
    if (sameRow) {
      expect(target.x).toBeGreaterThanOrEqual(before.x + before.width - 0.5)
    } else {
      expect(target.y).toBeGreaterThanOrEqual(before.y + before.height - 0.5)
    }
  }
}

test.describe('choice alignment', () => {
  test('boxes start where the field above them starts @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    const form = await waitForExamplePreview(
      page,
      playgroundUrl,
      'field/short-form',
    )
    for (const dir of ['ltr', 'rtl'] as const) {
      await setDirection(page, dir)
      const offset = await offsetFrom(
        form.getByRole('radio', { name: 'Email' }),
        form.getByRole('textbox'),
      )
      expect(Math.abs(offset), dir).toBeLessThanOrEqual(1)
    }

    const shipping = await waitForExamplePreview(
      page,
      playgroundUrl,
      'fieldset/disabled',
    )
    for (const dir of ['ltr', 'rtl'] as const) {
      await setDirection(page, dir)
      const offset = await offsetFrom(
        shipping.getByRole('checkbox'),
        shipping.getByRole('textbox', { name: 'Street' }),
      )
      expect(Math.abs(offset), dir).toBeLessThanOrEqual(1)
    }
  })

  test('a box beside its label lines up with the text above', async ({
    page,
    playgroundUrl,
  }) => {
    const tiers = await waitForExamplePreview(
      page,
      playgroundUrl,
      'radio-group/deployment-tier',
    )
    const offset = await offsetFrom(
      tiers.getByRole('radio', { name: 'Starter' }),
      tiers.getByText('Compute plan'),
    )
    expect(Math.abs(offset)).toBeLessThanOrEqual(1)
  })

  test('a checkbox alone in a table cell keeps its place', async ({
    page,
    playgroundUrl,
  }) => {
    const table = await waitForExamplePreview(
      page,
      playgroundUrl,
      'data-table/themed-invoices',
    )
    await expect(table.locator('td .ghost-checkbox').first()).toHaveCSS(
      'margin-inline-start',
      '0px',
    )
  })

  test('descriptions in one row of cards start at the same height', async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'radio-card/plan-and-add-ons',
    )
    for (const kind of ['radio', 'checkbox'] as const) {
      const descriptions = preview.locator(
        `.ghost-${kind}-card > [data-part='description']`,
      )
      const boxes = await Promise.all((await descriptions.all()).map(layoutBox))
      expect(boxes).toHaveLength(3)
      // One line and two lines, so the row stretches the shorter card.
      expect(new Set(boxes.map((box) => Math.round(box.height))).size).toBe(2)
      const tops = boxes.map((box) => box.y)
      expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(0.5)
    }
  })

  test('targets in a row keep their size and stay off their neighbors', async ({
    page,
    playgroundUrl,
  }) => {
    const row = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox-group/row',
    )
    await expectSeparateTargets(row.locator('label'), 'checkbox', 24)

    const tiers = await waitForExamplePreview(
      page,
      playgroundUrl,
      'radio-group/deployment-tier',
    )
    await expectSeparateTargets(tiers.locator('label:has(input)'), 'radio', 24)
  })

  test.describe('on a touch screen', () => {
    test.use({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 375, height: 812 },
    })

    test('targets keep 44px and stay off their neighbors', async ({
      page,
      playgroundUrl,
    }) => {
      const row = await waitForExamplePreview(
        page,
        playgroundUrl,
        'checkbox-group/row',
      )
      await expectSeparateTargets(row.locator('label'), 'checkbox', 44)

      const tiers = await waitForExamplePreview(
        page,
        playgroundUrl,
        'radio-group/deployment-tier',
      )
      await expectSeparateTargets(
        tiers.locator('label:has(input)'),
        'radio',
        44,
      )
      const offset = await offsetFrom(
        tiers.getByRole('radio', { name: 'Starter' }),
        tiers.getByText('Compute plan'),
      )
      expect(Math.abs(offset)).toBeLessThanOrEqual(1)
    })
  })
})
