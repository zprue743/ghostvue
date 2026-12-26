import { readFileSync } from 'node:fs'

import {
  AxeBuilder,
  docsTest as test,
  expect,
  waitForExamplePreview,
} from '../support'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'

const guides = [
  { page: 'field', lead: 'field/profile-settings', label: 'Support email' },
  { page: 'input', lead: 'input/account-details', label: 'Work email' },
  {
    page: 'textarea',
    lead: 'textarea/release-notes',
    label: 'Release summary',
  },
] as const

for (const width of [390, 1280]) {
  for (const appearance of ['light', 'dark'] as const) {
    test(`form guides lead with themed workflows at ${String(width)}px in ${appearance}`, async ({
      page,
      docsUrl,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.addInitScript((mode) => {
        localStorage.setItem('vitepress-theme-appearance', mode)
      }, appearance)

      for (const guide of guides) {
        await page.goto(`${docsUrl}/components/${guide.page}.html`)
        const lead = page.locator('.vp-doc [data-example-id]').first()
        await expect(lead).toHaveAttribute('data-example-id', guide.lead)
        await expect(
          lead.getByRole('textbox', { name: guide.label, exact: true }),
        ).toBeVisible()
        await expect(page.locator('html')).toHaveClass(
          appearance === 'dark' ? /\bdark\b/ : /^(?!.*\bdark\b)/,
        )
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width)
      }
    })
  }
}

test('workspace profile links the hint and error and saves the correction with Enter', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'field/profile-settings',
  )
  const email = preview.getByRole('textbox', { name: 'Support email' })
  const hint = 'Alerts and billing receipts are sent to this address.'
  const error = 'Enter an address like team@company.com.'
  const status = preview.locator('form').getByRole('status')
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(`${hint} ${error}`)

  await preview.getByRole('textbox', { name: 'Display name' }).press('Enter')
  await expect(email).toBeFocused()
  await expect(status).toBeEmpty()

  await email.fill('team@company.com')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(hint)
  await expect(preview.getByRole('alert')).toHaveCount(0)
  await email.press('Enter')
  await expect(status).toHaveText('Profile saved.')
})

test('the contact form turns native validity into field errors and focuses the first invalid field', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'field/native-validation',
  )
  const name = preview.getByRole('textbox', { name: 'Name' })
  const email = preview.getByRole('textbox', { name: 'Email' })
  const send = preview.getByRole('button', { name: 'Send message' })
  const status = preview.locator('form').getByRole('status')
  const hint = 'We only use it to reply to this message.'

  // Native constraints are on the inputs; no error shows before submit.
  await expect(name).toHaveAttribute('required', '')
  await expect(email).toHaveAttribute('type', 'email')
  await expect(preview.getByRole('alert')).toHaveCount(0)
  await expect(email).toHaveAccessibleDescription(hint)

  // Record the description at the instant focus lands: a screen reader reads
  // it then, so a link that only arrives a tick later is never announced.
  await name.evaluate((element) => {
    element.addEventListener(
      'focus',
      () => {
        const ids = element.getAttribute('aria-describedby') ?? ''
        element.dataset['describedAtFocus'] = ids
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent.trim() ?? '')
          .filter((text) => text !== '')
          .join(' ')
      },
      { once: true },
    )
  })
  await send.focus()
  await send.press('Enter')
  await expect(name).toBeFocused()
  await expect(name).toHaveAttribute(
    'data-described-at-focus',
    'Enter your name.',
  )
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await expect(name).toHaveAccessibleDescription('Enter your name.')
  await expect(email).toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(
    `${hint} Enter your email address.`,
  )
  await expect(status).toBeEmpty()

  await name.fill('Ada Lovelace')
  await expect(name).not.toHaveAttribute('aria-invalid', 'true')
  await email.fill('ada.example.com')
  await expect(email).toHaveAccessibleDescription(
    `${hint} Enter an email address like ada@example.com.`,
  )
  await name.press('Enter')
  await expect(email).toBeFocused()
  await expect(status).toBeEmpty()
  expect(
    await email.evaluate(
      (element) =>
        element instanceof HTMLInputElement && element.validity.typeMismatch,
    ),
  ).toBe(true)

  await email.fill('ada@example.com')
  await expect(email).not.toHaveAttribute('aria-invalid', 'true')
  await expect(email).toHaveAccessibleDescription(hint)
  await expect(preview.getByRole('alert')).toHaveCount(0)
  await email.press('Enter')
  await expect(status).toHaveText(
    'Thanks, Ada Lovelace. We will reply to ada@example.com.',
  )
})

