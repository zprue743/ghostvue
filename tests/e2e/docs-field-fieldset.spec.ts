import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

import { startStaticServer } from './static-server'

/*
 * Native fieldset recipe for related fields (#468,
 * docs/components/fieldset-spec.md). The Field guide's billing section must
 * expose one group named by its legend, keep each field's own name and
 * description, separate group and field errors, follow native disabled and
 * submission rules, and stay usable at phone width.
 */

const BILLING_ID = 'field/billing-address'
const CADENCE_ID = 'field/billing-cadence'
const HINT = 'Use the address on your invoice.'
const GROUP_ERROR = 'Check the street and city together.'
const CITY_ERROR = 'Enter the city that matches this street.'

async function openGuide(page: Page, url: string, mode: 'light' | 'dark') {
  await page.addInitScript((appearance) => {
    localStorage.setItem('vitepress-theme-appearance', appearance)
  }, mode)
  await page.goto(`${url}/components/field.html`)
  await expect(page.locator('html')).toHaveAttribute('data-ghost-mode', mode)
}

function billingParts(root: Locator) {
  return {
    group: root.getByRole('group', { name: 'Billing address' }),
    street: root.getByRole('textbox', { name: 'Street address' }),
    city: root.getByRole('textbox', { name: 'City' }),
    save: root.getByRole('button', { name: 'Save address' }),
    status: root.getByRole('status'),
    toggle: (name: string) => root.getByRole('checkbox', { name }),
  }
}

