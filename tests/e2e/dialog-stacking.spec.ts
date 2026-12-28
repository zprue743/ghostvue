import type { Locator, Page } from '@playwright/test'

import { waitForAnimationsToSettle } from '../support/animations'
import { expectNoAxeViolations } from '../support/axe'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * Every themed overlay has the same z-index, so the order in <body> decides
 * which one is on top. The fixture is apps/playground/dialog-stacking.html.
 */

async function openFixture(
  page: Page,
  playgroundUrl: string,
  fixture: 'mounted' | 'sibling' | 'together',
  opener?: 'usable' | 'disabled' | 'removed',
): Promise<void> {
  const url = new URL('/dialog-stacking.html', playgroundUrl)
  url.searchParams.set('case', fixture)
  if (opener) url.searchParams.set('opener', opener)
  await page.goto(url.href)
}

/**
 * Presses the middle of `target` with the real mouse. Unlike `click()`, it does
 * not wait for whatever covers the target to go away.
 */
async function press(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible()
  // The entry motion moves the surface, so measure once it ends. The dialog
  // also cancels the press effect of the button it covers, which rejects that
  // animation's `finished`; the helper counts a cancelled animation as settled.
  await waitForAnimationsToSettle(page, 'body')
  const box = await target.boundingBox()
  if (!box) throw new Error('The target has no box')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
}

/**
 * Expects these surfaces, and no others, bottom one first. Hit testing skips
 * `inert` content, so a press lands even on a dialog painted behind the one it
 * made inert; only the paint order shows that.
 */
async function expectPainted(page: Page, names: string[]): Promise<void> {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const surfaces = [
          ...document.querySelectorAll<HTMLElement>('body > [data-testid]'),
        ]
        const layers = new Set(
          surfaces.map((surface) => getComputedStyle(surface).zIndex),
        )
        return {
          names: surfaces.map((surface) => surface.getAttribute('data-testid')),
          layers: layers.size,
        }
      }),
    )
    .toEqual({ names, layers: 1 })
}

test.describe('Dialog stacking @component:GhostDialog', () => {
  test('a dialog that the app opens in its mounted hook is above its backdrop', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, 'mounted')
    await press(page, page.getByRole('button', { name: 'Save' }))
    await expect(page.getByTestId('presses')).toHaveText('edit')
    await expectPainted(page, ['edit-overlay', 'edit'])
  })

  test('a list in that dialog opens above it', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, 'mounted')
    const status = page.getByRole('combobox', { name: 'Status' })
    await press(page, status)
    await press(page, page.getByRole('option', { name: 'Closed' }))
    await expect(status).toHaveText('Closed')
    await press(page, status)
    await expect(page.getByRole('listbox')).toBeVisible()
    await expectPainted(page, ['edit-overlay', 'edit', 'status-list'])
  })

  test('a dialog opens above the one that opened it, though it is declared first', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, 'sibling')
    await press(page, page.getByRole('button', { name: 'Open' }))
    await press(page, page.getByRole('button', { name: 'Remove' }))
    await press(page, page.getByRole('button', { name: 'Delete' }))
    await expect(page.getByTestId('presses')).toHaveText('confirm')
    await expectPainted(page, [
      'edit-overlay',
      'edit',
      'confirm-overlay',
      'confirm',
    ])

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('confirm')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Remove' })).toBeFocused()
    await press(page, page.getByRole('button', { name: 'Save' }))
    await expect(page.getByTestId('presses')).toHaveText('confirm edit')
  })

  test('nested dialogs that are open on the first render can be used one after the other', async ({
    page,
    playgroundUrl,
  }) => {
    await openFixture(page, playgroundUrl, 'together')
    await press(page, page.getByRole('button', { name: 'Apply' }))
    await expect(page.getByTestId('presses')).toHaveText('details')
    await expectPainted(page, [
      'edit-overlay',
      'edit',
      'details-overlay',
      'details',
    ])

    await page.keyboard.press('Escape')
    await expect(page.getByTestId('details')).toHaveCount(0)
    await press(page, page.getByRole('button', { name: 'Save' }))
    await expect(page.getByTestId('presses')).toHaveText('details edit')
  })

  /*
   * The opener of a dialog that is open on the first render is <body>, which
   * cannot take focus back.
   */
  for (const { state, target } of [
    { state: 'usable', target: 'More details' },
    { state: 'disabled', target: 'Status' },
    { state: 'removed', target: 'Status' },
  ] as const) {
    test(`Escape from a nested dialog that is open on the first render keeps focus in the parent, opener ${state} @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await openFixture(page, playgroundUrl, 'together', state)
      await expect(page.getByRole('button', { name: 'Apply' })).toBeFocused()
      await expectNoAxeViolations(page)

      await page.keyboard.press('Escape')
      await expect(page.getByTestId('details')).toHaveCount(0)
      const edit = page.getByTestId('edit')
      const status = edit.getByRole('combobox', { name: 'Status' })
      const more = edit.getByRole('button', { name: 'More details' })
      await expect(target === 'Status' ? status : more).toBeFocused()
      if (state === 'usable') {
        await expect(more).toHaveAttribute('aria-expanded', 'false')
      }
      await expectNoAxeViolations(page)

      // Tab goes around the parent in both directions.
      const last =
        state === 'usable' ? more : edit.getByRole('button', { name: 'Remove' })
      await status.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(last).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(status).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(edit).toHaveCount(0)
      await expect(
        page.getByRole('button', { name: 'Edit in place' }),
      ).toBeFocused()
    })
  }
})
