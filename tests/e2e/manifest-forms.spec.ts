import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import type { Locator, Page } from '@playwright/test'

import { expect, playgroundTest as test } from '../support/playground'

/*
 * Compares the `form` record of every submitting component with a real form
 * (docs/architecture/component-manifest.md#behavior). The cases come from the
 * manifests, so a component that starts to submit needs an entry in
 * apps/playground/src/manifest-form-cases.ts before this passes.
 */

type EmptySubmission = 'omitted' | 'empty-string' | 'empty-file' | 'never-empty'

interface FormRecord {
  control: 'native' | 'hidden-input' | 'none'
  externalOwner?: boolean
  emptySubmission?: EmptySubmission
  exceptions?: { when: string; emptySubmission: EmptySubmission }[]
  reset?: {
    uncontrolled: 'default-value' | 'unchanged'
    controlled: 'requests-default' | 'unchanged'
  }
}

const manifests = resolve('packages/vue/manifests')
const cases = readdirSync(manifests)
  .filter((file) => file.endsWith('.manifest.json'))
  .map(
    (file) =>
      JSON.parse(readFileSync(join(manifests, file), 'utf8')) as {
        name: string
        form: FormRecord
      },
  )
  .filter(({ form }) => form.control !== 'none')
  .flatMap(({ name, form: { exceptions = [], ...form } }) => [
    { id: name, name, form },
    ...exceptions.map(({ when, emptySubmission }) => ({
      id: `${name} ${when}`,
      name,
      form: { ...form, emptySubmission },
    })),
  ])

/** Submitted `field` values. A button submits only when it is the submitter. */
const submitted = (form: Locator): Promise<string[]> =>
  form.evaluate((element: HTMLFormElement) => {
    const submitter = [...element.elements].find(
      (control) =>
        control instanceof HTMLButtonElement &&
        control.type === 'submit' &&
        control.name === 'field',
    ) as HTMLButtonElement | undefined
    return new FormData(element, submitter)
      .getAll('field')
      .map((value) =>
        value instanceof File
          ? `file:${value.name}:${String(value.size)}`
          : value,
      )
  })

function emptySubmission(values: string[]): EmptySubmission | undefined {
  if (values.length === 0) return 'omitted'
  if (values.length > 1) return undefined
  if (values[0] === '') return 'empty-string'
  return values[0] === 'file::0' ? 'empty-file' : 'never-empty'
}

/** Changes the value the way a person does, by component. */
const changes: Record<string, (form: Locator, page: Page) => Promise<void>> = {
  async GhostColorPicker(form, page) {
    await form.getByRole('combobox').click()
    await page.getByRole('slider').first().press('ArrowRight')
    await page.keyboard.press('Escape')
  },
  async GhostCombobox(form, page) {
    await form.getByRole('combobox').click()
    await page.getByRole('option', { name: 'b' }).click()
  },
  async GhostDatePicker(form) {
    await form.getByRole('textbox').fill('2026-01-09')
    await form.getByRole('textbox').press('Tab')
  },
  async GhostDateTimePicker(form) {
    await form.getByRole('textbox', { name: 'Date' }).fill('2026-01-09')
    await form.getByRole('textbox', { name: 'Date' }).press('Enter')
  },
  async GhostEditable(form) {
    await form.locator('[data-part=trigger]').click()
    await form.getByRole('textbox').fill('c')
    await form.getByRole('textbox').press('Enter')
  },
  async GhostFileUpload(form) {
    await form.locator('[data-part=picker]').setInputFiles({
      name: 'c.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('c'),
    })
  },
  async GhostNumberInput(form) {
    await form.getByRole('spinbutton').fill('7')
    await form.getByRole('spinbutton').press('Tab')
  },
  async GhostPasswordInput(form) {
    await form.locator('input').fill('c')
  },
  async GhostPinInput(form) {
    await form.getByRole('textbox').fill('33')
  },
  async GhostRating(form) {
    await form.getByRole('radio').nth(2).check()
  },
  async GhostSelect(form, page) {
    await form.getByRole('combobox').click()
    await page.getByRole('option', { name: 'b' }).click()
    await page.keyboard.press('Escape')
  },
  async GhostSlider(form) {
    await form.getByRole('slider').press('ArrowRight')
  },
  async GhostSwitch(form) {
    await form.getByRole('switch').click()
  },
  async GhostTagsInput(form) {
    await form.getByRole('textbox').fill('c')
    await form.getByRole('textbox').press('Enter')
  },
  async GhostTimePicker(form) {
    await form.getByRole('textbox').fill('11:00 AM')
    await form.getByRole('textbox').press('Tab')
  },
  async GhostTransfer(form) {
    await form.getByRole('option', { name: 'b' }).click()
    await form.getByRole('button', { name: /^Add/ }).click()
  },
  async GhostTreeSelect(form, page) {
    await form.getByRole('combobox').click()
    await page.getByRole('treeitem', { name: 'b' }).click()
  },
}
for (const name of ['GhostInput', 'GhostMentionInput', 'GhostTextarea'])
  changes[name] = (form) => form.getByRole('textbox').fill('c')
for (const name of ['GhostRadioCard', 'GhostRadioGroup', 'GhostRadioGroupItem'])
  changes[name] = (form) => form.getByRole('radio', { name: 'b' }).check()
for (const name of ['GhostCheckboxCard', 'GhostCheckboxGroup'])
  changes[name] = (form) => form.getByRole('checkbox', { name: 'b' }).check()
changes['GhostCheckbox'] = (form) => form.getByRole('checkbox').uncheck()

for (const { id, name, form } of cases) {
  test(`${id} submits and resets as its manifest records`, async ({
    page,
    playgroundUrl,
  }) => {
    await page.goto(
      `${playgroundUrl}/manifest-forms.html?case=${encodeURIComponent(id)}`,
    )
    const named = (label: string) =>
      page.getByRole('form', { name: label, exact: true })

    expect
      .soft(emptySubmission(await submitted(named('Empty'))), 'emptySubmission')
      .toBe(form.emptySubmission)
    expect
      .soft((await submitted(named('Outside'))).length > 0, 'externalOwner')
      .toBe(form.externalOwner)

    const uncontrolled = named('Uncontrolled')
    const initial = await submitted(uncontrolled)
    const change = changes[name]
    if (change) {
      await change(uncontrolled, page)
      await expect
        .poll(() => submitted(uncontrolled), 'the value changes')
        .not.toEqual(initial)
    }
    const changed = await submitted(uncontrolled)
    await page.getByRole('button', { name: 'Reset uncontrolled' }).click()
    await expect
      .poll(() => submitted(uncontrolled), 'reset.uncontrolled')
      .toEqual(form.reset?.uncontrolled === 'unchanged' ? changed : initial)

    const controlled = named('Controlled')
    const before = await submitted(controlled)
    await page.getByRole('button', { name: 'Reset controlled' }).click()
    const requested = page.getByTestId('updates')
    if (form.reset?.controlled === 'requests-default') {
      await expect(requested, 'reset.controlled').toHaveText(
        (await page.getByTestId('default').textContent()) ?? '',
      )
    } else {
      // A reset settles after the event, so give a request time to arrive.
      await page.waitForTimeout(100)
      await expect(requested, 'reset.controlled').toBeEmpty()
      expect(await submitted(controlled)).toEqual(before)
    }
  })
}
