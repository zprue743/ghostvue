import { expectNoAxeViolations, waitForExamplePreview } from '../support'
import { playgroundTest as test, expect } from '../support/playground'

const scope = { include: '[data-testid="ghost-example-preview"]' }
const TITLE = 'There is a problem'

for (const dir of ['ltr', 'rtl'] as const) {
  test(`a failed submit focuses the list, and each entry its field, in ${dir} @cross-browser`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'form-error-summary/profile',
    )
    await preview.evaluate((element, value) => {
      element.setAttribute('dir', value)
    }, dir)
    const address = page.url()
    const history = await page.evaluate(() => window.history.length)
    const save = preview.getByRole('button', { name: 'Save profile' })
    const summary = preview.getByRole('group', { name: TITLE, exact: true })
    const name = preview.getByRole('textbox', { name: 'Name' })
    // Errors that came with the page are listed and leave focus alone.
    await expect(summary).toBeVisible()
    await expect(page.locator('body')).toBeFocused()

    // Every failed submit moves focus, also the second one.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await save.focus()
      await page.keyboard.press('Enter')
      await expect(summary).toBeFocused()
    }
    await expect(summary.getByRole('listitem')).toHaveText([
      'Enter your name.',
      'Enter an email address, such as sam@example.com.',
      'Choose how we contact you.',
    ])
    await expect(summary).toHaveCSS('outline-style', 'solid')
    await expectNoAxeViolations(page, scope)

    const links = summary.getByRole('link')
    const targets = [
      name,
      preview.getByRole('textbox', { name: 'Email' }),
      preview.getByRole('radio', { name: 'Email' }),
    ]
    for (const [index, target] of targets.entries()) {
      await links.nth(index).focus()
      await page.keyboard.press('Enter')
      await expect(target).toBeFocused()
    }
    expect(page.url()).toBe(address)
    expect(await page.evaluate(() => window.history.length)).toBe(history)

    // Typing through a correction keeps the caret in the field.
    await name.focus()
    await page.keyboard.type('Sam')
    await expect(summary.getByRole('listitem')).toHaveCount(2)
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('Sam')
  })
}

test('an entry opens the tab of its field @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'form-error-summary/tabs',
  )
  await preview.getByRole('button', { name: 'Save settings' }).click()
  const summary = preview.getByRole('group', { name: TITLE })
  await expect(summary).toBeFocused()
  await summary
    .getByRole('link', { name: 'Enter an email address for invoices.' })
    .click()
  await expect(preview.getByRole('tab', { name: 'Billing' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  await expect(
    preview.getByRole('textbox', { name: 'Invoice email' }),
  ).toBeFocused()
  await expectNoAxeViolations(page, scope)
})

test('a slow failed save takes focus only from someone who waits @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'form-error-summary/server-error',
  )
  const create = preview.getByRole('button', { name: 'Create workspace' })
  const address = preview.getByRole('textbox', { name: 'Workspace address' })
  const summary = preview.getByRole('group', { name: TITLE })
  await create.click()
  await expect(summary).toBeFocused()
  await expect(summary.getByRole('listitem')).toHaveText(
    'This address is taken.',
  )

  await address.fill('offline')
  await page.evaluate(() => {
    const search = document.createElement('input')
    search.id = 'site-search'
    search.setAttribute('aria-label', 'Search the site')
    document.body.prepend(search)
  })
  const search = page.locator('#site-search')
  await create.click()
  await search.focus()
  await expect(summary.getByRole('listitem')).toHaveText(
    'The service is not available.',
  )
  // Not taken to the list, so the message is spoken instead.
  await expect(summary.getByRole('alert')).toHaveText(
    'The service is not available.',
  )
  await expect(search).toBeFocused()
  await expectNoAxeViolations(page, scope)
})

test('each entry leads to the enabled control of its field @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/form-error-controls.html`)
  const end = page.getByRole('textbox', { name: 'End' })
  await end.fill('not a date')
  // From the keyboard, because the layout moves when the date input is left.
  await page.getByRole('button', { name: 'Save' }).focus()
  await page.keyboard.press('Enter')
  const summary = page.getByRole('group', { name: TITLE })
  await expect(summary).toBeFocused()

  const led: Record<string, string> = {}
  const entries = summary.locator('[data-part="link"]')
  for (const entry of await entries.all()) {
    await entry.click()
    const [field, control] = await page.evaluate(() => {
      const active = document.activeElement
      return [
        active?.closest('[data-field]')?.getAttribute('data-field') ?? '',
        `${active?.getAttribute('role') ?? active?.localName ?? ''} ${active?.getAttribute('aria-label') ?? ''}`.trim(),
      ]
    })
    led[field] = control
  }
  expect(led).toEqual({
    input: 'input',
    'input-group': 'input',
    textarea: 'textarea',
    password: 'input',
    pin: 'input',
    number: 'spinbutton',
    tags: 'input',
    checkbox: 'input',
    switch: 'switch',
    // The first choice is disabled.
    'checkbox-group': 'input First on',
    radio: 'input First',
    select: 'combobox',
    combobox: 'combobox',
    slider: 'slider',
    files: 'button',
    // The end that cannot be read, not the valid start.
    date: 'input End',
    // Rendered by the select handler.
    step: 'input',
  })
})

test('Tab enters the focused list, and Enter and Space press an entry that is a button', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'form-error-summary/profile',
  )
  await preview.getByRole('button', { name: 'Save profile' }).focus()
  await page.keyboard.press('Enter')
  const profile = preview.getByRole('group', { name: TITLE, exact: true })
  await expect(profile).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(profile.getByRole('link').first()).toBeFocused()

  // The control of this entry is rendered by the select handler, so the entry
  // has no address to link to.
  for (const key of ['Enter', 'Space']) {
    await page.goto(`${playgroundUrl}/form-error-controls.html`)
    await page.getByRole('button', { name: 'Save' }).focus()
    await page.keyboard.press('Enter')
    const summary = page.getByRole('group', { name: TITLE })
    await expect(summary).toBeFocused()
    await summary.getByRole('button', { name: 'Fix step' }).focus()
    await page.keyboard.press(key)
    await expect(
      page.locator('[data-field="step"]').getByRole('textbox'),
    ).toBeFocused()
  }
})

test('the themed list fits 320px and keeps touch targets', async ({
  browser,
  playgroundUrl,
}) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 800 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  try {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'form-error-summary/profile',
    )
    await preview.getByRole('button', { name: 'Save profile' }).tap()
    const summary = preview.getByRole('group', { name: TITLE })
    await expect(summary).toBeFocused()
    for (const link of await summary.getByRole('link').all()) {
      const box = await link.boundingBox()
      expect(box?.height).toBeGreaterThanOrEqual(44)
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true)
  } finally {
    await context.close()
  }
})
