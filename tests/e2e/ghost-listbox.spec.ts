import type { Locator, Page } from '@playwright/test'

import { expectNoAxeViolations } from '../support/axe'
import { waitForExamplePreview } from '../support/examples'
import { expect, playgroundTest as test } from '../support/playground'

/*
 * GhostListbox keyboard, pointer, focus and context-menu evidence
 * (docs/components/listbox-spec.md, "Test plan"). The two mail walkthroughs
 * run on examples/listbox/mail-list and mail-list-multiple; edge cases run on
 * the playground ListboxReference fixture (/listbox.html). Every case presses the documented
 * key and asserts real focus and accessibility state.
 */

const LISTBOX_AXE = {
  include: ['[role="listbox"]', '[role="menu"]', '[role="toolbar"]'],
}

function option(scope: Page | Locator, name: string | RegExp): Locator {
  return scope.getByRole('option', { name, exact: typeof name === 'string' })
}

/** Puts focus on a control just before `target` so `Tab` enters it. */
async function focusBefore(target: Locator): Promise<void> {
  await target.evaluate((element) => {
    const before = document.createElement('button')
    before.type = 'button'
    before.textContent = 'Before list'
    element.before(before)
    before.focus()
  })
}

async function selectedNames(listbox: Locator): Promise<string[]> {
  return listbox
    .locator('[role="option"][aria-selected="true"]')
    .evaluateAll((nodes) => nodes.map((node) => node.textContent.trim()))
}

async function textSelection(page: Page): Promise<string> {
  return page.evaluate(() => window.getSelection()?.toString() ?? '')
}

function fixture(page: Page, testId: string): Locator {
  return page.getByTestId(testId)
}

