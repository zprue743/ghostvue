import { expect } from '@playwright/test'

import { playgroundTest as test } from '../support/playground'

/*
 * Contrast themes have one gray, and it means disabled. Secondary text takes the
 * normal text color, and disabled parts that read the muted token set gray.
 */
test('forced colors gray disabled labels and not descriptions', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${playgroundUrl}/placeholder-text.html`)
  await expect(page.getByTestId('default-light')).toBeVisible()

  const colors = await page.evaluate(() => {
    const host = document.createElement('div')
    host.className = 'ghost-theme'
    host.innerHTML = `
      <div class="ghost-field" data-state="disabled">
        <span data-part="label">Label</span>
        <p data-part="description">Description</p>
      </div>
      <span style="color: GrayText">System gray</span>`
    document.body.append(host)
    return [...host.querySelectorAll('span, p')].map(
      (element) => getComputedStyle(element).color,
    )
  })

  const [label, description, gray] = colors
  expect(label).toBe(gray)
  expect(description).not.toBe(gray)
})