test('release notes keep readonly data and submit the corrected summary from the keyboard', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'textarea/release-notes',
  )
  const summary = preview.getByRole('textbox', { name: 'Release summary' })
  const checklist = preview.getByRole('textbox', {
    name: 'Deployment checklist',
  })
  const deprecated = preview.getByRole('textbox', {
    name: 'Deprecation notice',
  })
  const publish = preview.getByRole('button', { name: 'Publish notes' })
  const form = preview.locator('form')

  await summary.fill('')
  await summary.press('Tab')
  await expect(checklist).toBeFocused()
  await expect(checklist).not.toBeEditable()
  await expect(deprecated).toBeDisabled()
  await checklist.press('Tab')
  await expect(publish).toBeFocused()
  await publish.press('Enter')
  await expect(summary).toBeFocused()
  await expect(summary).toHaveAccessibleDescription(
    /Add a short summary before publishing\./,
  )

  await summary.fill('Made the release notes clearer.')
  await summary.press('End')
  await summary.press('Enter')
  await expect(summary).toHaveValue('Made the release notes clearer.\n')
  await expect(form.getByRole('status')).toBeEmpty()
  await expect(summary).not.toHaveAttribute('aria-invalid', 'true')
  expect(
    await form.evaluate((element) => {
      if (!(element instanceof HTMLFormElement)) return []
      return [...new FormData(element).keys()]
    }),
  ).toEqual(['summary', 'checklist'])

  await summary.press('Tab')
  await checklist.press('Tab')
  await publish.press('Enter')
  await expect(form.getByRole('status')).toHaveText('Release notes published.')
})

test('the themed weekly digest responds to its label and keyboard in both hosts', async ({
  page,
  context,
  docsUrl,
  playgroundUrl,
}) => {
  const id = 'field/checkbox'
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(`${docsUrl}/components/field.html#wrapping-checkbox-label`)
  const docsExample = page.locator(`[data-example-id="${id}"]`)
  const docsCheckbox = docsExample.getByRole('checkbox', {
    name: 'Weekly activity digest',
  })
  await openExampleSource(page, id)
  await expect(exampleSourceBlock(page, id)).toContainText('@ghostvue/themes')
  await expect(exampleSourceBlock(page, id)).toContainText('associate="wrap"')
  await docsExample
    .getByRole('button', { name: 'Copy Wrapping checkbox source' })
    .click()
  await expect(docsExample.getByRole('status')).toHaveText('Copied')
  const clipboard = await page.evaluate(() => navigator.clipboard.readText())
  // The Windows clipboard can return CRLF even when the copied file uses LF.
  expect(clipboard.replaceAll('\r\n', '\n')).toBe(
    readFileSync('examples/field/checkbox.vue', 'utf8').replaceAll(
      '\r\n',
      '\n',
    ),
  )
  await docsExample
    .locator('label')
    .filter({ hasText: 'Weekly activity digest' })
    .click()
  await expect(docsCheckbox).toBeChecked()

  const preview = await waitForExamplePreview(page, playgroundUrl, id)
  const checkbox = preview.getByRole('checkbox', {
    name: 'Weekly activity digest',
  })
  await expect(checkbox).not.toBeChecked()
  await checkbox.focus()
  await checkbox.press('Space')
  await expect(checkbox).toBeFocused()
  await expect(checkbox).toBeChecked()
  const result = await new AxeBuilder({ page })
    .include('[data-example-id="field/checkbox"]')
    .analyze()
  expect(result.violations).toEqual([])
})

