import { expect } from '@playwright/test'

import { waitForExamplePreview } from '../support'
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

/*
 * An app writes details in a row in the muted token. On the highlight they take
 * the text color of the highlight. A field in the row keeps its own colors.
 */
test('forced colors keep muted text of an app readable on the highlight', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(`${playgroundUrl}/placeholder-text.html`)
  await expect(page.getByTestId('default-light')).toBeVisible()

  const colors = await page.evaluate(() => {
    const host = document.createElement('div')
    host.className = 'ghost-theme'
    const details = `
      <span style="color: var(--ghost-text-muted)">2 h ago</span>
      <span style="color: var(--ghost-text-subtle)">Draft</span>`
    const option = (content: string) => `
      <div class="${content}" data-themed>
        <div data-part="option" data-state="checked">${details}</div>
      </div>`
    host.innerHTML = ['select', 'combobox', 'time-picker']
      .map((name) => option(`ghost-${name}-content`))
      .join('')
    document.body.append(host)
    return [...host.querySelectorAll('[data-part="option"]')].map((element) => {
      const { color, backgroundColor } = getComputedStyle(element)
      return {
        color,
        backgroundColor,
        details: [...element.children].map(
          (child) => getComputedStyle(child).color,
        ),
      }
    })
  })

  expect(colors).toHaveLength(3)
  for (const { color, backgroundColor, details } of colors) {
    expect(color).not.toBe(backgroundColor)
    expect(details).toEqual([color, color])
  }
})

test('forced colors keep muted text of a selected Gantt row readable', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'gantt/edit-dates',
  )
  const row = preview.locator('[data-part="row"]').first()
  await row.evaluate((element) => {
    element.toggleAttribute('data-selected', true)
    const detail = document.createElement('span')
    detail.id = 'detail'
    detail.style.color = 'var(--ghost-text-muted)'
    detail.textContent = '3 days'
    element.firstElementChild?.append(detail)
  })
  const cell = row.locator('> *').first()
  const color = await cell.evaluate(
    (element) => getComputedStyle(element).color,
  )
  await expect(cell.locator('#detail')).toHaveCSS('color', color)
})

/* All segment labels have one color, and their borders cover the indicator. */
test('forced colors show which segment is selected', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'segmented-control/themed',
  )
  const [highlight, highlightText] = await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.cssText =
      'background-color: Highlight; color: HighlightText; forced-color-adjust: none'
    document.body.append(probe)
    const { backgroundColor, color } = getComputedStyle(probe)
    return [backgroundColor, color]
  })
  const week = preview.getByRole('button', { name: 'Week' })
  const month = preview.getByRole('button', { name: 'Month' })

  await expect(week).toHaveCSS('background-color', highlight)
  await expect(week).toHaveCSS('color', highlightText)
  await expect(month).not.toHaveCSS('background-color', highlight)

  await month.click()
  await expect(month).toHaveCSS('background-color', highlight)
  await expect(week).not.toHaveCSS('background-color', highlight)

  // A disabled choice stays filled, in the gray of disabled text.
  const disabled = await month.evaluate((item) => {
    item.setAttribute('aria-disabled', 'true')
    const probe = document.createElement('span')
    probe.style.cssText = 'color: GrayText; background-color: Canvas'
    document.body.append(probe)
    const [own, system] = [getComputedStyle(item), getComputedStyle(probe)]
    return {
      fillIsGray: own.backgroundColor === system.color,
      textIsCanvas: own.color === system.backgroundColor,
      opacity: own.opacity,
    }
  })
  expect(disabled).toEqual({
    fillIsGray: true,
    textIsCanvas: true,
    opacity: '1',
  })
})

test('forced colors show which button is pressed or loading', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'diff/side-by-side',
  )
  const button = preview.getByRole('button', { name: 'Side by side' })
  const highlight = await page.evaluate(() => {
    const probe = document.createElement('span')
    probe.style.cssText =
      'background-color: Highlight; forced-color-adjust: none'
    document.body.append(probe)
    return getComputedStyle(probe).backgroundColor
  })

  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await expect(button).toHaveCSS('background-color', highlight)
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect(button).not.toHaveCSS('background-color', highlight)

  // The spinner takes the place of the label.
  await button.evaluate((element) => {
    element.setAttribute('data-state', 'loading')
  })
  await expect(button).toHaveCSS('color', 'rgba(0, 0, 0, 0)')
})

test('forced colors gray the disabled rows of headless menus and palettes', async ({
  page,
  playgroundUrl,
}) => {
  await page.emulateMedia({ forcedColors: 'active' })
  for (const [id, opener, role, disabled, enabled] of [
    ['submenu/basic', 'Share file', 'menuitem', 'Publish to', 'Copy link'],
    [
      'command-palette/basic',
      'Open command palette',
      'option',
      'Go to billing',
      'Go to issues',
    ],
  ] as const) {
    const preview = await waitForExamplePreview(page, playgroundUrl, id)
    await preview.getByRole('button', { name: opener }).click()
    const gray = await page.evaluate(() => {
      const probe = document.createElement('span')
      probe.style.color = 'GrayText'
      document.body.append(probe)
      return getComputedStyle(probe).color
    })
    await expect(page.getByRole(role, { name: disabled })).toHaveCSS(
      'color',
      gray,
    )
    await expect(page.getByRole(role, { name: enabled })).not.toHaveCSS(
      'color',
      gray,
    )
  }
})
