import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * The board/lanes example: one board for two teams, with an app rule that
 * refuses a fourth card for Team B. The lanes themselves are tested in
 * board-lanes.spec.ts.
 */

test('moves a card to the other team, then refuses one that does not fit @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'board/lanes',
  )
  const status = preview.locator('[data-ghost-board] > [data-part="status"]')
  const dialog = page.getByRole('dialog')
  const moveToTeamB = async (title: string) => {
    await preview
      .getByRole('button', { name: `Move to… ${title}`, exact: true })
      .click()
    await dialog.getByRole('combobox', { name: 'Lane' }).click()
    await page.getByRole('option', { name: 'Team B', exact: true }).click()
    await expect(page.getByRole('listbox')).toBeHidden()
  }
  const confirm = dialog.getByRole('button', { name: 'Move', exact: true })

  await moveToTeamB('Fix login')
  await confirm.click()
  await expect(status).toHaveText('Fix login moved to To do in Team B, 2 of 2.')

  const reason = 'Team B has no room this week.'
  await moveToTeamB('Update docs')
  await expect(dialog.locator('[data-board-part="move-notice"]')).toContainText(
    reason,
  )
  await confirm.click()
  await expect(dialog.locator('[data-board-part="move-error"]')).toContainText(
    reason,
  )
  await dialog.getByRole('button', { name: 'Cancel' }).click()

  const swap = preview.getByRole('button', { name: 'Swap the teams' })
  await swap.click()
  await expect(preview.locator('[data-part="lane-heading"]')).toHaveText([
    'Team B',
    'Team A',
  ])
  await expect(status).toHaveText('Team B is now first.')
  await expect(swap).toBeFocused()
})

test('has no axe violations', async ({ page, playgroundUrl }) => {
  await waitForExamplePreview(page, playgroundUrl, 'board/lanes')
  await expectNoAxeViolations(page)
})
