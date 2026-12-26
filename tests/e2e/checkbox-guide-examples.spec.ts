import { AxeBuilder, waitForExamplePreview } from '../support'
import { expect, playgroundTest as test } from '../support/playground'

for (const theme of [false, true]) {
  test(`custom marks show every state ${theme ? 'inside' : 'without'} the theme`, async ({
    page,
    playgroundUrl,
  }) => {
    const preview = await waitForExamplePreview(
      page,
      playgroundUrl,
      'checkbox/custom-mark',
    )
    if (theme) {
      await preview.evaluate((element) => {
        element.classList.add('ghost-theme')
      })
    }
    const box = (name: string) => preview.getByRole('checkbox', { name })
    const all = box('All open steps')
    const brief = box('Write the brief')
    const draft = box('Review the draft')
    const budget = box('Approve the budget')

    for (const forcedColors of ['none', 'active'] as const) {
      await page.emulateMedia({ forcedColors })
      const look = (target: typeof all) =>
        target.evaluate((element) => {
          const own = getComputedStyle(element)
          const mark = getComputedStyle(element, '::before')
          return {
            fill: own.backgroundColor,
            mark: mark.backgroundColor,
            shape: mark.clipPath,
            box: [mark.content, mark.borderTopWidth, mark.backgroundImage],
          }
        })
      await expect(all).toHaveAttribute('data-state', 'indeterminate')
      const mixed = await look(all)
      const checked = await look(brief)
      const unchecked = await look(draft)
      const disabled = await look(budget)

      expect(unchecked.shape).toBe('none')
      expect(unchecked.mark).toBe('rgba(0, 0, 0, 0)')
      expect(mixed.shape).toContain('inset')
      expect(checked.shape).toContain('polygon')
      expect(disabled.shape).toContain('polygon')
      for (const state of [mixed, checked, disabled]) {
        // The mark is painted, in another color than what is behind it.
        expect(state.mark).not.toBe('rgba(0, 0, 0, 0)')
        expect(state.mark).not.toBe(state.fill)
        // Nothing of the theme's own mark is left.
        expect(state.box).toEqual(['""', '0px', 'none'])
      }
      expect(disabled.fill).not.toBe(checked.fill)
    }
    await page.emulateMedia({ forcedColors: 'none' })

    await all.focus()
    await expect(all).toHaveCSS('outline-style', 'solid')
    await page.keyboard.press('Space')
    await expect(draft).toBeChecked()
    await expect(all).toHaveAttribute('data-state', 'checked')
    await expect(budget).toBeDisabled()
    expect(
      (await new AxeBuilder({ page }).include('.steps').analyze()).violations,
    ).toEqual([])
  })
}

test('an empty group stops a native submit, whichever checkbox comes first', async ({
  page,
  playgroundUrl,
}) => {
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'checkbox-group/at-least-one',
  )
  const day = (name: string) => preview.getByRole('checkbox', { name })
  const save = preview.getByRole('button', { name: 'Save days' })
  const result = preview.getByRole('status')
  const form = preview.locator('form')
  const messages = () =>
    form.evaluate((element) =>
      [
        ...element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
      ].map((input) => input.validationMessage),
    )
  const text = 'Choose at least one day.'

  /** Submitting is stopped, and the browser focuses the carrier of the text. */
  async function expectStopped(first: string) {
    await save.click()
    await expect(day(first)).toBeFocused()
    await expect(result).toHaveText('Nothing saved yet')
    expect((await messages()).filter(Boolean)).toEqual([text])
  }

  await expectStopped('Monday')
  // Checked and unchecked again.
  await day('Friday').check()
  expect((await messages()).filter(Boolean)).toEqual([])
  await day('Friday').uncheck()
  await expectStopped('Monday')

  // The first checkbox gets disabled, enabled, and another comes before it.
  const holiday = preview.getByRole('switch', { name: 'Monday is a holiday' })
  const sundays = preview.getByRole('switch', { name: 'Offer Sundays' })
  await holiday.click()
  await expectStopped('Wednesday')
  await holiday.click()
  await expectStopped('Monday')
  await sundays.click()
  await expectStopped('Sunday')
  await sundays.click()
  await expect(day('Sunday')).toHaveCount(0)
  await expectStopped('Monday')

  // A checked day that is no longer on offer does not count.
  await day('Monday').check()
  await holiday.click()
  await expectStopped('Wednesday')
  await day('Friday').check()
  await save.click()
  await expect(result).toHaveText('Saved: fri')

  await preview.getByRole('button', { name: 'Reset' }).click()
  await expect(day('Friday')).not.toBeChecked()
  await expect.poll(messages).toContain(text)
  expect(
    (await new AxeBuilder({ page }).include('.delivery').analyze()).violations,
  ).toEqual([])
})

test('a group in a row wraps at phone width in reading order', async ({
  page,
  playgroundUrl,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const preview = await waitForExamplePreview(
    page,
    playgroundUrl,
    'checkbox-group/row',
  )
  const labels = preview.locator('label')
  const boxes = await labels.evaluateAll((elements) =>
    elements.map((element) => {
      const { left, right, top } = element.getBoundingClientRect()
      return { left, right, top }
    }),
  )
  expect(boxes).toHaveLength(5)
  // Side by side, and wrapped.
  expect(boxes[1]?.top).toBe(boxes[0]?.top)
  expect(boxes.at(-1)?.top).toBeGreaterThan(boxes[0]?.top ?? 0)
  for (const { left, right } of boxes) {
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(320)
  }
  await preview.getByRole('checkbox', { name: 'Open' }).focus()
  await page.keyboard.press('Tab')
  await expect(
    preview.getByRole('checkbox', { name: 'In review' }),
  ).toBeFocused()
})