/** Every `aria-describedby` token on the page resolves once and is unique. */
async function expectReferencesResolve(root: Locator) {
  const problems = await root.evaluate((element) => {
    const issues: string[] = []
    for (const node of element.querySelectorAll('[aria-describedby]')) {
      const tokens = (node.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter(Boolean)
      if (new Set(tokens).size !== tokens.length) issues.push('duplicate')
      for (const token of tokens) {
        if (
          document.querySelectorAll(`[id="${CSS.escape(token)}"]`).length !== 1
        )
          issues.push(`missing ${token}`)
      }
    }
    return issues
  })
  expect(problems).toEqual([])
}

/**
 * Walks the billing section through the states in the spec's test plan:
 * enabled, group and field errors, disabled, and re-enabled after an edit.
 */
async function walkBilling(page: Page, root: Locator) {
  const billing = billingParts(root)

  await expect(billing.group).toHaveAccessibleDescription(HINT)
  await expect(billing.street).toHaveAccessibleDescription(
    'Include your apartment number.',
  )
  await expect(billing.city).toHaveAccessibleDescription(
    'Use the postal city name.',
  )
  await expect(billing.status).toHaveText('Not submitted yet.')

  // Static pages hydrate after load; retry the first submission until the
  // handler is attached rather than sleeping.
  await expect(async () => {
    await billing.save.click()
    await expect(billing.status).toHaveText(
      'Submitted street=14 Oak St, city=Madison.',
      { timeout: 500 },
    )
  }).toPass()

  // Keyboard order in both directions: the group and messages add no stops.
  await billing.street.focus()
  await page.keyboard.press('Tab')
  await expect(billing.city).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(billing.save).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(billing.city).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(billing.street).toBeFocused()

  // Group error: appended to the group description only.
  await billing.toggle('Group error').check()
  await expect(billing.group).toHaveAccessibleDescription(
    `${HINT} ${GROUP_ERROR}`,
  )
  await expect(billing.group).toHaveAttribute('aria-invalid', 'true')
  await expect(billing.city).toHaveAccessibleDescription(
    'Use the postal city name.',
  )
  await expect(billing.city).not.toHaveAttribute('aria-invalid', 'true')

  // Field error: on City only; the group description is unchanged.
  await billing.toggle('City error').check()
  await expect(billing.city).toHaveAccessibleDescription(
    `Use the postal city name. ${CITY_ERROR}`,
  )
  await expect(billing.city).toHaveAttribute('aria-invalid', 'true')
  await expect(billing.street).not.toHaveAttribute('aria-invalid', 'true')
  await expect(billing.group).toHaveAccessibleDescription(
    `${HINT} ${GROUP_ERROR}`,
  )
  await expectReferencesResolve(root)

  // Removing both errors leaves no stale references.
  await billing.toggle('Group error').uncheck()
  await billing.toggle('City error').uncheck()
  await expect(billing.group).toHaveAccessibleDescription(HINT)
  await expect(billing.group).not.toHaveAttribute('aria-invalid', 'true')
  await expect(billing.city).toHaveAccessibleDescription(
    'Use the postal city name.',
  )
  await expectReferencesResolve(root)

  // Edit, then disable: inputs leave the tab order and the entries.
  await billing.street.fill('15 Oak St')
  await billing.toggle('Disable section').check()
  await expect(billing.street).toBeDisabled()
  await expect(billing.city).toBeDisabled()
  await expect(billing.group).toHaveAccessibleDescription(HINT)
  await billing.toggle('City error').focus()
  await page.keyboard.press('Tab')
  await expect(billing.save).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(billing.toggle('City error')).toBeFocused()
  await billing.save.click()
  await expect(billing.status).toHaveText('Submitted no entries.')

  // Re-enable: the typed value is preserved and submits in DOM order.
  await billing.toggle('Disable section').uncheck()
  await expect(billing.street).toHaveValue('15 Oak St')
  await billing.save.click()
  await expect(billing.status).toHaveText(
    'Submitted street=15 Oak St, city=Madison.',
  )
}

test.describe('Field guide: native fieldset recipe', () => {
  test('places the billing recipe first after the hero, then the radio and headless variants', async ({
    page,
  }) => {
    const docs = await startStaticServer('apps/docs/.vitepress/dist')
    try {
      await page.goto(`${docs.url}/components/field.html`)
      const ids = await page
        .locator('.vp-doc [data-example-id]')
        .evaluateAll((elements) =>
          elements
            .slice(0, 4)
            .map((element) => element.getAttribute('data-example-id')),
        )
      expect(ids).toEqual([
        'field/profile-settings',
        BILLING_ID,
        CADENCE_ID,
        'field/billing-address-headless',
      ])
      for (const anchor of [
        'group-related-fields',
        'single-radio-question',
        'headless-fieldset',
      ]) {
        await expect(page.locator(`.vp-doc [id="${anchor}"]`)).toHaveCount(1)
      }
    } finally {
      await docs.close()
    }
  })

  for (const { mode, width, height } of [
    { mode: 'light', width: 1280, height: 900 },
    { mode: 'dark', width: 320, height: 800 },
  ] as const) {
    test(`billing section names, errors, disabled state, and entries in ${mode} mode at ${String(width)}px`, async ({
      page,
    }) => {
      const docs = await startStaticServer('apps/docs/.vitepress/dist')
      try {
        await page.setViewportSize({ width, height })
        await openGuide(page, docs.url, mode)
        const example = page.locator(`[data-example-id="${BILLING_ID}"]`)
        await example.scrollIntoViewIfNeeded()
        const preview = example.getByTestId('ghost-example-preview')
        const billing = billingParts(preview)

        const axe = () =>
          new AxeBuilder({ page })
            .include(
              `[data-example-id="${BILLING_ID}"] [data-testid="ghost-example-preview"]`,
            )
            .analyze()

        expect((await axe()).violations).toEqual([])
        await walkBilling(page, preview)

        // Axe with both errors shown and with the section disabled.
        await billing.toggle('Group error').check()
        await billing.toggle('City error').check()
        expect((await axe()).violations).toEqual([])
        await billing.toggle('Disable section').check()
        expect((await axe()).violations).toEqual([])
        await billing.toggle('Disable section').uncheck()

        // Label activation and visible focus.
        await preview.getByText('City', { exact: true }).click()
        await expect(billing.city).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(billing.street).toBeFocused()
        expect(
          await billing.street.evaluate((element) =>
            element.matches(':focus-visible'),
          ),
        ).toBe(true)

        const pageOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        )
        expect(pageOverflow).toBeLessThanOrEqual(1)
      } finally {
        await docs.close()
      }
    })
  }

  test('the single radio question is one group named by its legend', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(CADENCE_ID)}`,
      )
      const preview = page.getByTestId('ghost-example-preview')
      await expect(preview.getByRole('group')).toHaveCount(1)
      const group = preview.getByRole('group', { name: 'Billing cadence' })
      const monthly = group.getByRole('radio', { name: 'Monthly' })
      const annual = group.getByRole('radio', { name: 'Annual' })
      const save = preview.getByRole('button', { name: 'Save cadence' })
      await expect(annual).toBeChecked()

      // One Tab stop for the group, then arrow-key selection.
      await annual.focus()
      await page.keyboard.press('Shift+Tab')
      await expect(monthly).not.toBeFocused()
      await page.keyboard.press('Tab')
      await expect(annual).toBeFocused()
      await page.keyboard.press('ArrowLeft')
      await expect(monthly).toBeChecked()
      await expect(monthly).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(save).toBeFocused()
      await save.click()
      await expect(preview.getByRole('status')).toHaveText(
        'Submitted cadence=monthly.',
      )

      const results = await new AxeBuilder({ page })
        .include('[data-testid="ghost-example-preview"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })

  test('the standalone playground host runs the same billing states', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.setViewportSize({ width: 320, height: 800 })
      await page.goto(
        `${playground.url}/examples.html?id=${encodeURIComponent(BILLING_ID)}`,
      )
      await walkBilling(page, page.getByTestId('ghost-example-preview'))
    } finally {
      await playground.close()
    }
  })

  test('caller IDs, an external description, and an enabled control in the first legend', async ({
    page,
  }) => {
    const playground = await startStaticServer('apps/playground/dist')
    try {
      await page.goto(playground.url)
      const reference = page.getByTestId('fieldset-reference')

      // Caller-provided base ID and an external description listed first; a
      // repeated hint ID is dropped.
      const callerIds = reference.getByTestId('fieldset-caller-ids')
      const group = callerIds.getByRole('group', { name: 'Billing address' })
      await expect(group).toHaveAttribute('id', 'billing-reference')
      await expect(group).toHaveAttribute(
        'aria-describedby',
        'fieldset-reference-note billing-reference-hint',
      )
      await expect(group).toHaveAccessibleDescription(
        `Invoices go to the finance team. ${HINT}`,
      )
      await callerIds.getByRole('checkbox', { name: 'Group error' }).check()
      await expect(group).toHaveAttribute(
        'aria-describedby',
        'fieldset-reference-note billing-reference-hint billing-reference-error',
      )
      await expectReferencesResolve(callerIds)

      // Disabled section: the checkbox in the first legend stays enabled,
      // focusable, and successful; the fields are skipped.
      const fixture = reference.getByTestId('fieldset-legend-fixture')
      const include = fixture.getByRole('checkbox', {
        name: 'Include a billing address',
      })
      const street = fixture.getByRole('textbox', { name: 'Street address' })
      const save = fixture.getByRole('button', { name: 'Save address' })
      const entries = fixture.getByTestId('fieldset-legend-entries')

      // Caller-provided control IDs keep their label association.
      await expect(street).toHaveAttribute('id', 'legend-fixture-street')
      await expect(
        fixture.getByRole('textbox', { name: 'City' }),
      ).toHaveAttribute('id', 'legend-fixture-city')
      await expect(street).toBeDisabled()
      await expect(include).toBeEnabled()

      await callerIds.getByRole('button', { name: 'Save address' }).focus()
      await page.keyboard.press('Tab')
      await expect(include).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(save).toBeFocused()

      await save.click()
      await expect(entries).toHaveText('Entries: include=yes')
      await include.uncheck()
      await save.click()
      await expect(entries).toHaveText('Entries: none')

      const results = await new AxeBuilder({ page })
        .include('[data-testid="fieldset-reference"]')
        .analyze()
      expect(results.violations).toEqual([])
    } finally {
      await playground.close()
    }
  })
})