test('the duration recipe rejects 01:75 with a field error and saves 1:30 as 90 seconds @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/duration',
  )
  const field = preview.getByRole('textbox', { name: 'Canary bake time' })
  const hint = 'Minutes and seconds (mm:ss), from 00:30 to 30:00.'
  const save = preview.getByRole('button', { name: 'Save bake time' })
  const status = preview.locator('form').getByRole('status')
  const bar = preview.getByRole('progressbar', { name: 'Canary bake' })
  await expect(field).toHaveValue('05:00')
  await expect(bar).toHaveAttribute('aria-valuemax', '300')
  await expect(bar).toHaveAttribute('aria-valuetext', '2 min 10 s of 5 min')

  // Submit from the button so the test sees focus move back to the field.
  await field.fill('01:75')
  await expect(field).not.toHaveAttribute('aria-invalid', 'true')
  await field.press('Tab')
  await expect(save).toBeFocused()
  await save.press('Enter')
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveAccessibleDescription(
    `${hint} Seconds must be from 00 to 59.`,
  )
  await expect(status).toBeEmpty()
  await expect(bar).toHaveAttribute('aria-valuemax', '300')

  await field.fill('1:30')
  await expect(field).not.toHaveAttribute('aria-invalid', 'true')
  await expect(field).toHaveAccessibleDescription(hint)
  await field.press('Enter')
  await expect(field).toHaveValue('01:30')
  await expect(status).toHaveText('Saved 90 seconds.')
  await expect(bar).toHaveAttribute('aria-valuemax', '90')
  await expect(bar).toHaveAttribute('aria-valuenow', '90')
  await expect(bar).toHaveAttribute(
    'aria-valuetext',
    '1 min 30 s of 1 min 30 s',
  )
  await expect(preview.getByText('01:30 of 01:30')).toBeVisible()

  const result = await new AxeBuilder({ page })
    .include('[data-example-id="input/duration"]')
    .analyze()
  expect(result.violations).toEqual([])
})

test('the character counter is read with the field and announced once near the limit', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/character-count',
  )
  const field = preview.getByRole('textbox', {
    name: 'Incident summary',
    exact: true,
  })
  const status = preview.getByRole('status').first()
  const error = preview.getByRole('alert')
  const hint = 'Shown at the top of the status page.'
  await expect(field).toHaveAccessibleDescription(`47 of 80 ${hint}`)
  await status.evaluate((element) => {
    element.dataset['changes'] = '0'
    new MutationObserver(() => {
      element.dataset['changes'] = String(
        Number(element.dataset['changes']) + 1,
      )
    }).observe(element, { characterData: true, childList: true, subtree: true })
  })

  await field.fill('x'.repeat(66))
  await field.pressSequentially('abc')
  await expect(field).toHaveAccessibleDescription(`69 of 80 ${hint}`)
  await expect(status).toBeEmpty()
  await expect(status).toHaveAttribute('data-changes', '0')

  // One announcement from 70 to 80, although every key changes the count.
  await field.pressSequentially('defghijklmn')
  await expect(field).toHaveAccessibleDescription(`80 of 80 ${hint}`)
  await expect(status).toHaveText('10 or fewer characters left.')
  await expect(status).toHaveAttribute('data-changes', '1')
  await expect(error).toHaveCount(0)

  // A long paste stays whole, and the error takes over from the status.
  await field.fill('x'.repeat(90))
  await expect(field).toHaveValue('x'.repeat(90))
  await expect(status).toBeEmpty()
  await expect(error).toHaveText('Shorten the summary to 80 characters.')
  await expect(field).toHaveAttribute('aria-invalid', 'true')
  await field.press('Enter')
  await expect(preview.getByLabel('Result')).toBeEmpty()

  const result = await new AxeBuilder({ page })
    .include('[data-example-id="input/character-count"]')
    .analyze()
  expect(result.violations).toEqual([])
})

test('the serial number keeps the text while typing and is formatted on leaving @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'input/format-on-change',
  )
  const field = preview.getByRole('textbox', { name: 'Serial number' })
  const error = preview.getByRole('alert')
  const register = preview.getByRole('button', { name: 'Register sensor' })

  await field.focus()
  await page.keyboard.type('ab12 cd34 ef5')
  await expect(field).toHaveValue('ab12 cd34 ef5')
  await expect(error).toHaveCount(0)
  await page.keyboard.press('Tab')
  await expect(register).toBeFocused()
  await expect(field).toHaveValue('ab12 cd34 ef5')
  await expect(error).toHaveText(
    'Enter all 12 letters and digits, like AB12-CD34-EF56.',
  )
  await register.press('Enter')
  await expect(field).toBeFocused()

  await field.press('End')
  await page.keyboard.type('6')
  await expect(error).toHaveCount(0)
  await expect(field).toHaveValue('ab12 cd34 ef56')
  await field.press('Enter')
  await expect(field).toHaveValue('AB12-CD34-EF56')
  await expect(preview.locator('form').getByRole('status')).toHaveText(
    'Registered AB12-CD34-EF56.',
  )

  const result = await new AxeBuilder({ page })
    .include('[data-example-id="input/format-on-change"]')
    .analyze()
  expect(result.violations).toEqual([])
})
