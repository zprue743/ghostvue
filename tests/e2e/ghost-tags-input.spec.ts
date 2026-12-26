import { expectNoAxeViolations } from '../support/axe'
import { expect, docsTest as test } from '../support/docs'

test('TagsInput navigates and removes tags with real focus @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=tags-input/project-labels`)
  const entry = page.getByRole('textbox', { name: 'Project labels' })
  const tag = (label: string) =>
    page.getByRole('button', { name: `Remove ${label}`, exact: true })
  const save = page.getByRole('button', { name: 'Save project', exact: true })
  const status = page
    .getByRole('status')
    .filter({ hasText: /added|removed|already exists/ })

  await page.locator('label').filter({ hasText: 'Project labels' }).click()
  await expect(entry).toBeFocused()
  await expect(entry).toHaveAccessibleDescription(/Press Enter/)
  await expect(entry).toHaveAttribute('aria-required', 'true')
  for (const label of ['urgent', 'design']) {
    await entry.fill(label)
    await entry.press('Enter')
    await expect(entry).toBeFocused()
    await expect(entry).toHaveValue('')
    await expect(status).toHaveText(`${label} added.`)
  }
  await entry.press('Backspace')
  await expect(tag('design')).toBeFocused()
  await expect(tag('design')).toHaveAccessibleName('Remove design')
  await page.keyboard.press('ArrowLeft')
  await expect(tag('urgent')).toBeFocused()
  await page.keyboard.press('Home')
  await expect(tag('frontend')).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tag('frontend')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(tag('urgent')).toBeFocused()
  await page.keyboard.press('End')
  await expect(entry).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(tag('design')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(save).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(entry).toBeFocused()

  await page.keyboard.press('Backspace')
  await expect(tag('design')).toBeFocused()
  await page.keyboard.press('Delete')
  await expect(tag('urgent')).toBeFocused()
  await expect(status).toHaveText('design removed.')
  await page.keyboard.press('Space')
  await expect(tag('frontend')).toBeFocused()
  await expect(status).toHaveText('urgent removed.')
  await page.keyboard.press('Enter')
  await expect(entry).toBeFocused()
  await expect(status).toHaveText('frontend removed.')
  await save.click()
  await expect(entry).toBeFocused()
  await expect(entry).toHaveJSProperty(
    'validationMessage',
    'Add at least one tag.',
  )

  await entry.fill('again')
  await entry.press('Enter')
  await entry.press('Backspace')
  await expect(tag('again')).toBeFocused()
  await page.keyboard.press('Backspace')
  await expect(entry).toBeFocused()
  await expect(status).toHaveText('again removed.')
})

