import type { Locator } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * The painted checkbox box is `::before`, and its size token is in em. The
 * check mark sets a smaller font size on the same pseudo-element, which must
 * not scale the box.
 */
const densities = ['compact', 'comfortable', 'spacious'] as const

async function readBox(checkbox: Locator) {
  return checkbox.evaluate((element) => {
    const box = getComputedStyle(element, '::before')
    return {
      inline: parseFloat(box.inlineSize),
      block: parseFloat(box.blockSize),
      font: parseFloat(box.fontSize),
      state: element.getAttribute('data-state'),
    }
  })
}

for (const density of densities) {
  test(`the themed checkbox box keeps its size in every state, ${density} density`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`${playgroundUrl}/theme-states.html`)
    const host = page.getByTestId('checkboxes')
    await host.evaluate((element, value) => {
      element.setAttribute('data-ghost-density', value)
    }, density)

    for (const size of ['sm', 'md', 'lg']) {
      const read = (mark: string) =>
        readBox(host.getByRole('checkbox', { name: `${size} ${mark}` }))
      const empty = await read('empty')
      const mixed = await read('mixed')
      const checked = await read('checked')
      expect(mixed.state).toBe('indeterminate')
      expect(checked.state).toBe('checked')

      expect(empty.inline, size).toBeGreaterThan(12)
      for (const box of [empty, mixed, checked]) {
        expect(box.inline, size).toBeCloseTo(empty.inline, 1)
        expect(box.block, size).toBeCloseTo(empty.inline, 1)
      }
      // The mark fills the same part of the box at every size.
      expect(checked.font / checked.inline, size).toBeCloseTo(0.72, 1)
    }
  })
}

test('the themed checkbox box grows with the text size of the page', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${playgroundUrl}/theme-states.html`)
  const checkbox = page
    .getByTestId('checkboxes')
    .getByRole('checkbox', { name: 'md checked' })
  const before = await readBox(checkbox)
  await page.addStyleTag({ content: 'html { font-size: 200% }' })
  expect((await readBox(checkbox)).inline).toBeCloseTo(before.inline * 2, 0)
})
