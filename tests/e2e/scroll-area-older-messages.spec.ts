import type { Locator, Page } from '@playwright/test'

import {
  expect,
  expectNoAxeViolations,
  playgroundTest as test,
  waitForExamplePreview,
} from '../support'

/*
 * The "Load older messages" recipe (docs/components/scroll-area-spec.md,
 * "Loading older messages amendment").
 */

async function open(page: Page, playgroundUrl: string) {
  await waitForExamplePreview(page, playgroundUrl, 'scroll-area/older-messages')
  return {
    scroller: page.getByRole('region', { name: 'Conversation' }),
    older: page.getByRole('button', { name: 'Load older messages' }),
    status: page.getByRole('status'),
  }
}

/** The number of the first message in view. */
async function firstInView(scroller: Locator): Promise<string> {
  return scroller.evaluate((el) => {
    const { top } = el.getBoundingClientRect()
    const item = [...el.querySelectorAll('li')].find(
      (li) => li.getBoundingClientRect().bottom > top + 1,
    )
    return /^\d+\./.exec(item?.textContent.trim() ?? '')?.[0] ?? ''
  })
}

async function topOf(scroller: Locator, message: string): Promise<number> {
  const item = scroller.getByRole('listitem').filter({ hasText: message })
  return (await item.boundingBox())?.y ?? Number.NaN
}

const distanceToEnd = (scroller: Locator) =>
  scroller.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)

for (const [place, top] of [
  ['the top', 0],
  ['the middle', 150],
] as const) {
  test(`older messages leave the reader's line in place from ${place} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const { older, scroller, status } = await open(page, playgroundUrl)
    await expect.poll(() => distanceToEnd(scroller)).toBeLessThanOrEqual(1)
    await scroller.evaluate((el, value) => {
      el.scrollTo({ top: value, behavior: 'instant' })
    }, top)
    const items = scroller.getByRole('listitem')

    for (const count of [20, 30]) {
      const message = await firstInView(scroller)
      const before = await topOf(scroller, message)
      await older.focus()
      await page.keyboard.press('Enter')
      await expect(items).toHaveCount(count)
      await expect(status).toHaveText('10 older messages added.')
      const after = await topOf(scroller, message)
      expect(Math.abs(after - before)).toBeLessThanOrEqual(1)
      await expect(older).toBeFocused()
    }
  })
}

test('the end is still followed, and older messages do not pull there @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const { older, scroller } = await open(page, playgroundUrl)
  const receive = page.getByRole('button', { name: 'Receive a message' })
  const items = scroller.getByRole('listitem')

  await receive.click()
  await expect(items.last()).toContainText('61.')
  await expect.poll(() => distanceToEnd(scroller)).toBeLessThanOrEqual(1)

  // At the end, older messages leave the reader at the end.
  await older.click()
  await expect(items).toHaveCount(21)
  await expect.poll(() => distanceToEnd(scroller)).toBeLessThanOrEqual(1)

  // Away from it, neither older nor new messages move the reader.
  await scroller.evaluate((el) => {
    el.scrollTo({ top: 200, behavior: 'instant' })
  })
  await older.click()
  await expect(items).toHaveCount(31)
  const message = await firstInView(scroller)
  const reading = await topOf(scroller, message)
  await receive.click()
  await expect(items).toHaveCount(32)
  expect(await topOf(scroller, message)).toBeCloseTo(reading, 0)
})

test('says when the conversation has no older messages and passes axe', async ({
  page,
  playgroundUrl,
}) => {
  const { older, scroller, status } = await open(page, playgroundUrl)
  for (const count of [20, 30, 40, 50, 60]) {
    await older.click()
    await expect(scroller.getByRole('listitem')).toHaveCount(count)
  }
  await older.click()
  await expect(status).toHaveText('This is the start of the conversation.')
  await expect(older).toBeFocused()
  await expectNoAxeViolations(page)
})
