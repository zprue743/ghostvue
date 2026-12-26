import { expect, test, type Page } from '@playwright/test'

import { AxeBuilder, waitForFormResetDeferral } from '../support'
import { choiceFormEntries } from '../support/choice-form-entries'
import { playgroundTest } from '../support/playground'
import { startStaticServer } from './static-server'

test.describe('Native form reset', () => {
  test('restores defaults across inputs after reset settles', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const input = page.getByTestId('form-reset-input')
      const textarea = page.getByTestId('form-reset-textarea')
      const checkbox = page.getByTestId('form-reset-checkbox')
      const toggle = page.getByTestId('form-reset-switch')
      const radioDaily = page.getByTestId('form-reset-radio-daily')

      await input.fill('edited-input')
      await textarea.fill('edited-notes')
      await checkbox.click()
      await toggle.click()
      await radioDaily.check()

      await expect(input).toHaveValue('edited-input')
      await expect(textarea).toHaveValue('edited-notes')
      await expect(checkbox).not.toBeChecked()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
      await expect(radioDaily).toBeChecked()

      await page.getByTestId('form-reset-trigger').click()

      await expect(input).toHaveValue('seed')
      await expect(textarea).toHaveValue('seed')
      await expect(checkbox).toBeChecked()
      await expect(toggle).toHaveAttribute('aria-checked', 'false')
      await expect(page.getByTestId('form-reset-radio-weekly')).toBeChecked()
    } finally {
      await playground.close()
    }
  })

  test('honors a canceled reset on edited controls', async ({ page }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const input = page.getByTestId('form-reset-input')
      const toggle = page.getByTestId('form-reset-switch')

      await input.fill('kept-input')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')

      await page.evaluate(() => {
        const form = document.querySelector<HTMLFormElement>(
          '[data-testid="form-reset-suite"]',
        )
        form?.addEventListener(
          'reset',
          (event) => {
            event.preventDefault()
          },
          { once: true },
        )
      })

      await page.getByTestId('form-reset-trigger').click()
      await waitForFormResetDeferral(page)

      await expect(input).toHaveValue('kept-input')
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
    } finally {
      await playground.close()
    }
  })

  test('does not reconcile when a window listener cancels a clicked reset', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const input = page.getByTestId('form-reset-input')
      const textarea = page.getByTestId('form-reset-textarea')
      const checkbox = page.getByTestId('form-reset-checkbox')
      const toggle = page.getByTestId('form-reset-switch')

      await input.fill('kept-by-window')
      await textarea.fill('kept-notes')
      await checkbox.click()
      await toggle.click()

      await page.evaluate(() => {
        window.addEventListener(
          'reset',
          (event) => {
            event.preventDefault()
          },
          { capture: false },
        )
      })

      await page.getByTestId('form-reset-trigger').click()
      await waitForFormResetDeferral(page)

      await expect(input).toHaveValue('kept-by-window')
      await expect(textarea).toHaveValue('kept-notes')
      await expect(checkbox).not.toBeChecked()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
    } finally {
      await playground.close()
    }
  })

  test('does not reconcile when a later document listener cancels a clicked reset', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')

    try {
      await page.goto(playground.url)

      const input = page.getByTestId('form-reset-input')
      const toggle = page.getByTestId('form-reset-switch')

      await input.fill('kept-by-document')
      await toggle.click()
      await expect(toggle).toHaveAttribute('aria-checked', 'true')

      await page.evaluate(() => {
        document.addEventListener(
          'reset',
          (event) => {
            event.preventDefault()
          },
          { capture: false },
        )
      })

      await page.getByTestId('form-reset-trigger').click()
      await waitForFormResetDeferral(page)

      await expect(input).toHaveValue('kept-by-document')
      await expect(toggle).toHaveAttribute('aria-checked', 'true')
    } finally {
      await playground.close()
    }
  })
})

/*
 * Exact FormData entries per choice control. An empty multiple select and an
 * empty multiple combobox differ, so replacing one with the other changes what
 * a server receives. The form guide publishes the same table.
 */