test('TagsInput commits a delimiter that an on-screen keyboard types @cross-browser', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=tags-input/headless-field`)
  const entry = page.getByRole('textbox', { name: 'Skills' })
  await entry.focus()

  // Android keyboards send an `insertText` input event without a usable key.
  // Playwright's `keyboard.insertText` does that too, except in Firefox, where
  // it runs an IME composition, which must not add tags.
  const type = (text: string) =>
    page.evaluate((value) => {
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- the only way to get this input event in every engine.
      document.execCommand('insertText', false, value)
    }, text)
  await type('Nuxt')
  await expect(entry).toHaveValue('Nuxt')
  await type(',')
  await expect(
    page.getByRole('button', { name: 'Remove Nuxt', exact: true }),
  ).toBeVisible()
  await expect(entry).toHaveValue('')
  await expect(entry).toBeFocused()

  await type('Vue')
  await type(',')
  await expect(entry).toHaveValue('Vue')
  await expect(page.getByRole('status')).toHaveText('Vue already exists.')
})

test('TagsInput splits a pasted list and explains what the app did not add', async ({
  page,
  context,
  playgroundUrl,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Needs clipboard permissions.')
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto(`${playgroundUrl}/examples.html?id=tags-input/label-rules`)
  const entry = page.getByRole('textbox', { name: 'Labels' })
  const tags = page.getByRole('listitem')
  const status = page.getByRole('status')
  const paste = async (text: string): Promise<void> => {
    await page.evaluate((value) => navigator.clipboard.writeText(value), text)
    await entry.press('ControlOrMeta+v')
  }
  await expect(entry).toHaveAccessibleDescription(/Up to five labels/)

  // One copied cell stays a draft.
  await entry.focus()
  await paste('red\n')
  await expect(entry).toHaveValue(/^red\s?$/)
  await expect(tags).toHaveCount(1)
  await entry.fill('')

  await paste('Red\r\nGreen\nBlue')
  await expect(tags).toHaveText([/frontend/, /red/, /green/, /blue/])
  await expect(status).toHaveText('3 tags added.')
  await expect(entry).toHaveValue('')
  await expect(entry).toBeFocused()

  await entry.fill('RED')
  await entry.press('Enter')
  await expect(entry).toHaveValue('RED')
  await expect(entry).toHaveAttribute('aria-invalid', 'true')
  await expect(entry).toHaveAccessibleDescription(
    /That label is already in the list\./,
  )
  await expectNoAxeViolations(page)

  await entry.fill('Docs')
  await entry.press('Enter')
  await expect(status).toHaveText('docs added.')
  await expect(entry).not.toHaveAttribute('aria-invalid', 'true')

  await entry.fill('sixth')
  await entry.press('Enter')
  await expect(tags).toHaveCount(5)
  await expect(entry).toHaveValue('sixth')
  await expect(entry).toHaveAccessibleDescription(/Use at most five labels\./)
})

test('TagsInput saves and resets committed form values and passes axe', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 390, height: 720 })
  await page.goto(`${playgroundUrl}/examples.html?id=tags-input/project-labels`)
  const entry = page.getByRole('textbox', { name: 'Project labels' })
  const removeFrontend = page.getByRole('button', {
    name: 'Remove frontend',
    exact: true,
  })
  const save = page.getByRole('button', { name: 'Save project', exact: true })
  await expectNoAxeViolations(page)
  await removeFrontend.click()
  await save.click()
  await expect(entry).toBeFocused()
  await expectNoAxeViolations(page)
  await entry.fill('urgent')
  await entry.press('Enter')
  await entry.fill('uncommitted')
  await save.click()
  await expect(page.getByText('Saved labels: urgent')).toBeVisible()
  await expect(entry).toHaveValue('uncommitted')
  await page.getByRole('button', { name: 'Reset labels' }).click()
  await expect(entry).toHaveValue('')
  await expect(removeFrontend).toBeVisible()
  await entry.press('Enter')
  await expect(page.getByText('Saved labels: frontend')).toBeVisible()
})

test(
  'TagsInput reverses RTL arrows and supports literal draft editing',
  { tag: '@cross-browser' },
  async ({ page, playgroundUrl }) => {
    await page.goto(
      `${playgroundUrl}/examples.html?id=tags-input/project-labels`,
    )
    await page.evaluate(() => {
      document.documentElement.dir = 'rtl'
    })
    const entry = page.getByRole('textbox', { name: 'Project labels' })
    const first = page.getByRole('button', { name: 'Remove frontend' })
    const last = page.getByRole('button', { name: 'Remove urgent' })
    await entry.fill('urgent')
    await entry.press('Enter')
    await entry.press('ArrowRight')
    await expect(last).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(first).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(last).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(entry).toBeFocused()
    await entry.fill('north')
    await entry.press('Home')
    await entry.press('Delete')
    await entry.press('End')
    await entry.press(',')
    await expect(entry).toHaveValue('orth,')
    for (const key of ['Escape', 'ArrowUp', 'ArrowDown']) {
      await entry.press(key)
      await expect(entry).toBeFocused()
    }
    await entry.press('Enter')
    await expect(
      page.getByRole('button', { name: 'Remove orth,' }),
    ).toBeVisible()
  },
)

test('TagsInput exposes native read-only behavior', async ({
  page,
  playgroundUrl,
}) => {
  await page.goto(`${playgroundUrl}/examples.html?id=tags-input/read-only`)
  const entry = page.getByRole('textbox', { name: 'Imported labels' })
  await expect(entry).toHaveAttribute('readonly', '')
  await entry.focus()
  await expect(entry).toBeFocused()
  await page.keyboard.type('ignored')
  await expect(entry).toHaveValue('')
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0)
  await expectNoAxeViolations(page)
})

test('The GhostTagsInput documentation demonstrates native form use', async ({
  page,
  docsUrl,
}) => {
  await page.goto(`${docsUrl}/components/tags-input.html`)
  await expect(
    page.getByRole('heading', { name: /^GhostTagsInput\b/, level: 1 }),
  ).toBeVisible()
  const entry = page.getByRole('textbox', { name: 'Project labels' })
  await entry.fill('docs')
  await entry.press('Enter')
  await page.getByRole('button', { name: 'Save project', exact: true }).click()
  await expect(page.getByText('Saved labels: frontend, docs')).toBeVisible()
  await page.getByRole('button', { name: 'Reset labels' }).click()
  await expect(
    page.getByRole('button', { name: 'Remove docs', exact: true }),
  ).toHaveCount(0)
})

test('TagsInput wraps long tags and handles touch removal at phone width', async ({
  browser,
  playgroundUrl,
}) => {
  const context = await browser.newContext({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 720 },
  })
  try {
    const page = await context.newPage()
    await page.goto(
      `${playgroundUrl}/examples.html?id=tags-input/project-labels`,
    )
    const entry = page.getByRole('textbox', { name: 'Project labels' })
    const longTag = 'platform'.repeat(9)
    await entry.tap()
    await entry.fill(longTag)
    await entry.press('Enter')
    const remove = page.getByRole('button', {
      name: `Remove ${longTag}`,
      exact: true,
    })
    await expect(remove).toBeInViewport()
    await remove.tap()
    await expect(remove).toHaveCount(0)
    await expect(entry).toBeInViewport()
    await expect(
      page.getByRole('status').filter({ hasText: 'removed.' }),
    ).toHaveText(`${longTag} removed.`)
  } finally {
    await context.close()
  }
})
