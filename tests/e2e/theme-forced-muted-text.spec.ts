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

/* Which rule wins depends on file order, so these are read as painted colors. */
test('forced colors keep selected days readable and disabled tree rows gray', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${playgroundUrl}/placeholder-text.html`)
  await expect(page.getByTestId('default-light')).toBeVisible()

  const colors = await page.evaluate(() => {
    const host = document.createElement('div')
    host.className = 'ghost-theme'
    const day = (state: string) => `
      <button class="ghost-calendar-cell" data-outside-month
        aria-disabled="true" data-state="${state}">1</button>`
    host.innerHTML = `
      ${day('selected')}${day('range-start')}${day('range-end')}
      <div class="ghost-tree-select-content">
        <div class="ghost-tree-item" data-match></div>
        <div class="ghost-tree-item">
          <div class="ghost-tree-trigger" data-disabled>Disabled</div>
        </div>
      </div>
      <span style="color: GrayText">System gray</span>
      <span style="color: HighlightText">Highlight text</span>`
    document.body.append(host)
    return [...host.querySelectorAll('button, .ghost-tree-trigger, span')].map(
      (element) => getComputedStyle(element).color,
    )
  })

  const [selected, start, end, row, gray, highlight] = colors
  expect([selected, start, end]).toEqual([highlight, highlight, highlight])
  expect(row).toBe(gray)
})