playgroundTest.describe('Choice control form entries', () => {
  async function open(page: Page, url: string, query: string): Promise<void> {
    await page.goto(`${url}/choice-forms.html?${query}`)
    await expect(page.getByLabel('Switch', { exact: true })).toBeVisible()
  }

  /** Values each form would submit, by control. Every control uses one name. */
  function entries(page: Page): Promise<Record<string, unknown[]>> {
    return page.evaluate(() =>
      Object.fromEntries(
        [...document.forms].map((form) => [
          form.id.replace('form-', ''),
          new FormData(form).getAll('field'),
        ]),
      ),
    )
  }

  function invalidForms(page: Page): Promise<string[]> {
    return page.evaluate(() =>
      [...document.forms]
        .filter((form) =>
          // `:invalid` reads validity without firing `invalid` events.
          form.matches(':invalid'),
        )
        .map((form) => form.id.replace('form-', '')),
    )
  }

  function expected(
    pick: (control: (typeof choiceFormEntries)[number]) => string[],
  ): Record<string, string[]> {
    return Object.fromEntries(
      choiceFormEntries.map((control) => [control.id, pick(control)]),
    )
  }

  playgroundTest(
    'match the published table when empty, single, multiple, disabled and external',
    async ({ page, playgroundUrl }) => {
      await open(page, playgroundUrl, '')
      expect(await entries(page)).toEqual(expected(({ empty }) => empty))
      expect(await invalidForms(page)).toEqual([])
      const results = await new AxeBuilder({ page }).analyze()
      expect(results.violations).toEqual([])

      await open(page, playgroundUrl, 'value=a')
      expect(await entries(page)).toEqual(expected(({ one }) => one))

      await open(page, playgroundUrl, 'value=b,a')
      expect(await entries(page)).toEqual(expected(({ two }) => two))

      await open(page, playgroundUrl, 'value=b,a&external')
      expect(await entries(page)).toEqual(expected(({ two }) => two))
      // The controls that take `form` really are outside their form.
      const outside = await page.evaluate(() =>
        [...document.forms]
          .filter((form) =>
            [...form.elements].some(
              (element) =>
                element.getAttribute('name') === 'field' &&
                !form.contains(element),
            ),
          )
          .map((form) => form.id.replace('form-', '')),
      )
      expect(outside).toEqual(
        choiceFormEntries
          .filter(({ external }) => external)
          .map(({ id }) => id),
      )

      // Disabled controls submit nothing and never block, even when required.
      await open(page, playgroundUrl, 'value=a&disabled&required')
      expect(await entries(page)).toEqual(expected(() => []))
      expect(await invalidForms(page)).toEqual([])
    },
  )

  playgroundTest(
    'submit the external form with Enter in a combobox @cross-browser',
    async ({ page, playgroundUrl }) => {
      await open(page, playgroundUrl, 'value=a&external')
      // The field sits in another form, which Enter must leave alone.
      await page.evaluate(() => {
        const around = document.createElement('form')
        around.id = 'form-around'
        const outside = document.querySelector('#outside')
        outside?.before(around)
        if (outside) around.append(outside)
        for (const form of document.forms) {
          form.append(document.createElement('button'))
          form.addEventListener('submit', () => {
            document.title += ` ${form.id}`
          })
        }
        document.title = 'Submitted:'
      })
      await page
        .getByRole('combobox', { name: 'Combobox', exact: true })
        .focus()
      await page.keyboard.press('Enter')
      await expect(page).toHaveTitle('Submitted: form-combobox')
    },
  )

  playgroundTest(
    'block an empty required form only where the table says so',
    async ({ page, playgroundUrl }) => {
      await open(page, playgroundUrl, 'required')
      expect(await invalidForms(page)).toEqual(
        choiceFormEntries
          .filter(({ requiredBlocks }) => requiredBlocks)
          .map(({ id }) => id),
      )
      await open(page, playgroundUrl, 'value=a&required')
      expect(await invalidForms(page)).toEqual([])
    },
  )

  playgroundTest(
    'follow keyboard choices, ignore a search draft, and return to the default on reset @cross-browser',
    async ({ page, playgroundUrl }) => {
      await open(page, playgroundUrl, 'value=a')
      const control = (name: string) =>
        page.getByRole('combobox', { name, exact: true })
      const option = (name: string) =>
        page.getByRole('option', { name, exact: true })

      // Single: replace `a` with `b`. Multiple: add `b`.
      await control('Select').focus()
      await page.keyboard.press('Enter')
      await expect(option('a')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(option('b')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(control('Select')).toBeFocused()
      await expect(control('Select')).toHaveText('b')

      await control('Select multiple').focus()
      await page.keyboard.press('Enter')
      await expect(option('a')).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await expect(option('b')).toHaveAttribute('aria-selected', 'true')
      await page.keyboard.press('Escape')
      await expect(control('Select multiple')).toBeFocused()

      for (const name of ['Combobox', 'Combobox multiple']) {
        await control(name).focus()
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await expect(control(name)).toHaveAttribute(
          'aria-activedescendant',
          (await option('b').getAttribute('id')) ?? '',
        )
        await page.keyboard.press('Enter')
        await expect(control(name)).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(control(name)).toHaveAttribute('aria-expanded', 'false')
      }

      await page
        .getByRole('group', { name: 'Checkbox group' })
        .getByRole('checkbox', { name: 'b' })
        .press('Space')
      await page.getByRole('radio', { name: 'b' }).press('Space')
      await page.getByRole('switch', { name: 'Switch' }).press('Space')

      const chosen = {
        select: ['b'],
        'select-multiple': ['a', 'b'],
        combobox: ['b'],
        'combobox-multiple': ['a', 'b'],
        'checkbox-group': ['a', 'b'],
        'radio-group': ['b'],
        switch: [],
      }
      expect(await entries(page)).toEqual(chosen)

      // Text nobody committed is a search, not a value.
      for (const name of ['Combobox', 'Combobox multiple']) {
        await control(name).fill('draft')
        expect(await entries(page)).toEqual(chosen)
      }
      await expect(control('Combobox multiple')).toHaveValue('draft')
      await page.keyboard.press('Escape')

      for (const { id } of choiceFormEntries) {
        await page
          .getByRole('button', { name: `Reset ${id}`, exact: true })
          .press('Enter')
      }
      await expect(page.getByTestId('model-switch')).toHaveText('true')
      expect(await entries(page)).toEqual(expected(({ one }) => one))
      await expect(page.getByTestId('model-select')).toHaveText('"a"')
      await expect(page.getByTestId('model-combobox-multiple')).toHaveText(
        '["a"]',
      )
      await expect(control('Combobox')).toHaveValue('a')
      await expect(control('Combobox multiple')).toHaveValue('')
    },
  )

  playgroundTest(
    'return to the empty entries when there is no default',
    async ({ page, playgroundUrl }) => {
      await open(page, playgroundUrl, '')
      for (const name of [
        'Select',
        'Select multiple',
        'Combobox',
        'Combobox multiple',
      ]) {
        await page.getByRole('combobox', { name, exact: true }).click()
        await page.getByRole('option', { name: 'b', exact: true }).click()
        await page.keyboard.press('Escape')
        await expect(page.getByRole('listbox')).toHaveCount(0)
      }
      expect(await entries(page)).toMatchObject({
        select: ['b'],
        'select-multiple': ['b'],
        combobox: ['b'],
        'combobox-multiple': ['b'],
      })
      for (const { id } of choiceFormEntries) {
        await page
          .getByRole('button', { name: `Reset ${id}`, exact: true })
          .click()
      }
      await expect(page.getByTestId('model-combobox-multiple')).toHaveText('[]')
      expect(await entries(page)).toEqual(expected(({ empty }) => empty))
    },
  )
})
