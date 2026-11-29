import { readFileSync } from 'node:fs'

import { docsTest as test, expect, waitForExamplePreview } from '../support'
import { exampleSourceBlock, openExampleSource } from './docs-example-source'

test('notification choices submit checked children and restore the mixed parent', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'checkbox/notification-preferences',
  )
  const all = preview.getByRole('checkbox', { name: 'All project activity' })
  const digest = preview.getByRole('checkbox', { name: 'Weekly digest' })
  const form = preview.locator('form')
  const selected = () =>
    form.evaluate((element) => {
      if (!(element instanceof HTMLFormElement))
        throw new Error('Expected form')
      return new FormData(element).getAll('notifications')
    })

  await expect(all).toHaveJSProperty('indeterminate', true)
  await expect(digest).not.toBeChecked()
  expect(await selected()).toEqual(['mentions', 'assignments'])
  await all.focus()
  await all.press('Space')
  await expect(all).toBeFocused()
  await expect(all).toBeChecked()
  await expect(digest).toBeChecked()
  expect(await selected()).toEqual(['mentions', 'assignments', 'digest'])
  await preview.getByRole('button', { name: 'Save preferences' }).press('Enter')
  await expect(form.getByRole('status')).toHaveText('Preferences saved.')

  await preview.getByRole('button', { name: 'Restore defaults' }).click()
  await expect(all).toHaveJSProperty('indeterminate', true)
  await expect(digest).not.toBeChecked()
  expect(await selected()).toEqual(['mentions', 'assignments'])
})

test('the deployment chooser moves radio focus and reports the submitted plan', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'radio-group/deployment-tier',
  )
  const pro = preview.getByRole('radio', { name: /^Pro/ })
  const starter = preview.getByRole('radio', { name: /^Starter/ })
  const annual = preview.getByRole('radio', { name: /^Annual/ })
  const monthly = preview.getByRole('radio', { name: 'Monthly' })
  await expect(pro).toBeChecked()
  await pro.focus()
  await pro.press('ArrowDown')
  await expect(starter).toBeFocused()
  await expect(starter).toBeChecked()
  await expect(
    preview.getByRole('radio', { name: /^Enterprise/ }),
  ).toBeDisabled()
  await annual.focus()
  await annual.press('ArrowLeft')
  await expect(monthly).toBeFocused()
  await expect(monthly).toBeChecked()
  const form = preview.locator('form')
  const entries = await form.evaluate((element) => {
    if (!(element instanceof HTMLFormElement)) throw new Error('Expected form')
    return [...new FormData(element)]
  })
  expect(entries).toEqual([
    ['tier', 'starter'],
    ['cadence', 'monthly'],
  ])
  await preview.getByRole('button', { name: 'Update plan' }).press('Enter')
  await expect(form.getByRole('status')).toHaveText('Saved Starter (monthly).')
})

test('saving the daily digest survives reload and Reset changes only the draft', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'switch/form',
  )
  const digest = preview.getByRole('switch', { name: 'Daily digest' })
  const save = preview.getByRole('button', { name: 'Save' })
  const reset = preview.getByRole('button', { name: 'Reset' })
  const status = preview.locator('form').getByRole('status')

  await expect(digest).toHaveAttribute('aria-checked', 'true')
  await digest.focus()
  await digest.press('Space')
  await expect(digest).toBeFocused()
  await expect(digest).toHaveAttribute('aria-checked', 'false')
  await save.press('Enter')
  await expect(status).toHaveText('Daily digest saved: Off.')
  await page.reload()
  await expect(digest).toHaveAttribute('aria-checked', 'false')

  await reset.press('Enter')
  await expect(digest).toHaveAttribute('aria-checked', 'true')
  await expect(status).toHaveText('Daily digest saved: Off.')
  await page.reload()
  await expect(digest).toHaveAttribute('aria-checked', 'false')

  await reset.press('Enter')
  await expect(digest).toHaveAttribute('aria-checked', 'true')
  await save.press('Enter')
  await expect(status).toHaveText('Daily digest saved: On.')
  await page.reload()
  await expect(digest).toHaveAttribute('aria-checked', 'true')
})

test('the Switch guide shows and copies the saved preference example source', async ({
  page,
  context,
  docsUrl,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(`${docsUrl}/components/switch.html#form-participation`)
  const id = 'switch/form'
  const frame = page.locator(`[data-example-id="${id}"]`)
  await openExampleSource(page, id)
  await expect(exampleSourceBlock(page, id)).toContainText(
    'localStorage.setItem',
  )
  await frame.getByRole('button', { name: /Copy .* source/ }).click()
  const source = readFileSync('examples/switch/form.vue', 'utf8')
  await expect
    .poll(() =>
      page.evaluate(async () =>
        (await navigator.clipboard.readText()).replaceAll('\r\n', '\n'),
      ),
    )
    .toBe(source.replaceAll('\r\n', '\n'))
})
