import { expect, playgroundTest as test } from '../support'

/*
 * `disabled` on the roots of GhostTooltip and GhostHoverCard
 * (docs/components/tooltip-spec.md#root-disabled). The fixture page is
 * apps/playground/hover-root-disabled.html; Alt+D turns both roots off.
 */
test.describe('disabled hover roots', () => {
  test('neither pointer nor Tab opens anything, and the buttons still work @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/hover-root-disabled.html?disabled`)
    const surfaces = page.locator('[data-part="content"]')

    let clicks = 0
    for (const name of ['Invoices', 'Ada']) {
      const trigger = page.getByRole('button', { name })
      await trigger.hover()
      // Six times the open delay of the fixture.
      await page.waitForTimeout(300)
      await expect(surfaces).toHaveCount(0)
      await trigger.click()
      clicks += 1
      await expect(page.getByTestId('clicks')).toHaveText(String(clicks))
    }

    await page.mouse.move(0, 0)
    const invoices = page.getByRole('button', { name: 'Invoices' })
    const ada = page.getByRole('button', { name: 'Ada' })
    await invoices.focus()
    await page.keyboard.press('Tab')
    await expect(ada).toBeFocused()
    await page.waitForTimeout(300)
    await expect(surfaces).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('clicks')).toHaveText('3')
    await expect(ada).not.toHaveAttribute('aria-haspopup')
  })

  test('focus inside a hover card goes to its trigger when the card is turned off @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(`${playgroundUrl}/hover-root-disabled.html`)
    const trigger = page.getByRole('button', { name: 'Ada' })
    const card = page.getByRole('dialog', { name: 'Ada' })

    await trigger.focus()
    await expect(card).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(card.getByRole('link', { name: 'Profile' })).toBeFocused()

    // Every element focus lands on, so a stop on <body> would show.
    await page.evaluate(() => {
      const stops: string[] = []
      Reflect.set(window, '__focusStops', stops)
      new MutationObserver(() => {
        stops.push(document.activeElement?.tagName ?? 'none')
      }).observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true,
      })
    })
    await page.keyboard.press('Alt+d')

    await expect(page.getByTestId('disabled')).toHaveText('true')
    await expect(trigger).toBeFocused()
    await expect(card).toHaveCount(0)
    await expect(trigger).toBeFocused()
    expect(
      await page.evaluate(
        () => Reflect.get(window, '__focusStops') as string[],
      ),
    ).not.toContain('BODY')
  })
})
