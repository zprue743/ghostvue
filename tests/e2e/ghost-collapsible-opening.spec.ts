import type { Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support'

/*
 * A panel grows when it is opened, and only then. `@starting-style` alone also
 * runs at the first paint of a page and each time a hidden parent is shown.
 */

const SIZES = ['grid-template-rows', 'block-size', 'height', 'padding-top']
const kinds = [
  'panel',
  'list',
  'lazy',
  'mounted',
  'item',
  'reasoning',
  'branch',
] as const

declare global {
  interface Window {
    grown: string[]
  }
}

/** Opens the fixture and notes the panels that grow from the first paint on. */
async function open(page: Page, playgroundUrl: string): Promise<void> {
  await page.addInitScript((sizes) => {
    window.grown = []
    document.addEventListener('transitionrun', (event) => {
      if (sizes.includes(event.propertyName))
        window.grown.push(
          `${(event.target as Element).className} ${event.propertyName}`,
        )
    })
  }, SIZES)
  await page.goto(`${playgroundUrl}/collapsible-opening.html`)
  await expect(page.getByRole('button', { name: 'Closed panel' })).toBeVisible()
}

/** What grew since the last call, a few painted frames from now. */
function grown(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    for (let frame = 0; frame < 5; frame += 1)
      await new Promise((resolve) => requestAnimationFrame(resolve))
    return window.grown.splice(0)
  })
}

test.describe('Opening panels @component:GhostCollapsible @component:GhostTree @component:GhostReasoning', () => {
  test('open panels are at full height from the first paint @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    await expect(page.getByText('Leaf').first()).toBeVisible()
    expect(await grown(page)).toEqual([])

    await page.getByRole('button', { name: 'Add a panel' }).click()
    await expect(
      page.getByRole('button', { name: 'Added panel' }),
    ).toBeVisible()
    expect(await grown(page)).toEqual([])
  })

  test('showing a hidden parent moves nothing @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await open(page, playgroundUrl)
    // Also panels that the reader has opened before.
    await page.getByRole('button', { name: 'Closed panel' }).click()
    await grown(page)

    const toggle = page.getByRole('button', { name: 'Hide or show' })
    await toggle.click()
    await expect(page.getByText('Leaf').first()).toBeHidden()
    await grown(page)
    await toggle.click()
    await expect(page.getByText('Leaf').first()).toBeVisible()
    expect(await grown(page)).toEqual([])
  })

  for (const kind of kinds)
    test(`opening a closed ${kind} grows it @cross-browser`, async ({
      page,
      playgroundUrl,
    }) => {
      await open(page, playgroundUrl)
      await grown(page)
      // These two have no inner row and need sizes that can grow to `auto`.
      const growsToAuto = await page.evaluate(() =>
        CSS.supports('interpolate-size', 'allow-keywords'),
      )
      const plain = kind === 'list' || kind === 'branch'
      const trigger =
        kind === 'branch'
          ? page.getByText('Closed branch')
          : page.getByRole('button', { name: `Closed ${kind}` })
      // Twice: the marker of the first time must not stay or be used up.
      for (let time = 1; time <= 2; time += 1) {
        await trigger.click()
        const sizes = await grown(page)
        if (plain && !growsToAuto) expect(sizes).toEqual([])
        else expect(sizes).not.toEqual([])
        await trigger.click()
        await page.waitForTimeout(500)
        await grown(page)
      }
      await expect(page.locator('[data-ghost-opening]')).toHaveCount(0)
    })
})
