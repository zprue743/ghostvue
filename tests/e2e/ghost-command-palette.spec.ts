import type { Locator, Page } from '@playwright/test'

import {
  AxeBuilder,
  waitForExamplePreview,
  gotoPlaygroundSection,
} from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const tag = '@component:GhostCommandPalette'

async function axe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
}

/** Asserts the input's active descendant is the option with `name`. */
async function expectActive(
  page: Page,
  input: Locator,
  name: string,
): Promise<void> {
  const option = page.getByRole('option', { name, exact: true })
  await expect(option).toHaveAttribute('aria-selected', 'true')
  const id = await option.getAttribute('id')
  expect(id).toBeTruthy()
  await expect(input).toHaveAttribute('aria-activedescendant', id ?? '')
}

test.describe('GhostCommandPalette', { tag }, () => {
  test('command-palette/basic: keyboard-only activation, grouped labels, Tab trap, empty state, focus restore, and axe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/basic')
    const trigger = page.getByRole('button', { name: 'Open command palette' })
    const dialog = page.getByRole('dialog', { name: 'Command palette' })
    await axe(page)

    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const input = page.getByRole('combobox', { name: 'Command palette' })
    const listbox = page.getByRole('listbox')
    await expect(input).toBeFocused()
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await expect(input).toHaveAttribute(
      'aria-controls',
      (await listbox.getAttribute('id')) ?? '',
    )
    await expect(page.getByRole('group', { name: 'Navigation' })).toBeVisible()
    await expect(page.getByRole('group', { name: 'Actions' })).toBeVisible()
    await expect(
      page.getByRole('option', { name: 'Go to billing' }),
    ).toHaveAttribute('aria-disabled', 'true')
    await axe(page)

    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Go to dashboard')
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Go to issues')
    // Disabled "Go to billing" is skipped; the separator is never a stop.
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Create issue')
    await page.keyboard.press('ArrowUp')
    await expectActive(page, input, 'Go to issues')
    await page.keyboard.press('End')
    await expectActive(page, input, 'Invite teammate')
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Go to dashboard')
    await page.keyboard.press('ArrowUp')
    await expectActive(page, input, 'Invite teammate')
    await page.keyboard.press('Home')
    await expectActive(page, input, 'Go to dashboard')
    await expect(input).toBeFocused()

    // The input is the only tabbable element; Tab stays in the modal.
    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()
    await page.keyboard.press('Shift+Tab')
    await expect(input).toBeFocused()

    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('output')).toHaveText('Go to dashboard')
    await expect(trigger).toBeFocused()

    // Reopen: the query was reset on close and nothing stays selected.
    await page.keyboard.press('Enter')
    await expect(input).toBeFocused()
    await expect(input).toHaveValue('')
    await expect(input).not.toHaveAttribute('aria-activedescendant')

    await input.pressSequentially('zzz')
    await expect(page.getByText('No commands found.')).toBeVisible()
    await expect(page.getByRole('listbox')).toHaveCount(0)
    await expect(page.locator('[data-part="announcer"]')).toHaveText(
      'No results available',
    )
    await axe(page)

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(page.locator('output')).toHaveText('Go to dashboard')
  })

  test('command-palette/basic: Home and End with Control or Shift edit the text, not the highlight @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/basic')
    await page.getByRole('button', { name: 'Open command palette' }).click()
    const input = page.getByRole('combobox', { name: 'Command palette' })
    const caret = () =>
      input.evaluate((element) =>
        element instanceof HTMLInputElement ? element.selectionStart : null,
      )
    await expect(input).toBeFocused()
    await page.keyboard.type('go')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Go to issues')

    await page.keyboard.press('Control+Home')
    await expect.poll(caret).toBe(0)
    await expectActive(page, input, 'Go to issues')
    await page.keyboard.press('Control+End')
    await expect.poll(caret).toBe(2)
    await expectActive(page, input, 'Go to issues')

    const selectedText = () =>
      input.evaluate((element) =>
        element instanceof HTMLInputElement
          ? element.value.slice(
              element.selectionStart ?? 0,
              element.selectionEnd ?? 0,
            )
          : null,
      )
    await page.keyboard.press('Shift+Home')
    await expect.poll(selectedText).toBe('go')
    await expectActive(page, input, 'Go to issues')
    await page.keyboard.press('Control+Home')
    await page.keyboard.press('Shift+End')
    await expect.poll(selectedText).toBe('go')
    await expectActive(page, input, 'Go to issues')
  })

  test('command-palette/basic: pointer activation and overlay dismissal', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/basic')
    const trigger = page.getByRole('button', { name: 'Open command palette' })
    const dialog = page.getByRole('dialog', { name: 'Command palette' })
    const input = page.getByRole('combobox')

    await trigger.click()
    await expect(input).toBeFocused()
    // Disabled items ignore presses (force skips Playwright's enabled check).
    await page
      .getByRole('option', { name: 'Go to billing' })
      .click({ force: true })
    await expect(dialog).toBeVisible()
    await expect(input).toBeFocused()
    await page.getByRole('option', { name: 'Create issue' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.locator('output')).toHaveText('Create issue')
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(dialog).toBeVisible()
    await page.mouse.click(5, 5)
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('command-palette/async: loading announcement, empty feedback, and out-of-order responses', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/async')
    const trigger = page.getByRole('button', { name: 'Search pages' })
    await trigger.click()
    const input = page.getByRole('combobox', { name: 'Search pages' })
    const dialog = page.getByRole('dialog', { name: 'Search pages' })
    await expect(input).toBeFocused()
    await expect(dialog).toHaveAttribute('data-themed', '')
    await expect(page.getByRole('option')).toHaveCount(6)

    // "r" answers in 280 ms and "re" in 160 ms: the stale "r" response
    // arrives last and must be ignored.
    await input.pressSequentially('re', { delay: 10 })
    await expect(page.getByRole('listbox')).toHaveAttribute('aria-busy', 'true')
    await expect(page.locator('[data-part="announcer"]')).toHaveText(
      'Loading results',
    )
    // The visible loading line duplicates the announcement, so it is hidden
    // from assistive technology.
    const status = dialog.getByText('Searching pages…')
    await expect(status).toBeVisible()
    await expect(status).toHaveAttribute('aria-hidden', 'true')
    await expect(page.getByRole('option')).toHaveCount(2)
    await expect(page.getByRole('listbox')).not.toHaveAttribute('aria-busy')
    await expect(status).toBeHidden()
    await page.waitForTimeout(400)
    await expect(page.getByRole('option')).toHaveCount(2)
    await expect(
      page.getByRole('option', { name: 'Release notes Product' }),
    ).toBeVisible()
    await expect(
      page.getByRole('option', { name: 'Sprint retro Engineering' }),
    ).toBeVisible()
    await expect(page.locator('[data-part="announcer"]')).toHaveText(
      '2 results available',
    )
    await axe(page)

    // No match: the empty message names the query and is announced.
    await input.pressSequentially('zzz')
    await expect(page.getByRole('option')).toHaveCount(0)
    await expect(dialog.getByText('No pages match “rezzz”.')).toBeVisible()
    await expect(page.locator('[data-part="announcer"]')).toHaveText(
      'No results available',
    )
    await axe(page)

    for (let index = 0; index < 3; index += 1) {
      await page.keyboard.press('Backspace')
    }
    await expect(page.getByRole('option')).toHaveCount(2)
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Release notes Product')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('output')).toHaveText('Release notes')
    await expect(trigger).toBeFocused()
  })

  test('command-palette/themed: Mod+J opens the themed palette, Enter runs a command, and focus returns', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/themed')
    const trigger = page.getByRole('button', { name: /Search commands/ })
    const dialog = page.getByRole('dialog', { name: 'Commands' })
    await expect(trigger).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+J Meta+J',
    )

    await trigger.focus()
    await page.keyboard.press('ControlOrMeta+j')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('data-themed', '')
    const input = page.getByRole('combobox', { name: 'Commands' })
    await expect(input).toBeFocused()
    await input.pressSequentially('theme')
    await expect(page.getByRole('option')).toHaveCount(2)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Switch to light theme')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('output')).toHaveText('Switch to light theme')
    await expect(trigger).toBeFocused()

    // The query reset on close, and a non-matching query shows the empty
    // message and announces it.
    await page.keyboard.press('ControlOrMeta+j')
    await expect(input).toHaveValue('')
    await input.pressSequentially('zzz')
    await expect(page.getByRole('option')).toHaveCount(0)
    await expect(dialog.getByText('No commands found.')).toBeVisible()
    await expect(page.locator('[data-part="announcer"]')).toHaveText(
      'No results available',
    )
    await axe(page)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test('command-palette/shortcut: Mod+J opens from a non-trigger opener and restores focus to it', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/shortcut')
    const draft = page.getByRole('textbox', { name: 'Draft' })
    const dialog = page.getByRole('dialog', { name: 'Formatting commands' })
    await axe(page)

    await draft.focus()
    await page.keyboard.press('ControlOrMeta+j')
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('combobox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(draft).toBeFocused()

    await page.keyboard.press('ControlOrMeta+j')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(dialog).toBeHidden()
    await expect(page.locator('output')).toHaveText('Toggle bold')
    await expect(draft).toBeFocused()
  })

  test('command-palette/virtualized: capped groups are navigable in order, and typing reaches the rest', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/virtualized',
    )
    await page.getByRole('button', { name: 'Find an entry' }).click()
    const input = page.getByRole('combobox')
    await expect(page.getByRole('option')).toHaveCount(50)
    for (const name of ['Records, 40 of 1,960', 'Reports, 10 of 40']) {
      await expect(page.getByRole('group', { name })).toBeAttached()
    }
    // The arrow keys go from the last shown record to the first report.
    for (let index = 0; index < 40; index++) {
      await page.keyboard.press('ArrowDown')
    }
    await expectActive(page, input, 'Open record 0040')
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Open report 01')
    await page.keyboard.press('End')
    await expectActive(page, input, 'Open report 10')
    await input.pressSequentially('1959')
    await expect(page.getByRole('option')).toHaveCount(1)
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Open record 1959')
    await page.keyboard.press('Enter')
    await expect(page.locator('output')).toHaveText('Open record 1959')
    await axe(page)
  })

  test('command-palette/virtualized: the list scrolls with the keyboard highlight, not the pointer @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/virtualized',
    )
    await page.getByRole('button', { name: 'Find an entry' }).click()
    const input = page.getByRole('combobox')
    const listbox = page.getByRole('listbox')
    const option = (name: string) =>
      page.getByRole('option', { name, exact: true })
    const scrollTop = () => listbox.evaluate((element) => element.scrollTop)

    await page.keyboard.press('End')
    await expectActive(page, input, 'Open report 10')
    await expect(option('Open report 10')).toBeInViewport({ ratio: 0.9 })
    // Wraps to the first option, back at the top.
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Open record 0001')
    await expect(option('Open record 0001')).toBeInViewport({ ratio: 0.9 })
    for (let index = 0; index < 20; index++) {
      await page.keyboard.press('ArrowDown')
    }
    await expectActive(page, input, 'Open record 0021')
    await expect(option('Open record 0021')).toBeInViewport({ ratio: 0.9 })
    await expect(input).toBeFocused()

    // Highlighting a clipped option by pointer leaves the list still.
    const before = await listbox.evaluate((element) => {
      element.scrollTop += 10
      return element.scrollTop
    })
    const box = await listbox.boundingBox()
    if (!box) throw new Error('The list is not laid out')
    await page.mouse.move(box.x + 20, box.y + box.height - 4)
    await page.mouse.move(box.x + 24, box.y + box.height - 4)
    expect(await scrollTop()).toBe(before)
  })

  test('command-palette/nested-pages: Enter runs the best match, and nothing without a query @cross-browser', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/nested-pages',
    )
    await page.getByRole('button', { name: 'Open commands' }).focus()
    await page.keyboard.press('Enter')
    const input = page.getByRole('combobox')
    const options = page.getByRole('option')
    await expect(input).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(options).toHaveCount(3)
    await expect(input).not.toHaveAttribute('aria-activedescendant')

    await page.keyboard.type('reg')
    await expectActive(page, input, 'Change region…')
    await expect(input).toBeFocused()
    if (browserName === 'chromium') await axe(page)

    // The new page starts with an empty query, so a second Enter runs nothing.
    await page.keyboard.press('Enter')
    await expect(options).toHaveText(['us-east', 'eu-west', 'ap-south'])
    await expect(input).not.toHaveAttribute('aria-activedescendant')
    await page.keyboard.press('Enter')
    await expect(page.locator('output')).toHaveText('None yet')

    // No pause between the query and Enter.
    await page.keyboard.type('eu')
    await page.keyboard.press('Enter')
    await expect(page.locator('output')).toHaveText('Change region: eu-west')
    // Focus returns at once. The exit motion can take seconds in a busy WebKit.
    await expect(
      page.getByRole('button', { name: 'Open commands' }),
    ).toBeFocused()
  })

  test('command-palette/virtualized: typing goes back to the first match, also under a resting pointer @cross-browser', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'command-palette/virtualized',
    )
    await page.getByRole('button', { name: 'Find an entry' }).click()
    const input = page.getByRole('combobox')
    const listbox = page.getByRole('listbox')
    const first = page.getByRole('option', { name: 'Open record 0001' })
    const box = await listbox.boundingBox()
    if (!box) throw new Error('The list is not laid out')
    await page.mouse.move(box.x + 20, box.y + box.height / 2)
    await page.mouse.move(box.x + 24, box.y + box.height / 2)
    await listbox.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await expect(input).toBeFocused()

    // The list stays long, so the scroll to the first item moves it under the
    // pointer. WebKit then reports a move of the pointer.
    await page.keyboard.type('record 00')
    await expect(page.getByRole('option')).toHaveCount(40)
    await expectActive(page, input, 'Open record 0001')
    await expect(first).toBeInViewport({ ratio: 0.9 })
    // Long enough for the move that WebKit reports after a scroll.
    await page.waitForTimeout(300)
    await expectActive(page, input, 'Open record 0001')

    await page.mouse.move(box.x + 28, box.y + box.height / 2)
    await expect(first).toHaveAttribute('aria-selected', 'false')
    await expect(input).toHaveAttribute('aria-activedescendant', /./)
  })

  test('modal palette keeps a nested portaled popover usable and stays open (C4, ADR 0012)', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'CommandPalette')
    const trigger = page.getByTestId('palette-nested-trigger')
    const content = page.getByTestId('palette-nested-content')
    await trigger.scrollIntoViewIfNeeded()
    await trigger.click()
    await expect(content).toBeVisible()
    const input = content.getByRole('combobox')
    await expect(input).toBeFocused()

    await page.keyboard.press('Tab')
    const popoverTrigger = page.getByTestId('palette-popover-trigger')
    await expect(popoverTrigger).toBeFocused()
    await page.keyboard.press('Enter')
    const popover = page.getByTestId('palette-popover-content')
    await expect(popover).toBeVisible()
    await expect(page.getByTestId('palette-popover-input')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByTestId('palette-popover-close')).toBeFocused()
    // Focus is outside the dialog root, yet the modal palette stays open.
    await expect(content).toBeVisible()
    await axe(page)

    await page.keyboard.press('Escape')
    await expect(popover).toHaveCount(0)
    await expect(content).toBeVisible()
    await expect(popoverTrigger).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(input).toBeFocused()

    await page.keyboard.press('Escape')
    await expect(content).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('non-modal palette closes when Tab leaves it, without pulling focus back (C4)', async ({
    page,
    playgroundUrl,
  }) => {
    await gotoPlaygroundSection(page, playgroundUrl, 'CommandPalette')
    const trigger = page.getByTestId('palette-nonmodal-trigger')
    const content = page.getByTestId('palette-nonmodal-content')
    const after = page.getByTestId('palette-after')
    await trigger.scrollIntoViewIfNeeded()
    await trigger.click()
    await expect(content).toBeVisible()
    await expect(content).not.toHaveAttribute('aria-modal')
    const input = content.getByRole('combobox')
    await expect(input).toBeFocused()
    await input.pressSequentially('pin')

    await page.keyboard.press('Tab')
    await expect(content).toHaveCount(0)
    await expect(after).toBeFocused()

    await trigger.click()
    await expect(content.getByRole('combobox')).toHaveValue('')
    // Like the combobox, the trigger is part of the widget: moving to it is
    // not departure. Leaving past it is.
    await page.keyboard.press('Shift+Tab')
    await expect(trigger).toBeFocused()
    await expect(content).toBeVisible()
    await page.keyboard.press('Shift+Tab')
    await expect(content).toHaveCount(0)
    await expect(trigger).not.toBeFocused()
  })

  test('IME composition keys do not move the highlight or activate', async ({
    page,
    playgroundUrl,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Composition is driven through CDP.')
    await waitForExamplePreview(page, playgroundUrl, 'command-palette/basic')
    await page.getByRole('button', { name: 'Open command palette' }).click()
    const input = page.getByRole('combobox')
    await expect(input).toBeFocused()
    const cdp = await page.context().newCDPSession(page)

    await cdp.send('Input.imeSetComposition', {
      text: 'g',
      selectionStart: 1,
      selectionEnd: 1,
    })
    await expect(input).toHaveValue('g')
    for (const key of ['ArrowDown', 'Enter', 'Escape']) {
      await page.keyboard.press(key)
      await expect(input, key).not.toHaveAttribute('aria-activedescendant')
      await expect(page.getByRole('dialog'), key).toBeVisible()
    }
    await cdp.send('Input.insertText', { text: 'g' })
    await page.keyboard.press('ArrowDown')
    await expectActive(page, input, 'Go to dashboard')
    await expect(page.locator('output')).toHaveText('None yet')
  })
})

test.describe('command-palette/themed open', { tag: ['@visual', tag] }, () => {
  test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })

  test('command-palette/themed open palette matches snapshots in light and dark', async ({
    page,
    playgroundUrl,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const mode of ['light', 'dark'] as const) {
      await waitForExamplePreview(
        page,
        playgroundUrl,
        'command-palette/themed',
        {
          mode,
        },
      )
      await page.evaluate(() => document.fonts.ready)
      await page.getByRole('button', { name: /Search commands/ }).click()
      const dialog = page.getByRole('dialog', { name: 'Commands' })
      await expect(dialog).toBeVisible()
      await page.keyboard.press('ArrowDown')
      await expect(dialog).toHaveScreenshot(
        `command-palette-themed-open-${mode}.png`,
      )
    }
  })
})
