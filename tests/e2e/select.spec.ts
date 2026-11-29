import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'

test.describe('GhostSelect', () => {
  test('opens, selects, and passes axe on the playground demo', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const trigger = page.getByTestId('select-demo-trigger')
      const content = page.getByTestId('select-demo-content')
      await trigger.scrollIntoViewIfNeeded()

      const closedAxe = await new AxeBuilder({ page })
        .include('[data-testid="select-demo-section"]')
        .analyze()
      expect(closedAxe.violations).toEqual([])

      await trigger.click()
      await expect(content).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')

      await page.getByRole('option', { name: '50 rows' }).click()
      await expect(content).toBeHidden()
      await expect(content).toHaveAttribute('data-state', 'closed')
      await expect(trigger).toContainText('50 rows')

      await trigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect(content).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(content).toBeHidden()
      await expect(content).toHaveAttribute('data-state', 'closed')
      await expect(trigger).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  test('real focus, typeahead, and selection follow rendered option order (GHO-162)', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const trigger = page.getByTestId('select-order-trigger')
      const content = page.getByTestId('select-order-content')
      await trigger.scrollIntoViewIfNeeded()

      const option = (name: string) =>
        content.getByRole('option', { name, exact: true })

      // Opening from the keyboard, then focusing an option directly, isolates
      // the listbox keyboard handlers (roving focus and typeahead) from the
      // trigger's open-focus timing, matching roving-focus-modifiers.spec.ts.
      async function openAndFocus(name: string): Promise<void> {
        await trigger.focus()
        await page.keyboard.press('ArrowDown')
        await expect(content).toBeVisible()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        await option(name).focus()
        await expect(option(name)).toBeFocused()
      }

      async function closeWithEscape(): Promise<void> {
        await page.keyboard.press('Escape')
        await expect(content).toBeHidden()
        await expect(trigger).toBeFocused()
      }

      // Filter + restore, then a keyed reorder: the registry still lists
      // banana before blueberry, but blueberry renders first.
      await page.getByTestId('select-order-filter').click()
      await page.getByTestId('select-order-restore').click()
      await page.getByTestId('select-order-reorder').click()
      await openAndFocus('Apple')
      await page.keyboard.press('Home')
      await expect(option('Cherry')).toBeFocused()
      await page.keyboard.press('End')
      await expect(option('Apple')).toBeFocused()
      await page.keyboard.press('b')
      await expect(option('Blueberry')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(option('Banana')).toBeFocused()
      await closeWithEscape()

      // Insertion before existing options with a disabled option skipped.
      await page.getByTestId('select-order-insert').click()
      await openAndFocus('Cherry')
      // Let the ~500ms typeahead buffer from the previous "b" expire so this
      // press starts a fresh query instead of searching for "bb".
      await page.waitForTimeout(550)
      await page.keyboard.press('b')
      await expect(option('Bilberry')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(option('Banana')).toBeFocused()
      await page.keyboard.press('Home')
      await expect(option('Bilberry')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toBeHidden()
      await expect(trigger).toContainText('Bilberry')
      await expect(trigger).toBeFocused()
    } finally {
      await playground.close()
    }
  })

  /*
   * Spec keyboard table: Enter, Space, ArrowDown and ArrowUp on the closed
   * trigger open the listbox and move real focus to the selected enabled
   * option, else the first (last for ArrowUp) enabled option. A previous
   * regression left focus on the trigger, so nothing here focuses an option
   * directly. Opening focus timing differs by engine, hence @cross-browser.
   */
  test('every opening key moves real focus into the list @cross-browser', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)
      const cases = [
        // No selection: first enabled option, or the last for ArrowUp.
        ['select-order', 'Enter', 'Apple'],
        ['select-order', ' ', 'Apple'],
        ['select-order', 'ArrowDown', 'Apple'],
        ['select-order', 'ArrowUp', 'Cherry'],
        // A selection wins over first/last for every key.
        ['select-demo', 'Enter', '25 rows'],
        ['select-demo', ' ', '25 rows'],
        ['select-demo', 'ArrowDown', '25 rows'],
        ['select-demo', 'ArrowUp', '25 rows'],
      ] as const
      for (const [demo, key, expected] of cases) {
        const trigger = page.getByTestId(`${demo}-trigger`)
        const content = page.getByTestId(`${demo}-content`)
        await trigger.scrollIntoViewIfNeeded()
        await expect(async () => {
          await trigger.focus()
          await page.keyboard.press(key)
          await expect(content).toBeVisible({ timeout: 500 })
        }).toPass()
        await expect(trigger).toHaveAttribute('aria-expanded', 'true')
        await expect(
          content.getByRole('option', { name: expected, exact: true }),
          `${demo} opened with ${key === ' ' ? 'Space' : key}`,
        ).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(content).toBeHidden()
        await expect(trigger).toBeFocused()
      }
    } finally {
      await playground.close()
    }
  })

  test('multiple: documented keys toggle with real focus, the list stays open, and FormData follows selection order (#421)', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const trigger = page.getByTestId('select-multiple-trigger')
      const content = page.getByTestId('select-multiple-content')
      // The closed listbox is aria-hidden, so query it by attribute.
      const listbox = content.locator('[role="listbox"]')
      const option = (name: string) =>
        content.getByRole('option', { name, exact: true })
      const entries = page.getByTestId('select-multiple-entries')
      const readEntries = async (expected: string[]) => {
        await page.getByTestId('select-multiple-submit').click()
        await expect(entries).toHaveText(JSON.stringify(expected))
      }
      await trigger.scrollIntoViewIfNeeded()

      const section = '[data-testid="select-demo-section"]'
      const closedAxe = await new AxeBuilder({ page })
        .include(section)
        .analyze()
      expect(closedAxe.violations).toEqual([])
      await expect(listbox).toHaveAttribute('aria-multiselectable', 'true')
      await expect(trigger).not.toHaveAttribute('aria-multiselectable')
      await expect(trigger).toContainText('Bug')
      await readEntries(['bug'])

      // Opens on the first selected enabled option.
      await trigger.focus()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await expect(option('Bug')).toBeFocused()

      const openAxe = await new AxeBuilder({ page }).include(section).analyze()
      expect(openAxe.violations).toEqual([])

      // Arrows and typeahead move focus only.
      await page.keyboard.press('ArrowDown')
      await expect(option('Docs')).toBeFocused()
      await expect(option('Docs')).toHaveAttribute('aria-selected', 'false')

      await page.keyboard.press(' ')
      await expect(option('Docs')).toHaveAttribute('aria-selected', 'true')
      await expect(option('Docs')).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')

      await page.keyboard.press('n')
      await expect(option('Needs triage')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(option('Needs triage')).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(content).toBeVisible()

      await page.keyboard.press('Home')
      await expect(option('Bug')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(option('Bug')).toHaveAttribute('aria-selected', 'false')
      // Disabled options are skipped by roving focus.
      await page.keyboard.press('End')
      await expect(option('Needs triage')).toBeFocused()
      await page.keyboard.press('ArrowUp')
      await expect(option('Docs')).toBeFocused()

      await page.keyboard.press('Escape')
      await expect(content).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveAttribute('aria-expanded', 'false')
      await expect(trigger).toContainText('Docs, Needs triage')
      await readEntries(['docs', 'triage'])

      // Pointer toggles keep the list open and focus the clicked option.
      await trigger.click()
      await expect(content).toBeVisible()
      await option('Bug').click()
      await expect(option('Bug')).toBeFocused()
      await expect(content).toBeVisible()
      await page.keyboard.press('Tab')
      await expect(content).toBeHidden()
      await readEntries(['docs', 'triage', 'bug'])

      // Clearing every value submits nothing.
      await trigger.click()
      for (const name of ['Docs', 'Needs triage', 'Bug']) {
        await option(name).click()
      }
      await trigger.click()
      await expect(content).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toContainText('Add labels')
      await readEntries([])

      await page.getByTestId('select-multiple-reset').click()
      await expect(trigger).toContainText('Bug, Docs')
      await readEntries(['bug', 'docs'])
    } finally {
      await playground.close()
    }
  })

  test('multiple: an externally associated select resets after every value is cleared (#421)', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const trigger = page.getByTestId('select-external-trigger')
      const content = page.getByTestId('select-external-content')
      const entries = page.getByTestId('select-external-entries')
      await trigger.scrollIntoViewIfNeeded()

      await page.getByTestId('select-external-read').click()
      await expect(entries).toHaveText('["bug"]')

      await trigger.click()
      await expect(content).toBeVisible()
      await content.getByRole('option', { name: 'Bug', exact: true }).click()
      await expect(
        content.getByRole('option', { name: 'Bug', exact: true }),
      ).toHaveAttribute('aria-selected', 'false')
      await page.keyboard.press('Escape')
      await expect(trigger).toContainText('No tags')
      await page.getByTestId('select-external-read').click()
      await expect(entries).toHaveText('[]')

      await page.getByTestId('select-external-reset').click()
      await expect(trigger).toContainText('Bug')
      await page.getByTestId('select-external-read').click()
      await expect(entries).toHaveText('["bug"]')
    } finally {
      await playground.close()
    }
  })
})