test.describe('GhostListbox @component:GhostListbox', () => {
  test('listbox/mail-list: single walkthrough, every documented key, row actions, and Axe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/mail-list')
    const listbox = page.getByRole('listbox', { name: 'Inbox' })
    await expect(listbox).toBeVisible()
    await expect(listbox).not.toHaveAttribute('aria-multiselectable')
    await expect(listbox.locator('[tabindex="0"]')).toHaveCount(1)
    await expectNoAxeViolations(page, LISTBOX_AXE)

    const invoice = option(listbox, /^Billing: Invoice 4821/)
    const build = option(listbox, /^Build bot: Nightly build passed/)
    const design = option(listbox, /^Design review: Header spacing/)
    const receipt = option(listbox, /^Billing: Receipt 4790/)
    const ticket = option(listbox, /^Support: Ticket 311 resolved/)
    // The full row text names the option, sender and subject first
    // (see "Accessible name" in the listbox spec).
    await expect(invoice).toHaveAccessibleName(
      'Billing: Invoice 4821 Your November invoice is ready to download. Nov 30',
    )

    // Step 1: Tab lands on the selected first message.
    await focusBefore(listbox)
    await page.keyboard.press('Tab')
    await expect(invoice).toBeFocused()
    await expect(invoice).toHaveAttribute('aria-selected', 'true')

    // Step 2: selection follows focus.
    await page.keyboard.press('ArrowDown')
    await expect(build).toBeFocused()
    await expect(build).toHaveAttribute('aria-selected', 'true')
    await expect(invoice).toHaveAttribute('aria-selected', 'false')
    await expect(
      page.getByRole('heading', { name: 'Nightly build passed' }),
    ).toBeVisible()

    // Step 3: End, then Home.
    await page.keyboard.press('End')
    await expect(ticket).toBeFocused()
    await expect(ticket).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Home')
    await expect(invoice).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(invoice).toBeFocused()

    // Step 4: typeahead.
    await page.keyboard.press('d')
    await expect(design).toBeFocused()
    await expect(design).toHaveAttribute('aria-selected', 'true')

    // Enter and Space keep the focused option selected.
    await page.keyboard.press('Enter')
    await page.keyboard.press(' ')
    await expect(design).toHaveAttribute('aria-selected', 'true')
    await expect(design).toBeFocused()

    // Steps 5 and 6: Shift+F10 keeps the selection, Escape returns focus.
    await page.keyboard.press('Shift+F10')
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await expect(page.getByRole('menuitem', { name: 'Archive' })).toBeFocused()
    await expect(design).toHaveAttribute('aria-selected', 'true')
    await expectNoAxeViolations(page, LISTBOX_AXE)
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(design).toBeFocused()

    // The ContextMenu key opens the same menu.
    await page.keyboard.press('ContextMenu')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(design).toBeFocused()

    // Step 7: Delete from the menu; focus recovers to the next message.
    await page.keyboard.press('Shift+F10')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(design).toHaveCount(0)
    await expect(receipt).toBeFocused()
    await expect(receipt).toHaveAttribute('aria-selected', 'true')
    await expect(listbox.getByRole('option')).toHaveCount(4)
    await expect(listbox.locator('[tabindex="0"]')).toHaveCount(1)

    // The same action is on the toolbar.
    await page.getByRole('button', { name: 'Archive' }).click()
    await expect(receipt).toHaveCount(0)
    await expect(ticket).toHaveAttribute('aria-selected', 'true')

    // Tab leaves the list; Shift+Tab returns to the single stop.
    await ticket.focus()
    await page.keyboard.press('Tab')
    await expect(listbox.locator(':focus')).toHaveCount(0)
    await page.keyboard.press('Shift+Tab')
    await expect(ticket).toBeFocused()
    await expectNoAxeViolations(page, LISTBOX_AXE)
  })

  test('listbox/mail-list-multiple: multiple walkthrough with pointer, ranges, Ctrl+A, and the context menu', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(
      page,
      playgroundUrl,
      'listbox/mail-list-multiple',
    )
    const listbox = page.getByRole('listbox', { name: 'Triage' })
    await expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
    await expectNoAxeViolations(page, LISTBOX_AXE)
    const status = page.getByRole('status')

    const invoice = option(listbox, /^Billing: Invoice 4821/)
    const build = option(listbox, /^Build bot:/)
    const design = option(listbox, /^Design review:/)
    const ticket = option(listbox, /^Support:/)

    // Step 1: a plain click replaces the selection and sets the anchor.
    await invoice.click()
    await expect(invoice).toBeFocused()
    expect(await selectedNames(listbox)).toHaveLength(1)

    // Step 2: Shift+click selects the range without selecting page text.
    await design.click({ modifiers: ['Shift'] })
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(3)
    expect(await textSelection(page)).toBe('')

    // Step 3: Ctrl+click toggles.
    await build.click({ modifiers: ['Control'] })
    await expect(build).toHaveAttribute('aria-selected', 'false')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(2)

    // Step 4: right-click on an unselected row selects only it.
    await ticket.click({ button: 'right' })
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(1)
    await expect(ticket).toHaveAttribute('aria-selected', 'true')
    await expectNoAxeViolations(page, LISTBOX_AXE)

    // Step 5: Escape returns focus to the row; Ctrl+A selects all five.
    await page.keyboard.press('Escape')
    await expect(ticket).toBeFocused()
    await page.keyboard.press('Control+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(5)
    await expect(status).toContainText('5 messages selected')

    // Step 6: arrows move focus only; Space deselects.
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(design).toBeFocused()
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(5)
    await page.keyboard.press(' ')
    await expect(design).toHaveAttribute('aria-selected', 'false')

    // Step 7: the ContextMenu key on an unselected row collapses the selection.
    await page.keyboard.press('ContextMenu')
    await expect(menu).toBeVisible()
    await expect(design).toHaveAttribute('aria-selected', 'true')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(1)
    await expect(status).toContainText('1 message selected')

    // Clicking another row while the menu is open closes it and selects
    // that row without sending focus back to the first row.
    await build.click()
    await expect(menu).toBeHidden()
    await expect(build).toBeFocused()
    await expect(build).toHaveAttribute('aria-selected', 'true')
    await expect(design).toHaveAttribute('aria-selected', 'false')

    // Right-clicking another row while open reopens on that row.
    await build.click({ button: 'right' })
    await expect(menu).toBeVisible()
    await invoice.click({ button: 'right' })
    await expect(menu).toBeVisible()
    await expect(invoice).toHaveAttribute('aria-selected', 'true')
    await expect(build).toHaveAttribute('aria-selected', 'false')

    // Deleting the focused row from the menu recovers focus by the rule.
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await expect(invoice).toHaveCount(0)
    await expect(build).toBeFocused()

    // A bulk delete of the whole selection leaves the empty root focused.
    await page.keyboard.press('Control+a')
    await page.keyboard.press('Shift+F10')
    await page.getByRole('menuitem', { name: 'Delete' }).click()
    await expect(listbox.getByRole('option')).toHaveCount(0)
    await expect(listbox).toBeFocused()
    await expect(listbox).toHaveAttribute('tabindex', '0')

    // An empty list does not open the menu.
    await listbox.click({ button: 'right' })
    await expect(menu).toBeHidden()
  })

  test('listbox/multiple: Space, Shift+Arrow, Shift+Space, Ctrl+Shift+Home / End, and Ctrl+A twice', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/multiple')
    const listbox = page.getByRole('listbox', { name: 'Toppings' })
    await expectNoAxeViolations(page, LISTBOX_AXE)
    const basil = option(listbox, 'Basil')
    const mozzarella = option(listbox, 'Mozzarella')
    const mushroom = option(listbox, 'Mushroom')
    const olive = option(listbox, 'Olive')
    const pepper = option(listbox, 'Roasted pepper')

    await focusBefore(listbox)
    await page.keyboard.press('Tab')
    await expect(basil).toBeFocused()

    // Space toggles and sets the anchor.
    await page.keyboard.press(' ')
    await expect(basil).toHaveAttribute('aria-selected', 'false')
    await page.keyboard.press(' ')
    await expect(basil).toHaveAttribute('aria-selected', 'true')

    // Shift+ArrowDown moves and toggles the newly focused option.
    await page.keyboard.press('Shift+ArrowDown')
    await expect(mozzarella).toBeFocused()
    await expect(mozzarella).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Shift+ArrowUp')
    await expect(basil).toBeFocused()
    await expect(basil).toHaveAttribute('aria-selected', 'false')

    // Shift+Space ranges from the anchor (Basil) to the focused option.
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(mushroom).toBeFocused()
    await page.keyboard.press('Shift+Space')
    for (const row of [basil, mozzarella, mushroom]) {
      await expect(row).toHaveAttribute('aria-selected', 'true')
    }
    await expect(olive).toHaveAttribute('aria-selected', 'false')

    // Ctrl+Shift+End and Ctrl+Shift+Home select to the ends.
    await page.keyboard.press('Control+Shift+End')
    await expect(pepper).toBeFocused()
    await expect(olive).toHaveAttribute('aria-selected', 'true')
    await expect(pepper).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Control+Shift+Home')
    await expect(basil).toBeFocused()

    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(5)

    // Ctrl+A twice: everything was selected, so none, then all again.
    await page.keyboard.press('Control+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(0)
    await page.keyboard.press('Control+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(5)
    await page.keyboard.press('Control+a')

    // Unlisted chords stay with the browser.
    const prevented = await basil.evaluate((element) => {
      const results: boolean[] = []
      for (const init of [
        { key: 'ArrowDown', ctrlKey: true },
        { key: 'Home', shiftKey: true },
      ]) {
        const event = new KeyboardEvent('keydown', {
          ...init,
          bubbles: true,
          cancelable: true,
        })
        element.dispatchEvent(event)
        results.push(event.defaultPrevented)
      }
      return results
    })
    expect(prevented).toEqual([false, false])
    await expect(basil).toBeFocused()

    // Pointer, toggle behavior: click and tap toggle; Shift+click adds a range.
    await olive.click()
    await expect(olive).toHaveAttribute('aria-selected', 'true')
    await expect(olive).toBeFocused()
    await mozzarella.click({ modifiers: ['Shift'] })
    for (const row of [mozzarella, mushroom, olive]) {
      await expect(row).toHaveAttribute('aria-selected', 'true')
    }
    expect(await textSelection(page)).toBe('')
    await mushroom.click({ modifiers: ['Control'] })
    await expect(mushroom).toHaveAttribute('aria-selected', 'false')
    await expectNoAxeViolations(page, LISTBOX_AXE)
  })

  test('listbox/multiple: macOS key mapping uses Cmd, and Ctrl+click is the context-menu path', async ({
    page,
    playgroundUrl,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'platform', {
        get: () => 'MacIntel',
      })
    })
    await waitForExamplePreview(page, playgroundUrl, 'listbox/multiple')
    const listbox = page.getByRole('listbox', { name: 'Toppings' })
    const basil = option(listbox, 'Basil')
    const olive = option(listbox, 'Olive')
    await basil.focus()
    await page.keyboard.press('Control+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(1)
    await page.keyboard.press('Meta+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(5)
    await page.keyboard.press('Meta+Shift+Home')
    await expect(basil).toBeFocused()
    await olive.click({ modifiers: ['Control'] })
    await expect(olive).toHaveAttribute('aria-selected', 'true')
    await olive.click({ modifiers: ['Meta'] })
    await expect(olive).toHaveAttribute('aria-selected', 'false')
  })

  test('listbox/horizontal: ArrowLeft and ArrowRight follow reading order in LTR and RTL', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/horizontal')
    const listbox = page.getByRole('listbox', { name: 'Shirt size' })
    await expect(listbox).toHaveAttribute('aria-orientation', 'horizontal')
    await expectNoAxeViolations(page, LISTBOX_AXE)
    const medium = option(listbox, 'M')
    await focusBefore(listbox)
    await page.keyboard.press('Tab')
    await expect(medium).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(medium).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(option(listbox, 'L')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(medium).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(medium).toHaveAttribute('aria-selected', 'true')

    await page.getByRole('switch', { name: 'Right-to-left' }).click()
    await medium.focus()
    await page.keyboard.press('ArrowRight')
    await expect(option(listbox, 'S')).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(medium).toBeFocused()
  })

  test('listbox/groups: grouped options, a skipped disabled option, and Axe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/groups')
    const listbox = page.getByRole('listbox', { name: 'Saved views' })
    await expect(listbox.getByRole('group', { name: 'Pinned' })).toBeVisible()
    await expect(listbox.getByRole('group', { name: 'Team' })).toBeVisible()
    await expectNoAxeViolations(page, LISTBOX_AXE)
    const review = option(listbox, 'Waiting for my review')
    await focusBefore(listbox)
    await page.keyboard.press('Tab')
    await expect(review).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(option(listbox, 'Needs triage')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(option(listbox, 'Release blockers')).toBeFocused()
    await expect(option(listbox, 'Archived board')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  test('listbox/basic: headless single selection and Axe', async ({
    page,
    playgroundUrl,
  }) => {
    await waitForExamplePreview(page, playgroundUrl, 'listbox/basic')
    const listbox = page.getByRole('listbox', { name: 'Deploy region' })
    await expectNoAxeViolations(page, LISTBOX_AXE)
    await option(listbox, 'EU Central').click()
    await expect(option(listbox, 'EU Central')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await expect(page.getByText('Deploying to eu-central')).toBeVisible()
  })
})

test.describe('GhostListbox fixtures @component:GhostListbox', () => {
  test.beforeEach(async ({ page, playgroundUrl }) => {
    // The fixture has its own page so its listboxes and tab stops stay out
    // of the shared playground page.
    await page.goto(new URL('/listbox.html', playgroundUrl).href)
    await expect(
      page.getByRole('heading', { name: 'Listbox fixtures' }),
    ).toBeAttached()
  })

  test('arrows at both ends with and without loop, disabled options, and removal from a key handler', async ({
    page,
  }) => {
    const looping = fixture(page, 'listbox-loop')
    await looping.scrollIntoViewIfNeeded()
    await focusBefore(looping)
    await page.keyboard.press('Tab')
    const alpha = option(looping, 'Alpha')
    await expect(alpha).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(option(looping, 'Echo')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(alpha).toBeFocused()
    // Bravo is disabled and skipped.
    await page.keyboard.press('ArrowDown')
    await expect(option(looping, 'Charlie')).toBeFocused()
    await expect(option(looping, 'Bravo')).toHaveAttribute(
      'aria-disabled',
      'true',
    )

    // A consumer Delete shortcut removes the row; focus moves to the next.
    await page.keyboard.press('Delete')
    await expect(option(looping, 'Charlie')).toHaveCount(0)
    await expect(option(looping, 'Delta')).toBeFocused()
    await page.keyboard.press('End')
    await page.keyboard.press('Delete')
    await expect(option(looping, 'Delta')).toBeFocused()

    // Without loop, the ends stay put.
    const scroll = fixture(page, 'listbox-scroll')
    await option(scroll, 'Row 1').focus()
    await page.keyboard.press('ArrowUp')
    await expect(option(scroll, 'Row 1')).toBeFocused()
    await page.keyboard.press('End')
    await page.keyboard.press('ArrowDown')
    await expect(option(scroll, 'Row 40')).toBeFocused()
  })

  test('typeahead: single, multi-character, repeated cycling, Space in a query, reset, IME, a lone Shift, and an Alt chord', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-typeahead')
    await option(listbox, 'Billing').focus()
    await page.keyboard.press('d')
    await expect(option(listbox, 'Design review')).toBeFocused()
    // Repeated characters cycle through matches.
    await page.keyboard.press('d')
    await expect(option(listbox, 'Design system')).toBeFocused()
    await page.keyboard.press('d')
    await expect(option(listbox, 'Docs')).toBeFocused()
    await page.waitForTimeout(600)

    // Multi-character query, with Space inside it (no toggle).
    await option(listbox, 'Billing').focus()
    await page.keyboard.type('design s')
    await expect(option(listbox, 'Design system')).toBeFocused()
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(0)

    // After 500 ms the buffer resets and Space toggles again.
    await page.waitForTimeout(600)
    await page.keyboard.press(' ')
    await expect(option(listbox, 'Design system')).toHaveAttribute(
      'aria-selected',
      'true',
    )

    // A lone Shift keydown keeps the buffer.
    await page.waitForTimeout(600)
    await option(listbox, 'Billing').focus()
    await page.keyboard.press('d')
    await page.keyboard.press('Shift')
    await page.keyboard.press('a')
    await expect(option(listbox, 'Dashboards')).toBeFocused()

    // An unhandled non-printable Alt chord still ends the query, so "b"
    // starts a new one instead of extending "d" to "db".
    await page.waitForTimeout(600)
    await option(listbox, 'Billing').focus()
    await page.keyboard.press('d')
    await expect(option(listbox, 'Design review')).toBeFocused()
    await page.keyboard.press('Alt+ArrowDown')
    await expect(option(listbox, 'Design review')).toBeFocused()
    await page.keyboard.press('b')
    await expect(option(listbox, 'Billing')).toBeFocused()

    // IME composition keys are ignored.
    await page.waitForTimeout(600)
    await option(listbox, 'Dashboards').focus()
    const handled = await option(listbox, 'Dashboards').evaluate((element) => {
      const event = new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      })
      element.dispatchEvent(event)
      return event.defaultPrevented
    })
    expect(handled).toBe(false)
    await expect(option(listbox, 'Dashboards')).toBeFocused()
  })

  test('keyboard movement keeps the focused option in a scrolled list in view', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-scroll')
    await option(listbox, 'Row 1').focus()
    await page.keyboard.press('End')
    const last = option(listbox, 'Row 40')
    await expect(last).toBeFocused()
    await expect(last).toBeInViewport()
    const inside = await listbox.evaluate((element) => {
      const box = element.getBoundingClientRect()
      const row = element.querySelector('[data-value="row-40"]')
      const rowBox = row?.getBoundingClientRect()
      return rowBox !== undefined && rowBox.bottom <= box.bottom + 1
    })
    expect(inside).toBe(true)
    for (let index = 0; index < 20; index += 1) {
      await page.keyboard.press('ArrowUp')
    }
    await expect(option(listbox, 'Row 20')).toBeInViewport()
  })

  test('a disabled list is reachable with Tab and scrolls with the keyboard', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-disabled')
    await focusBefore(listbox)
    await page.keyboard.press('Tab')
    await expect(listbox).toBeFocused()
    await expect(listbox).toHaveAttribute('aria-disabled', 'true')
    await expect(option(listbox, 'Row 2')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    const before = await listbox.evaluate((element) => element.scrollTop)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('PageDown')
    await expect
      .poll(() => listbox.evaluate((element) => element.scrollTop))
      .toBeGreaterThan(before)
    await option(listbox, 'Row 1').click({ force: true })
    await expect(option(listbox, 'Row 1')).toHaveAttribute(
      'aria-selected',
      'false',
    )
    await expect(option(listbox, 'Row 1')).not.toBeFocused()
    // A disabled list never opens a context menu.
    const disabledMenuList = fixture(page, 'listbox-menu-disabled')
    await option(disabledMenuList, 'Archive').click({
      button: 'right',
      force: true,
    })
    await expect(page.getByRole('menu')).toBeHidden()
  })

  test('an empty list is the tab stop and hands it to the first option that mounts', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-empty')
    await expect(listbox).toHaveAttribute('tabindex', '0')
    await listbox.click({ button: 'right' })
    await expect(page.getByRole('menu')).toBeHidden()
    await listbox.focus()
    await expect(listbox).toBeFocused()
    await fixture(page, 'listbox-empty-add').evaluate((button) => {
      ;(button as HTMLButtonElement).click()
    })
    await expect(option(listbox, 'Item 1')).toBeFocused()
    await expect(listbox).not.toHaveAttribute('tabindex', '0')
  })

  test('Escape inside a dialog closes the dialog', async ({ page }) => {
    await fixture(page, 'listbox-dialog-open').click()
    const dialog = page.getByRole('dialog', { name: 'Letters' })
    await expect(dialog).toBeVisible()
    const listbox = dialog.getByRole('listbox', { name: 'Letters' })
    await option(listbox, 'X-ray').focus()
    await page.keyboard.press('ArrowDown')
    await expect(option(listbox, 'Yankee')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  })

  test('context menu vetoes, a disabled trigger, and long-press without a following click toggle', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-menu')
    const menu = page.getByRole('menu')
    const inbox = option(listbox, 'Inbox')
    const drafts = option(listbox, 'Drafts')

    // Disabled option, group label, and padding do not open the menu.
    await option(listbox, 'Spam').click({ button: 'right', force: true })
    await expect(menu).toBeHidden()
    await listbox.getByText('Folders').click({ button: 'right' })
    await expect(menu).toBeHidden()
    await listbox.click({ button: 'right', position: { x: 4, y: 4 } })
    await expect(menu).toBeHidden()
    await expect(inbox).toHaveAttribute('aria-selected', 'true')

    // A disabled trigger leaves the selection unchanged.
    await fixture(page, 'listbox-menu-disable').check()
    await drafts.click({ button: 'right' })
    await expect(menu).toBeHidden()
    await expect(inbox).toHaveAttribute('aria-selected', 'true')
    await fixture(page, 'listbox-menu-disable').uncheck()

    // Right-click on a selected option keeps it; focus returns on Escape.
    await inbox.click({ button: 'right' })
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(inbox).toBeFocused()

    // Long-press on an unselected row selects it and opens the menu; the
    // click when the finger lifts does not change the selection again.
    const box = await drafts.boundingBox()
    if (!box) throw new Error('Drafts has no box')
    const point = { x: box.x + 10, y: box.y + box.height / 2 }
    await drafts.dispatchEvent('pointerdown', {
      pointerType: 'touch',
      pointerId: 7,
      button: 0,
      clientX: point.x,
      clientY: point.y,
      bubbles: true,
    })
    await page.waitForTimeout(700)
    await expect(menu).toBeVisible()
    await expect(drafts).toHaveAttribute('aria-selected', 'true')
    await expect(inbox).toHaveAttribute('aria-selected', 'false')
    await drafts.dispatchEvent('pointerup', {
      pointerType: 'touch',
      pointerId: 7,
      bubbles: true,
    })
    await drafts.dispatchEvent('click', { bubbles: true, button: 0 })
    await expect(drafts).toHaveAttribute('aria-selected', 'true')
    await page.getByRole('menuitem', { name: 'Open' }).click()
    await expect(fixture(page, 'listbox-menu-log')).toHaveText('Opened drafts')
    await expect(drafts).toBeFocused()
    await expectNoAxeViolations(page, {
      include: [
        '[data-testid="listbox-menu"]',
        '[data-testid="listbox-empty"]',
      ],
    })
  })

  test('right-clicking a disabled option moves no focus and opens no menu', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-menu')
    const inbox = option(listbox, 'Inbox')
    const spam = option(listbox, 'Spam')
    await inbox.focus()
    await spam.click({ button: 'right', force: true })
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(spam).not.toBeFocused()
    await expect(inbox).toBeFocused()
  })

  test('pressing a disabled option while the menu is open closes it and keeps focus on the row', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-menu')
    const inbox = option(listbox, 'Inbox')
    await inbox.click({ button: 'right' })
    await expect(page.getByRole('menu')).toBeVisible()
    await option(listbox, 'Spam').click({ force: true })
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(inbox).toBeFocused()
    await expect(option(listbox, 'Spam')).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  test('closing the menu after its action disables the row moves focus to an enabled row', async ({
    page,
  }) => {
    const listbox = fixture(page, 'listbox-menu')
    const inbox = option(listbox, 'Inbox')
    const drafts = option(listbox, 'Drafts')
    await drafts.focus()
    await page.keyboard.press('Shift+F10')
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(drafts).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('menuitem', { name: 'Mute' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(drafts).toHaveAttribute('aria-disabled', 'true')
    await expect(drafts).not.toBeFocused()
    await expect(inbox).toBeFocused()
    await expect(listbox.locator('[tabindex="0"]')).toHaveCount(1)
    await expect(inbox).toHaveAttribute('tabindex', '0')
  })

  test('1,000 options: arrow keys and Ctrl+A stay responsive', async ({
    page,
  }) => {
    await fixture(page, 'listbox-perf-render').click()
    const listbox = fixture(page, 'listbox-perf')
    await expect(listbox.getByRole('option')).toHaveCount(1000)
    await option(listbox, 'Option 1').focus()
    const started = Date.now()
    for (let index = 0; index < 20; index += 1) {
      await page.keyboard.press('ArrowDown')
    }
    await expect(option(listbox, 'Option 21')).toBeFocused()
    await page.keyboard.press('Control+a')
    await expect(listbox.locator('[aria-selected="true"]')).toHaveCount(1000)
    await page.keyboard.press('End')
    await expect(option(listbox, 'Option 1000')).toBeFocused()
    expect(Date.now() - started).toBeLessThan(5000)
  })
})
