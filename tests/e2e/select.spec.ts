import { expect, test } from '@playwright/test'

import { startStaticServer } from './static-server'
import {
  AxeBuilder,
  expectNoAxeViolations,
  gotoPlaygroundSection,
  waitForAnimationsToSettle,
  waitForExamplePreview,
} from '../support'

test.describe('GhostSelect', () => {
  test('opens, selects, and passes axe on the playground demo', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'Select')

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
      await gotoPlaygroundSection(page, playground.url, 'Select')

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
      await gotoPlaygroundSection(page, playground.url, 'Select')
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

  test('multiple selection: keyboard toggles, pointer, FormData.getAll, external form reset, and axe', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await gotoPlaygroundSection(page, playground.url, 'Select')

      const trigger = page.getByTestId('select-multi-trigger')
      const content = page.getByTestId('select-multi-content')
      const form = page.getByTestId('select-multi-form')
      await trigger.scrollIntoViewIfNeeded()

      const option = (name: string) =>
        content.getByRole('option', { name, exact: true })
      const readForm = (formLocator: typeof form, fieldName: string) =>
        formLocator.evaluate(
          (element, name) =>
            new FormData(element as HTMLFormElement).getAll(name),
          fieldName,
        )

      // Closed axe check and initial default rendering.
      const closedAxe = await new AxeBuilder({ page })
        .include('[data-testid="select-multi-section"]')
        .analyze()
      expect(closedAxe.violations).toEqual([])
      await expect(trigger).toHaveText('Bug, Docs')
      expect(await readForm(form, 'labels')).toEqual(['bug', 'docs'])

      // Open with ArrowDown: focuses first selected enabled option (Bug).
      await trigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect(content).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(content.getByRole('listbox')).toHaveAttribute(
        'aria-multiselectable',
        'true',
      )
      await expect(option('Bug')).toBeFocused()
      await expect(option('Bug')).toHaveAttribute('aria-selected', 'true')
      await expect(option('Docs')).toHaveAttribute('aria-selected', 'true')
      await expect(option('Needs triage')).toHaveAttribute(
        'aria-selected',
        'false',
      )

      const openAxe = await new AxeBuilder({ page })
        .include('[data-testid="select-multi-content"]')
        .analyze()
      expect(openAxe.violations).toEqual([])

      // Arrow keys, Home, End, and typeahead move focus without changing selection.
      await page.keyboard.press('ArrowDown')
      await expect(option('Docs')).toBeFocused()
      await page.keyboard.press('End')
      await expect(option('Needs triage')).toBeFocused()
      await page.keyboard.press('Home')
      await expect(option('Bug')).toBeFocused()
      await page.keyboard.press('n')
      await expect(option('Needs triage')).toBeFocused()
      expect(await readForm(form, 'labels')).toEqual(['bug', 'docs'])

      // Space toggles Needs triage on without closing or moving focus.
      await page.keyboard.press(' ')
      await expect(content).toBeVisible()
      await expect(trigger).toHaveAttribute('aria-expanded', 'true')
      await expect(option('Needs triage')).toBeFocused()
      await expect(option('Needs triage')).toHaveAttribute(
        'aria-selected',
        'true',
      )
      await expect(trigger).toHaveText('Bug, Docs, Needs triage')
      expect(await readForm(form, 'labels')).toEqual(['bug', 'docs', 'triage'])

      // Enter toggles Bug off without closing or moving focus.
      await page.keyboard.press('Home')
      await expect(option('Bug')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(content).toBeVisible()
      await expect(option('Bug')).toBeFocused()
      await expect(option('Bug')).toHaveAttribute('aria-selected', 'false')
      await expect(trigger).toHaveText('Docs, Needs triage')
      expect(await readForm(form, 'labels')).toEqual(['docs', 'triage'])

      // Escape closes and returns focus to trigger, keeping toggles.
      await page.keyboard.press('Escape')
      await expect(content).toBeHidden()
      await expect(trigger).toBeFocused()
      await expect(trigger).toHaveText('Docs, Needs triage')

      // Pointer toggles clear the remaining values; Tab closes; form.reset() restores default.
      await trigger.click()
      await expect(content).toBeVisible()
      await option('Docs').click()
      await expect(option('Docs')).toBeFocused()
      await option('Needs triage').click()
      await expect(content).toBeVisible()
      await expect(trigger).toHaveText('Add labels')
      expect(await readForm(form, 'labels')).toEqual([])

      await page.keyboard.press('Tab')
      await expect(content).toBeHidden()

      await form.evaluate((element) => {
        ;(element as HTMLFormElement).reset()
      })
      await expect(trigger).toHaveText('Bug, Docs')
      expect(await readForm(form, 'labels')).toEqual(['bug', 'docs'])

      // External form association: clear by pointer, assert [], reset external form, assert restored.
      const extTrigger = page.getByTestId('select-multi-ext-trigger')
      const extContent = page.getByTestId('select-multi-ext-content')
      const extForm = page.getByTestId('select-multi-external-form')
      await extTrigger.scrollIntoViewIfNeeded()
      await expect(extTrigger).toHaveText('Bug')
      expect(await readForm(extForm, 'tags')).toEqual(['bug'])

      await extTrigger.click()
      await expect(extContent).toBeVisible()
      await extContent.getByRole('option', { name: 'Bug', exact: true }).click()
      await expect(extTrigger).toHaveText('Add tags')
      expect(await readForm(extForm, 'tags')).toEqual([])
      await page.keyboard.press('Escape')
      await expect(extTrigger).toBeFocused()

      await extForm.evaluate((element) => {
        ;(element as HTMLFormElement).reset()
      })
      await expect(extTrigger).toHaveText('Bug')
      expect(await readForm(extForm, 'tags')).toEqual(['bug'])
    } finally {
      await playground.close()
    }
  })

  test('native reset without a default clears a required controlled select, and can be declined', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(new URL('/select-reset.html', playground.url).href)

      const trigger = page.getByTestId('select-reset-trigger')
      const content = page.getByTestId('select-reset-content')
      const form = page.getByTestId('select-reset-form')
      const reset = page.getByTestId('select-reset-button')
      const model = page.getByTestId('select-reset-model')

      const readForm = () =>
        form.evaluate((element) => ({
          region: new FormData(element as HTMLFormElement).get('region'),
          // `matches` reads validity without firing `invalid`, which would
          // move focus to the trigger.
          valid: element.matches(':valid'),
        }))

      await expect(trigger).toHaveText('us-east')
      expect(await readForm()).toEqual({ region: 'us-east', valid: true })

      // The parent accepts `undefined`: every surface shows the empty state.
      await reset.click()
      await expect(model).toHaveText('undefined')
      await expect(trigger).toHaveText('Choose a region')
      expect(await readForm()).toEqual({ region: '', valid: false })

      // The same option can be chosen again.
      await trigger.click()
      await content.getByRole('option', { name: 'us-east' }).click()
      await expect(content).toBeHidden()
      await expect(model).toHaveText('us-east')
      await expect(trigger).toHaveText('us-east')
      expect(await readForm()).toEqual({ region: 'us-east', valid: true })

      // The parent declines: wait past the deferred reset handler and the
      // next render, so a late clear would be caught.
      await page.getByTestId('select-reset-keep').check()
      await reset.click()
      await page.evaluate(
        () =>
          new Promise<void>((resolve) => {
            setTimeout(() => {
              requestAnimationFrame(() => {
                resolve()
              })
            }, 0)
          }),
      )
      await expect(model).toHaveText('us-east')
      await expect(trigger).toHaveText('us-east')
      expect(await readForm()).toEqual({ region: 'us-east', valid: true })
    } finally {
      await playground.close()
    }
  })

  test('names each group by its label, and keys and typing skip the labels', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      const preview = await waitForExamplePreview(
        page,
        playground.url,
        'select/grouped',
      )
      const trigger = preview.getByRole('combobox', { name: 'Database region' })
      const list = page.getByRole('listbox')
      const option = (name: string) =>
        list.getByRole('option', { name, exact: true })
      await expect(trigger).toHaveText('Frankfurt')

      await trigger.focus()
      await page.keyboard.press('ArrowDown')
      await expect(option('Frankfurt')).toBeFocused()
      for (const [name, cities] of [
        ['Americas', ['Virginia', 'Oregon', 'Montreal']],
        ['Europe', ['Ireland', 'Frankfurt']],
        ['Asia Pacific', ['Singapore', 'Tokyo']],
      ] as const)
        await expect(
          list.getByRole('group', { name }).getByRole('option'),
        ).toHaveText([...cities])
      await waitForAnimationsToSettle(page, ['[role="listbox"]'])
      await expectNoAxeViolations(page, { include: ['[role="listbox"]'] })

      // Into the next group, over its label.
      await page.keyboard.press('ArrowDown')
      await expect(option('Singapore')).toBeFocused()
      // "A" starts two labels and no option.
      await page.keyboard.press('a')
      await expect(option('Singapore')).toBeFocused()
      await page.keyboard.press('Home')
      await expect(option('Virginia')).toBeFocused()

      await list.getByText('Europe', { exact: true }).click()
      await expect(list).toBeVisible()
      await expect(trigger).toHaveText('Frankfurt')

      await option('Virginia').press('Enter')
      await expect(list).toBeHidden()
      await expect(trigger).toHaveText('Virginia')
      await expect(trigger).toBeFocused()
      await expect(preview.getByRole('status')).toHaveText(
        'Data stays in Americas.',
      )
    } finally {
      await playground.close()
    }
  })
})
