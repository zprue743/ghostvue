import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

test.describe('GhostPortal', () => {
  test('moves the activity notice into the tray and back inline with disabled', async ({
    page,
    playgroundUrl,
  }) => {
    const messages: string[] = []
    page.on('console', (message) => {
      if (message.type() === 'warning' || message.type() === 'error') {
        messages.push(message.text())
      }
    })
    page.on('pageerror', (error) => messages.push(error.message))

    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'portal/activity-tray',
    )
    const tray = preview.getByRole('region', { name: 'Activity' })
    const reports = preview.getByRole('list', { name: 'Reports' })
    const churn = reports.getByRole('listitem').filter({ hasText: 'Churn' })

    await churn.getByRole('button', { name: 'Copy link' }).click()
    await expect(
      tray.getByText('Copied the link to Churn by plan.'),
    ).toBeVisible()
    await expect(reports.getByText('Copied the link')).toHaveCount(0)

    await preview.getByRole('checkbox', { name: /Keep notices inline/ }).check()
    await expect(
      churn.getByText('Copied the link to Churn by plan.'),
    ).toBeVisible()
    await expect(tray.getByText('Copied the link')).toHaveCount(0)

    await preview
      .getByRole('checkbox', { name: /Keep notices inline/ })
      .uncheck()
    await expect(
      tray.getByText('Copied the link to Churn by plan.'),
    ).toBeVisible()

    // A second notice replaces the first in the tray.
    await reports
      .getByRole('listitem')
      .filter({ hasText: 'Support backlog' })
      .getByRole('button', { name: 'Copy link' })
      .click()
    await expect(tray.getByText(/Copied the link/)).toHaveText(
      'Copied the link to Support backlog.',
    )

    expect(messages.filter((text) => /GHOST|Teleport/.test(text))).toEqual([])
  })
})
