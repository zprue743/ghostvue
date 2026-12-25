import { expect, type Page } from '@playwright/test'

import { axeScan, playgroundTest as test } from '../support'

async function open(page: Page, playgroundUrl: string, id: string) {
  await page.goto(
    `${playgroundUrl}/examples.html?id=${encodeURIComponent(`config-provider/${id}`)}`,
  )
}

test.describe('GhostConfigProvider', () => {
  test('one provider changes every locale on the screen, and no value', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'shared-locale')
    const amount = page.getByRole('spinbutton', { name: 'Amount' })
    await expect(amount).toHaveValue('1,250,000')
    await expect(page.getByText('14 June 2027')).toBeVisible()

    await page.getByRole('button', { name: 'India' }).click()
    await expect(amount).toHaveValue('12,50,000')
    await expect(amount).toHaveAttribute('aria-valuenow', '1250000')

    await page.getByRole('button', { name: 'United States' }).click()
    await expect(amount).toHaveValue('1,250,000')
    await expect(page.getByText('June 14, 2027')).toBeVisible()
    await expect(
      page.getByRole('button', { name: /selected date is .*June 14, 2027/ }),
    ).toBeVisible()
  })

  test('has no axe violations @component:GhostConfigProvider', async ({
    page,
    playgroundUrl,
  }) => {
    await axeScan(page, playgroundUrl, 'config-provider/shared-locale')
    await axeScan(page, playgroundUrl, 'config-provider/nested-region')
  })

  test('a teleported menu keeps the direction of its scope @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl, 'nested-region')
    const trigger = page.getByRole('button', { name: 'Page actions' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('menu', { name: 'Page actions' })
    await expect(menu).toBeVisible()
    expect(await menu.evaluate((el) => el.closest('#app') === null)).toBe(true)
    await expect(menu).toHaveCSS('direction', 'rtl')

    await page.keyboard.press('ArrowDown')
    const parent = page.getByRole('menuitem', { name: 'Publish to' })
    await expect(parent).toBeFocused()
    // Left is forward in a right-to-left menu, so it opens the child menu.
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('menuitem', { name: 'Staging' })).toHaveCount(0)
    await page.keyboard.press('ArrowLeft')
    const child = page.getByRole('menuitem', { name: 'Staging' })
    await expect(child).toBeFocused()
    const childBox = await child.boundingBox()
    const parentBox = await parent.boundingBox()
    expect(childBox?.x).toBeLessThan(parentBox?.x ?? 0)

    await page.keyboard.press('ArrowRight')
    await expect(parent).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(trigger).toBeFocused()
  })
})
